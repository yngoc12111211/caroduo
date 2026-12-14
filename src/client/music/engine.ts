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
 * ── Không rò rỉ node ─────────────────────────────────────────────────────
 * Mỗi nốt là oscillator + gain riêng, tự `stop()` và `disconnect()` trong
 * `onended`. Không có node nào sống mãi ngoài master gain.
 */

import {
  PHRASE_STEPS,
  STEP_SECONDS,
  midiToHz,
  notesAtStep,
  type ScoreNote,
  type ScoreVoice,
} from './score'

/** Biên độ tổng. Nhạc nền phải nghe được nhưng không lấn tiếng phòng chat. */
export const MASTER_GAIN = 0.16

/** Cách phát một bè — dữ liệu thuần để test được từng tham số. */
export interface VoiceTimbre {
  /** Dạng sóng: sine mềm (bass/pad/bell), triangle có hơi ấm (lead). */
  readonly wave: OscillatorType
  /** Thời gian lên đỉnh, giây. Pad cần dài để "phồng" chứ không gõ. */
  readonly attack: number
  /** Vị trí stereo (-1 trái … +1 phải). Bass giữ giữa để không lệch pha. */
  readonly pan: number
  /** `pluck`: tắt dần suốt nốt. `sustain`: giữ rồi nhả ở cuối. */
  readonly shape: 'pluck' | 'sustain'
  /** Độ dài đoạn nhả cuối nốt (chỉ dùng cho `sustain`), giây. */
  readonly release: number
}

/**
 * Timbre từng bè. Tách khỏi `playNote` để test khoá được "bass không gõ,
 * pad không tắt phụt, lead không đục" mà không cần nghe bằng tai.
 */
export const VOICE_TIMBRE: Record<ScoreVoice, VoiceTimbre> = {
  bass: { wave: 'sine', attack: 0.05, pan: 0, shape: 'sustain', release: 0.45 },
  pad: { wave: 'sine', attack: 0.45, pan: -0.28, shape: 'sustain', release: 0.7 },
  lead: { wave: 'triangle', attack: 0.015, pan: 0.12, shape: 'pluck', release: 0 },
  bell: { wave: 'sine', attack: 0.004, pan: 0.32, shape: 'pluck', release: 0 },
}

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
  let ticker: number | null = null
  let suspendTimer: number | null = null
  let nextStepAt = 0
  let step = 0
  let playing = false

  const playNote = (note: ScoreNote, at: number): void => {
    if (context === null || master === null) return
    const timbre = VOICE_TIMBRE[note.voice]
    const oscillator = context.createOscillator()
    const envelope = context.createGain()

    oscillator.type = timbre.wave
    oscillator.frequency.setValueAtTime(midiToHz(note.midi), at)

    const duration = note.steps * STEP_SECONDS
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

  const scheduleStep = (at: number): void => {
    for (const note of notesAtStep(step)) playNote(note, at)
  }

  const pump = (): void => {
    if (context === null) return
    const horizon = context.currentTime + LOOKAHEAD_SECONDS
    while (nextStepAt < horizon) {
      scheduleStep(nextStepAt)
      step = (step + 1) % PHRASE_STEPS
      nextStepAt += STEP_SECONDS
    }
  }

  const halt = (): void => {
    if (ticker !== null) {
      stopInterval(ticker)
      ticker = null
    }
    playing = false
  }

  return {
    start(): boolean {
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
    },

    stop(): void {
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
    },

    dispose(): void {
      halt()
      if (suspendTimer !== null) {
        stopTimeout(suspendTimer)
        suspendTimer = null
      }
      const ctx = context
      context = null
      master = null
      if (ctx === null) return
      try {
        ignoreRejection(ctx.close() as Promise<void> | undefined)
      } catch {
        // Đóng hai lần là vô hại với phần còn lại của app.
      }
    },

    isPlaying(): boolean {
      return playing
    },
  }
}
