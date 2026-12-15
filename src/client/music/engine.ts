/**
 * Engine nhạc nền — wrapper mỏng quanh Web Audio API.
 *
 * ── Vì sao KHÔNG tự phát khi mở trang ─────────────────────────────────────
 * Mọi trình duyệt chặn `AudioContext` cho tới khi có thao tác người dùng. Cố
 * phát sớm chỉ tạo context ở trạng thái `suspended` rồi im lặng — người dùng
 * thấy nút "bật" nhưng không có nhạc. Vì vậy `start()` chỉ được gọi từ handler
 * click/gesture (xem `MusicToggle`).
 *
 * ── Lập lịch ──────────────────────────────────────────────────────────────
 * Không hẹn giờ từng nốt bằng `setTimeout` (trễ, lệch nhịp khi tab bị throttle).
 * Dùng mẫu "lookahead scheduler": mỗi 400ms nhìn trước 1.5s và đặt nốt bằng
 * `start(when)` của Web Audio — đồng hồ do audio thread giữ nên nhịp chính xác.
 *
 * ── Trống (bản lo-fi) ─────────────────────────────────────────────────────
 * Kick là oscillator sine có cao độ rơi nhanh (130Hz → 45Hz) — đúng cách tạo
 * "bùm" bằng Web Audio. Snare/hat cần NHIỄU: dùng một `AudioBuffer` đầy số
 * ngẫu nhiên, lọc bandpass/highpass. Buffer tạo một lần cho cả context (không
 * tạo mỗi hit) để không cấp phát liên tục.
 *
 * Mọi thứ ở đây đều TUỲ CHỌN: thiếu `createBuffer`/`createBufferSource` thì
 * bỏ snare/hat, thiếu `createStereoPanner` thì phát mono — nhạc vẫn chạy, chỉ
 * mất phần phụ. Không bao giờ để thiếu API làm sập trang chủ.
 *
 * ── Không rò rỉ node ─────────────────────────────────────────────────────
 * Mỗi nốt/hit là node riêng, tự `stop()` và `disconnect()` trong `onended`.
 * Không có node nào sống mãi ngoài master gain.
 */

import { midiToHz, type ScoreNote } from './score'
import {
  trackFor,
  type DrumHit,
  type DrumVoice,
  type MusicStyle,
  type MusicTrack,
  type VoiceTimbre,
} from './track'

export { VOICE_TIMBRE } from './track'
export type { VoiceTimbre } from './track'

/** Biên độ tổng. Nhạc nền phải nghe được nhưng không lấn tiếng phòng chat. */
export const MASTER_GAIN = 0.16

/** Độ dài tiếng của từng nhạc cụ gõ, giây. */
export const DRUM_LENGTH_SECONDS: Record<DrumVoice, number> = {
  kick: 0.32,
  snare: 0.18,
  hat: 0.07,
}

/** Kick: cao độ rơi từ đây xuống `KICK_END_HZ` trong `KICK_DROP_SECONDS`. */
export const KICK_START_HZ = 130
export const KICK_END_HZ = 45
export const KICK_DROP_SECONDS = 0.11

/** Lọc nhiễu: snare cần dải giữa, hat cần cắt hết phần trầm. */
const DRUM_FILTER: Record<'snare' | 'hat', { type: BiquadFilterType; hz: number }> = {
  snare: { type: 'bandpass', hz: 1800 },
  hat: { type: 'highpass', hz: 7000 },
}

/** Độ dài buffer nhiễu. 0.4s đủ cho mọi hit (hit dài nhất 0.18s). */
const NOISE_SECONDS = 0.4

const TICK_MS = 400
const LOOKAHEAD_SECONDS = 1.5
const FADE_IN_SECONDS = 1.2
const FADE_OUT_SECONDS = 0.35
/** Chờ fade-out xong mới suspend để không cắt tiếng giữa chừng. */
const FADE_OUT_SETTLE_MS = 700
const START_OFFSET_SECONDS = 0.12
const SILENCE = 0.0001

export interface MusicEngine {
  /** Trả `false` khi môi trường không có Web Audio. Gọi lại nhiều lần vô hại. */
  start(): boolean
  /** Dừng và nhả CPU. Lựa chọn của người dùng do caller nhớ. */
  stop(): void
  /** Đổi bản nhạc. Đang phát ⇒ phát lại từ đầu bản mới. */
  setStyle(style: MusicStyle): void
  /** Đóng hẳn AudioContext (unmount). */
  dispose(): void
  isPlaying(): boolean
}

/** Cho phép test bơm context/timer giả — không cần jsdom. */
export interface MusicEngineOptions {
  createContext?: () => AudioContext | null
  setInterval?: (fn: () => void, ms: number) => number
  clearInterval?: (id: number) => void
  setTimeout?: (fn: () => void, ms: number) => number
  clearTimeout?: (id: number) => void
  /** Bản nhạc ban đầu. Mặc định `'chill'`. */
  style?: MusicStyle
}

type AudioContextCtor = new () => AudioContext

function defaultCreateContext(): AudioContext | null {
  const scope = globalThis as unknown as {
    AudioContext?: AudioContextCtor
    webkitAudioContext?: AudioContextCtor
  }
  const Ctor = scope.AudioContext ?? scope.webkitAudioContext
  if (Ctor === undefined) return null
  try {
    return new Ctor()
  } catch {
    // Hết giới hạn số AudioContext / bị chặn ⇒ coi như không hỗ trợ.
    return null
  }
}

/** `resume()`/`suspend()`/`close()` có thể trả Promise hoặc không (fake, bản cũ). */
function ignoreRejection(result: Promise<void> | undefined): void {
  if (result === undefined || typeof result.then !== 'function') return
  result.then(undefined, () => undefined)
}

/**
 * Panner là tuỳ chọn: Safari/WebView cũ có thể thiếu `createStereoPanner`, và
 * một số môi trường (audio bị chặn) ném lỗi khi tạo. Thiếu panner thì phát
 * mono — nhạc vẫn chạy, chỉ mất chút không gian.
 */
function createPanner(context: AudioContext): StereoPannerNode | null {
  if (typeof context.createStereoPanner !== 'function') return null
  try {
    return context.createStereoPanner()
  } catch {
    return null
  }
}

/** Nhiễu trắng một lần cho cả context; `null` khi môi trường không hỗ trợ. */
function createNoiseBuffer(context: AudioContext): AudioBuffer | null {
  if (typeof context.createBuffer !== 'function') return null
  try {
    const frames = Math.max(1, Math.floor(context.sampleRate * NOISE_SECONDS))
    const buffer = context.createBuffer(1, frames, context.sampleRate)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1
    return buffer
  } catch {
    return null
  }
}

/** Lọc là tuỳ chọn — thiếu thì nối thẳng, hit vẫn kêu (chỉ kém "sạch"). */
function createDrumFilter(
  context: AudioContext,
  kind: 'snare' | 'hat',
  at: number,
): BiquadFilterNode | null {
  if (typeof context.createBiquadFilter !== 'function') return null
  try {
    const filter = context.createBiquadFilter()
    filter.type = DRUM_FILTER[kind].type
    filter.frequency.setValueAtTime(DRUM_FILTER[kind].hz, at)
    return filter
  } catch {
    return null
  }
}

export function createMusicEngine(options: MusicEngineOptions = {}): MusicEngine {
  const createContext = options.createContext ?? defaultCreateContext
  const startInterval =
    options.setInterval ?? ((fn: () => void, ms: number): number => globalThis.setInterval(fn, ms) as unknown as number)
  const stopInterval = options.clearInterval ?? ((id: number): void => globalThis.clearInterval(id))
  const startTimeout =
    options.setTimeout ?? ((fn: () => void, ms: number): number => globalThis.setTimeout(fn, ms) as unknown as number)
  const stopTimeout = options.clearTimeout ?? ((id: number): void => globalThis.clearTimeout(id))

  let context: AudioContext | null = null
  let master: GainNode | null = null
  let noiseBuffer: AudioBuffer | null = null
  let ticker: number | null = null
  let suspendTimer: number | null = null
  let nextStepAt = 0
  let step = 0
  let playing = false
  let style: MusicStyle = options.style ?? 'chill'
  let track: MusicTrack = trackFor(style)

  /** Nhiễu dùng chung; tạo lười ở hit đầu tiên để trang không cấp phát sớm. */
  const noiseFor = (): AudioBuffer | null => {
    if (context === null) return null
    noiseBuffer ??= createNoiseBuffer(context)
    return noiseBuffer
  }

  const playNote = (note: ScoreNote, at: number): void => {
    if (context === null || master === null) return
    const timbre = track.timbre[note.voice]
    const oscillator = context.createOscillator()
    const envelope = context.createGain()

    oscillator.type = timbre.wave
    oscillator.frequency.setValueAtTime(midiToHz(note.midi), at)

    const duration = note.steps * track.stepSeconds
    const attack = Math.min(timbre.attack, duration / 4)
    // Bắt đầu từ 0.0001 rồi ramp: tránh tiếng "tách" do biên độ nhảy bậc.
    envelope.gain.setValueAtTime(SILENCE, at)
    envelope.gain.linearRampToValueAtTime(note.gain, at + attack)
    if (timbre.shape === 'sustain') {
      // Giữ nguyên độ to tới sát cuối nốt rồi mới nhả — pad/bass không bị
      // "tắt phụt" giữa ô hợp âm.
      const releaseAt = Math.max(at + attack + 0.01, at + duration - timbre.release)
      envelope.gain.setValueAtTime(note.gain, releaseAt)
    }
    envelope.gain.exponentialRampToValueAtTime(SILENCE, at + duration)

    const panner = createPanner(context)
    if (panner === null) {
      envelope.connect(master)
    } else {
      panner.pan.setValueAtTime(timbre.pan, at)
      envelope.connect(panner)
      panner.connect(master)
    }

    oscillator.connect(envelope)
    oscillator.onended = () => {
      oscillator.disconnect()
      envelope.disconnect()
      panner?.disconnect()
    }
    oscillator.start(at)
    oscillator.stop(at + duration + 0.05)
  }

  const playDrum = (hit: DrumHit, at: number): void => {
    if (context === null || master === null) return
    const length = DRUM_LENGTH_SECONDS[hit.voice]

    if (hit.voice === 'kick') {
      const oscillator = context.createOscillator()
      const envelope = context.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(KICK_START_HZ, at)
      oscillator.frequency.exponentialRampToValueAtTime(KICK_END_HZ, at + KICK_DROP_SECONDS)
      envelope.gain.setValueAtTime(SILENCE, at)
      envelope.gain.linearRampToValueAtTime(hit.gain, at + 0.006)
      envelope.gain.exponentialRampToValueAtTime(SILENCE, at + length)
      oscillator.connect(envelope)
      envelope.connect(master)
      oscillator.onended = () => {
        oscillator.disconnect()
        envelope.disconnect()
      }
      oscillator.start(at)
      oscillator.stop(at + length + 0.02)
      return
    }

    // Snare/hat cần nhiễu. Thiếu API ⇒ bỏ hit này, KHÔNG làm hỏng cả bản nhạc.
    if (typeof context.createBufferSource !== 'function') return
    const buffer = noiseFor()
    if (buffer === null) return

    const source = context.createBufferSource()
    const envelope = context.createGain()
    const filter = createDrumFilter(context, hit.voice, at)

    source.buffer = buffer
    envelope.gain.setValueAtTime(SILENCE, at)
    envelope.gain.linearRampToValueAtTime(hit.gain, at + 0.004)
    envelope.gain.exponentialRampToValueAtTime(SILENCE, at + length)

    if (filter === null) {
      source.connect(envelope)
    } else {
      source.connect(filter)
      filter.connect(envelope)
    }
    envelope.connect(master)

    source.onended = () => {
      source.disconnect()
      envelope.disconnect()
      filter?.disconnect()
    }
    source.start(at)
    source.stop(at + length + 0.02)
  }

  const scheduleStep = (at: number): void => {
    for (const note of track.notesAtStep(step)) playNote(note, at)
    for (const hit of track.drumsAtStep(step)) {
      // Swing: hit ở bước lẻ (móc đơn thứ hai của mỗi phách) bị đẩy muộn.
      const swing = hit.step % 2 === 1 ? track.swingSeconds : 0
      playDrum(hit, at + swing)
    }
  }

  const pump = (): void => {
    if (context === null) return
    const horizon = context.currentTime + LOOKAHEAD_SECONDS
    while (nextStepAt < horizon) {
      scheduleStep(nextStepAt)
      step = (step + 1) % track.phraseSteps
      nextStepAt += track.stepSeconds
    }
  }

  const halt = (): void => {
    if (ticker !== null) {
      stopInterval(ticker)
      ticker = null
    }
    playing = false
  }

  const start = (): boolean => {
    if (playing) return true

    if (context === null) {
      context = createContext()
      if (context === null) return false
      master = context.createGain()
      master.gain.value = SILENCE
      master.connect(context.destination)
    }

    const ctx = context
    const out = master
    if (out === null) return false

    if (suspendTimer !== null) {
      stopTimeout(suspendTimer)
      suspendTimer = null
    }
    try {
      ignoreRejection(ctx.resume() as Promise<void> | undefined)
    } catch {
      return false
    }

    const now = ctx.currentTime
    out.gain.cancelScheduledValues(now)
    out.gain.setValueAtTime(SILENCE, now)
    out.gain.exponentialRampToValueAtTime(MASTER_GAIN, now + FADE_IN_SECONDS)

    step = 0
    nextStepAt = now + START_OFFSET_SECONDS
    playing = true
    pump()
    ticker = startInterval(pump, TICK_MS)
    return true
  }

  const stop = (): void => {
    halt()
    if (context === null || master === null) return
    const ctx = context
    const out = master

    const now = ctx.currentTime
    out.gain.cancelScheduledValues(now)
    out.gain.setValueAtTime(Math.max(out.gain.value, SILENCE), now)
    out.gain.exponentialRampToValueAtTime(SILENCE, now + FADE_OUT_SECONDS)

    if (suspendTimer !== null) stopTimeout(suspendTimer)
    suspendTimer = startTimeout(() => {
      suspendTimer = null
      if (playing) return
      try {
        ignoreRejection(ctx.suspend() as Promise<void> | undefined)
      } catch {
        // Context đã đóng ⇒ không có gì để suspend.
      }
    }, FADE_OUT_SETTLE_MS)
  }

  const dispose = (): void => {
    halt()
    if (suspendTimer !== null) {
      stopTimeout(suspendTimer)
      suspendTimer = null
    }
    const ctx = context
    context = null
    master = null
    noiseBuffer = null
    if (ctx === null) return
    try {
      ignoreRejection(ctx.close() as Promise<void> | undefined)
    } catch {
      // Đóng hai lần là vô hại với phần còn lại của app.
    }
  }

  const setStyle = (next: MusicStyle): void => {
    if (next === style) return
    style = next
    track = trackFor(next)
    step = 0
    if (!playing) return
    // Đang phát thì phát lại từ đầu: nếu chỉ đổi dữ liệu, nốt cũ (pad lo-fi
    // ngân 3.2s) còn nằm trong lookahead sẽ kêu chồng lên bản mới.
    stop()
    start()
  }

  const isPlaying = (): boolean => playing

  return { start, stop, setStyle, dispose, isPlaying }
}
