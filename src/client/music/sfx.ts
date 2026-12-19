/**
 * Hiệu ứng âm thanh ngắn (đặt quân / chat / thắng / thua) — Web Audio thuần,
 * 0 KB asset như nhạc nền (`engine.ts`).
 *
 * ── Vì sao tách khỏi engine nhạc nền ───────────────────────────────────────
 *   • Nhạc nền là scheduler phức tạp (4 bè, trống, lookahead) và mặc định TẮT.
 *     Hiệu ứng chỉ là vài nốt rời rạc ~0.1–0.6 giây, mặc định BẬT trong ván.
 *   • Hai module riêng ⇒ trình duyệt chỉ tải chunk SFX khi thật sự có nước đi
 *     hoặc chat; người không chơi không tải gì thêm.
 *   • AudioContext riêng: tắt nhạc không làm câm hiệu ứng và ngược lại.
 *
 * ── An toàn ────────────────────────────────────────────────────────────────
 * Thiếu Web Audio / `createGain` ném lỗi ⇒ `play()` im lặng bỏ qua, không bao
 * giờ làm hỏng ván. Giới hạn `MAX_CONCURRENT_VOICES` chặn spam node khi có
 * nhiều message dồn dập. Mỗi nốt là node riêng, tự `disconnect()` khi kết thúc.
 */

export type SfxKind = 'place' | 'chat' | 'win' | 'lose'

export interface SfxNote {
  /** Bắt đầu sau bao nhiêu giây kể từ lúc gọi `play`. */
  readonly at: number
  readonly hz: number
  /** Nếu có: trượt tần số xuống `toHz` trong suốt nốt (tiếng "tõm" của quân cờ). */
  readonly toHz?: number
  readonly seconds: number
  /** Biên độ đỉnh (0..1). Đủ nghe trên loa điện thoại nhưng không chói. */
  readonly gain: number
  readonly wave: OscillatorType
}

/**
 * Dữ liệu nốt của 4 hiệu ứng. Tách khỏi code phát để test bằng assert thường:
 *   • đặt quân: một tiếng "tõm" trầm ngắn (triangle 660→330Hz) — không lẫn nhạc.
 *   • chat: hai nốt chuông lên (A5 → E6) — nhận ra ngay là có tin nhắn.
 *   • thắng: rải hợp âm Rê trưởng đi lên (D5-F#5-A5-D6).
 *   • thua: hai nốt đi xuống (A4-F4-D4) mềm, không gắt.
 * Tổng thời lượng mỗi hiệu ứng ≤ 0.6 giây để kịp phát trước khi màn kết quả
 * tải lại (xem `RESULT_SFX_DELAY_MS` trong `LiveRoom`).
 */
export const SFX_NOTES: Record<SfxKind, readonly SfxNote[]> = {
  place: [
    { at: 0, hz: 660, toHz: 330, seconds: 0.085, gain: 0.2, wave: 'triangle' },
  ],
  chat: [
    { at: 0, hz: 880, seconds: 0.09, gain: 0.13, wave: 'sine' },
    { at: 0.085, hz: 1318.5, seconds: 0.15, gain: 0.12, wave: 'sine' },
  ],
  win: [
    { at: 0, hz: 587.33, seconds: 0.16, gain: 0.14, wave: 'triangle' },
    { at: 0.09, hz: 739.99, seconds: 0.16, gain: 0.14, wave: 'triangle' },
    { at: 0.18, hz: 880, seconds: 0.16, gain: 0.14, wave: 'triangle' },
    { at: 0.27, hz: 1174.66, seconds: 0.3, gain: 0.15, wave: 'triangle' },
  ],
  lose: [
    { at: 0, hz: 440, seconds: 0.18, gain: 0.12, wave: 'sine' },
    { at: 0.11, hz: 349.23, seconds: 0.18, gain: 0.12, wave: 'sine' },
    { at: 0.22, hz: 293.66, seconds: 0.3, gain: 0.13, wave: 'sine' },
  ],
}

/** Tổng độ dài một hiệu ứng (giây) — test + tính độ trễ chuyển màn kết quả. */
export function sfxDurationSeconds(kind: SfxKind): number {
  return SFX_NOTES[kind].reduce((max, note) => Math.max(max, note.at + note.seconds), 0)
}

/** Trần số nốt đang kêu cùng lúc — chống dồn node khi nhiều message tới dồn. */
export const MAX_CONCURRENT_VOICES = 24

const SILENCE = 0.0001
const ATTACK_SECONDS = 0.006
/** Nhích nhẹ để nốt đầu không bị cắt nếu context vừa resume. */
const START_PADDING_SECONDS = 0.005

export interface SfxEngine {
  play(kind: SfxKind): void
  dispose(): void
}

export interface SfxEngineOptions {
  createContext?: () => AudioContext | null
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
    return null
  }
}

function ignoreRejection(result: Promise<void> | undefined): void {
  if (result === undefined || typeof result.then !== 'function') return
  result.then(undefined, () => undefined)
}

export function createSfxEngine(options: SfxEngineOptions = {}): SfxEngine {
  const createContext = options.createContext ?? defaultCreateContext
  let context: AudioContext | null = null
  let master: GainNode | null = null
  let active = 0

  const ensureContext = (): AudioContext | null => {
    if (context !== null) return context
    const ctx = createContext()
    if (ctx === null) return null
    try {
      const out = ctx.createGain()
      out.gain.value = 1
      out.connect(ctx.destination)
      master = out
      context = ctx
      return ctx
    } catch {
      return null
    }
  }

  const scheduleNote = (ctx: AudioContext, out: GainNode, note: SfxNote, at: number): void => {
    if (active >= MAX_CONCURRENT_VOICES) return
    let oscillator: OscillatorNode
    let envelope: GainNode
    try {
      oscillator = ctx.createOscillator()
      envelope = ctx.createGain()
    } catch {
      return
    }
    oscillator.type = note.wave
    oscillator.frequency.setValueAtTime(note.hz, at)
    if (note.toHz !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(note.toHz, at + note.seconds)
    }
    envelope.gain.setValueAtTime(SILENCE, at)
    envelope.gain.linearRampToValueAtTime(note.gain, at + Math.min(ATTACK_SECONDS, note.seconds / 3))
    envelope.gain.exponentialRampToValueAtTime(SILENCE, at + note.seconds)
    oscillator.connect(envelope)
    envelope.connect(out)
    active += 1
    oscillator.onended = () => {
      active = Math.max(0, active - 1)
      oscillator.disconnect()
      envelope.disconnect()
    }
    oscillator.start(at)
    oscillator.stop(at + note.seconds + 0.02)
  }

  const play = (kind: SfxKind): void => {
    const ctx = ensureContext()
    if (ctx === null || master === null) return
    try {
      // Trong/ sau một gesture (chạm đặt quân, bấm chat) lệnh này mở khoá tiếng.
      // Ngoài gesture trình duyệt từ chối ⇒ reject, bỏ qua im lặng.
      ignoreRejection(ctx.resume() as Promise<void> | undefined)
    } catch {
      return
    }
    const out = master
    const base = ctx.currentTime + START_PADDING_SECONDS
    for (const note of SFX_NOTES[kind]) scheduleNote(ctx, out, note, base + note.at)
  }

  const dispose = (): void => {
    const ctx = context
    context = null
    master = null
    active = 0
    if (ctx === null) return
    try {
      ignoreRejection(ctx.close() as Promise<void> | undefined)
    } catch {
      // Đóng hai lần là vô hại.
    }
  }

  return { play, dispose }
}
