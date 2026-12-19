/**
 * Danh mục bản nhạc nền — một chỗ duy nhất biết "có những kiểu nhạc nào".
 *
 * ── Vì sao tách khỏi `engine.ts` ───────────────────────────────────────────
 * Engine chỉ nên biết *cách phát* (oscillator, envelope, trống, scheduler).
 * *Phát bản nào* là dữ liệu: `ballad.ts` (Ballad), `score.ts` (Chill), `lofi.ts`
 * (Lo-fi) và `valse.ts` (Valse). Tách ra để thêm bản mới chỉ là thêm một file
 * dữ liệu + một dòng trong `TRACKS`, không đụng vào code phát tiếng.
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
  BALLAD_DRUMS,
  BALLAD_EFFECTS,
  BALLAD_NOTES,
  BALLAD_PHRASE_STEPS,
  BALLAD_STEP_SECONDS,
  BALLAD_SWING_SECONDS,
  BALLAD_TIMBRE,
} from './ballad'
import {
  LOFI_DRUMS,
  LOFI_NOTES,
  LOFI_PHRASE_STEPS,
  LOFI_STEP_SECONDS,
  LOFI_SWING_SECONDS,
} from './lofi'
import {
  VALSE_DRUMS,
  VALSE_NOTES,
  VALSE_PHRASE_STEPS,
  VALSE_STEP_SECONDS,
  VALSE_SWING_SECONDS,
} from './valse'

import type { MusicStyle } from './style'

export {
  DEFAULT_MUSIC_STYLE,
  MUSIC_STYLES,
  isMusicStyle,
  nextStyle,
  styleLabel,
  type MusicStyle,
} from './style'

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
  /**
   * Biên độ các hài bậc 1, 2, 3… (tuỳ chọn). Có ⇒ engine dựng `PeriodicWave`
   * để tiếng giàu hài như piano/EP; thiếu `createPeriodicWave` thì rơi về `wave`.
   */
  readonly partials?: readonly number[]
}

/** Cấu hình reverb của một bản nhạc. */
export interface ReverbSettings {
  /** Độ dài impulse, giây. */
  readonly seconds: number
  /** Hệ số tắt dần của impulse (càng lớn tắt càng nhanh). */
  readonly decay: number
  /** Mức gửi ướt (0..1). */
  readonly wet: number
  /** Lọc thông cao trước convolver để bass không bị đục. */
  readonly highpassHz: number
}

/**
 * Hiệu ứng toàn bản. Bản không khai báo ⇒ graph giữ nguyên như cũ (master nối
 * thẳng ra loa), ba bản cũ không đổi tiếng.
 */
export interface TrackEffects {
  /** Lọc thông thấp trên đường khô (Hz). */
  readonly toneHz?: number
  readonly reverb?: ReverbSettings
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
  /** Hiệu ứng toàn bản (reverb/lọc). Bỏ trống = phát khô như ba bản cũ. */
  readonly effects?: TrackEffects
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
  timbre?: Record<ScoreVoice, VoiceTimbre>
  effects?: TrackEffects
}): MusicTrack {
  const notesByStep = groupByStep(input.notes)
  const drumsByStep = groupByStep(input.drums)
  return {
    style: input.style,
    stepSeconds: input.stepSeconds,
    phraseSteps: input.phraseSteps,
    swingSeconds: input.swingSeconds,
    timbre: input.timbre ?? VOICE_TIMBRE,
    notes: input.notes,
    drums: input.drums,
    ...(input.effects === undefined ? {} : { effects: input.effects }),
    notesAtStep: (step) => notesByStep.get(step) ?? [],
    drumsAtStep: (step) => drumsByStep.get(step) ?? [],
  }
}

export const TRACKS: Record<MusicStyle, MusicTrack> = {
  ballad: buildTrack({
    style: 'ballad',
    stepSeconds: BALLAD_STEP_SECONDS,
    phraseSteps: BALLAD_PHRASE_STEPS,
    swingSeconds: BALLAD_SWING_SECONDS,
    notes: BALLAD_NOTES,
    drums: BALLAD_DRUMS,
    timbre: BALLAD_TIMBRE,
    effects: BALLAD_EFFECTS,
  }),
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
  valse: buildTrack({
    style: 'valse',
    stepSeconds: VALSE_STEP_SECONDS,
    phraseSteps: VALSE_PHRASE_STEPS,
    swingSeconds: VALSE_SWING_SECONDS,
    notes: VALSE_NOTES,
    drums: VALSE_DRUMS,
  }),
}

export function trackFor(style: MusicStyle): MusicTrack {
  return TRACKS[style]
}
