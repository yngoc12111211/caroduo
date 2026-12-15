/**
 * Danh mục bản nhạc nền — một chỗ duy nhất biết "có những kiểu nhạc nào".
 *
 * ── Vì sao tách khỏi `engine.ts` ───────────────────────────────────────────
 * Engine chỉ nên biết *cách phát* (oscillator, envelope, trống, scheduler).
 * *Phát bản nào* là dữ liệu: `score.ts` (Chill) và `lofi.ts` (Lo-fi). Tách ra
 * để thêm bản thứ ba chỉ là thêm một file dữ liệu + một dòng trong `TRACKS`,
 * không đụng vào code phát tiếng.
 *
 * ── Vì sao timbre nằm ở đây, không ở engine ────────────────────────────────
 * `TRACKS` cần `VOICE_TIMBRE` lúc dựng module; nếu để trong `engine.ts` thì
 * `track.ts → engine.ts → track.ts` thành vòng import. Timbre là dữ liệu thuần
 * (số + chuỗi) nên đặt cạnh danh mục bản nhạc là đúng chỗ. `engine.ts` vẫn
 * re-export để chỗ cũ không phải đổi import.
 */

import {
  PHRASE_STEPS,
  STEP_SECONDS,
  phraseNotes,
  type ScoreNote,
  type ScoreVoice,
} from './score'
import {
  LOFI_DRUMS,
  LOFI_NOTES,
  LOFI_PHRASE_STEPS,
  LOFI_STEP_SECONDS,
  LOFI_SWING_SECONDS,
} from './lofi'

/** Kiểu nhạc người chơi chọn. Thêm bản mới ⇒ thêm vào đây + `TRACKS`. */
export type MusicStyle = 'chill' | 'lofi'

/** Thứ tự hiển thị/vòng khi bấm đổi kiểu. */
export const MUSIC_STYLES: readonly MusicStyle[] = ['chill', 'lofi']

/** Mặc định là bản cũ — người quay lại không bị đổi tiếng quen tai. */
export const DEFAULT_MUSIC_STYLE: MusicStyle = 'chill'

/** Nhãn hiển thị. Tên riêng (Chill/Lo-fi) nên KHÔNG dịch. */
export function styleLabel(style: MusicStyle): string {
  return style === 'lofi' ? 'Lo-fi' : 'Chill'
}

/** Kiểu kế tiếp khi bấm nút "Kiểu nhạc" (vòng tròn 2 bản). */
export function nextStyle(style: MusicStyle): MusicStyle {
  return style === 'chill' ? 'lofi' : 'chill'
}

/** Dùng cho giá trị đọc từ localStorage — rác thì rơi về mặc định. */
export function isMusicStyle(value: string | null | undefined): value is MusicStyle {
  return value === 'chill' || value === 'lofi'
}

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

/** Ba nhạc cụ gõ của bản lo-fi. Kick phát bằng oscillator, còn lại bằng nhiễu. */
export type DrumVoice = 'kick' | 'snare' | 'hat'

export interface DrumHit {
  /** Bước bắt đầu trong vòng (0..phraseSteps-1). */
  readonly step: number
  readonly voice: DrumVoice
  /** Biên độ đỉnh của hit (0..1). */
  readonly gain: number
}

/** Một bản nhạc đã "biên dịch" — engine chỉ việc đọc và phát. */
export interface MusicTrack {
  readonly style: MusicStyle
  /** Thời lượng một bước, giây. */
  readonly stepSeconds: number
  /** Số bước một vòng. */
  readonly phraseSteps: number
  /** Đẩy hit ở bước lẻ muộn chừng này (giây) — swing. 0 = đều. */
  readonly swingSeconds: number
  readonly timbre: Record<ScoreVoice, VoiceTimbre>
  readonly notes: readonly ScoreNote[]
  readonly drums: readonly DrumHit[]
  /** Nốt bắt đầu tại `step`; bước ngoài vòng ⇒ mảng rỗng (không undefined). */
  readonly notesAtStep: (step: number) => readonly ScoreNote[]
  readonly drumsAtStep: (step: number) => readonly DrumHit[]
}

/** Dựng một lần lúc nạp module — scheduler không phải filter mỗi tick. */
function groupByStep<T extends { readonly step: number }>(
  items: readonly T[],
): ReadonlyMap<number, readonly T[]> {
  const map = new Map<number, T[]>()
  for (const item of items) {
    const bucket = map.get(item.step) ?? []
    bucket.push(item)
    map.set(item.step, bucket)
  }
  return map
}

function buildTrack(input: {
  style: MusicStyle
  stepSeconds: number
  phraseSteps: number
  swingSeconds: number
  notes: readonly ScoreNote[]
  drums: readonly DrumHit[]
}): MusicTrack {
  const notesByStep = groupByStep(input.notes)
  const drumsByStep = groupByStep(input.drums)
  return {
    style: input.style,
    stepSeconds: input.stepSeconds,
    phraseSteps: input.phraseSteps,
    swingSeconds: input.swingSeconds,
    timbre: VOICE_TIMBRE,
    notes: input.notes,
    drums: input.drums,
    notesAtStep: (step) => notesByStep.get(step) ?? [],
    drumsAtStep: (step) => drumsByStep.get(step) ?? [],
  }
}

export const TRACKS: Record<MusicStyle, MusicTrack> = {
  chill: buildTrack({
    style: 'chill',
    stepSeconds: STEP_SECONDS,
    phraseSteps: PHRASE_STEPS,
    swingSeconds: 0,
    notes: phraseNotes(),
    drums: [],
  }),
  lofi: buildTrack({
    style: 'lofi',
    stepSeconds: LOFI_STEP_SECONDS,
    phraseSteps: LOFI_PHRASE_STEPS,
    swingSeconds: LOFI_SWING_SECONDS,
    notes: LOFI_NOTES,
    drums: LOFI_DRUMS,
  }),
}

export function trackFor(style: MusicStyle): MusicTrack {
  return TRACKS[style]
}
