/**
 * "Bản nhạc" nền của CaroDuo — dữ liệu THUẦN, không chạm Web API.
 *
 * ── Vì sao sinh bằng Web Audio thay vì file .mp3 ───────────────────────────
 *   • Không bản quyền, không phải ghi license vào repo.
 *   • 0 KB asset: người chơi mở link trên 3G vẫn không tải thêm gì.
 *   • Đổi được tempo/giai điệu bằng sửa vài con số dưới đây.
 *
 * ── Vì sao tách khỏi engine ────────────────────────────────────────────────
 * Phần này là logic thuần (không AudioContext, không thời gian thực) nên test
 * được bằng assert thường: nốt nằm trong quãng, không chồng tiếng quá dày,
 * loop đủ dài, bước đầu có tiếng. Engine chỉ còn việc "phát đúng dữ liệu này".
 *
 * ── Thang âm ───────────────────────────────────────────────────────────────
 * Rê trưởng ngũ cung (D major pentatonic): D E F# A B. Ngũ cung không có
 * nửa cung ⇒ không bao giờ nghe "sai" dù chơi ngẫu hứng, hợp với nhạc nền lặp
 * vô hạn mà không gây mệt tai.
 */

/** Thời lượng một bước, tính bằng giây. 0.42s ⇒ vòng 32 bước ≈ 13.4s. */
export const STEP_SECONDS = 0.42

/** Số bước của một vòng. Engine lặp vô hạn theo modulo. */
export const PHRASE_STEPS = 32

export interface ScoreNote {
  /** Bước bắt đầu trong vòng (0..PHRASE_STEPS-1). */
  readonly step: number
  /** Cao độ MIDI (69 = A4 = 440Hz). */
  readonly midi: number
  /** Độ dài tính theo bước, tối thiểu 1. */
  readonly steps: number
  /** Biên độ đỉnh của nốt (0..1). Nhạc nền nên nhỏ. */
  readonly gain: number
  readonly voice: 'lead' | 'bass'
}

/**
 * Giai điệu chính + bass trầm. Viết tay (không random) để kết quả tất định —
 * cùng một bản nhạc mỗi lần mở, và test so được từng nốt.
 *
 * Bass giữ nhịp hoà âm mỗi 8 bước: D2 → A2 → D2 → G2.
 */
const SCORE: readonly ScoreNote[] = [
  // ── Bass (D2=38, A2=45, G2=43) ──────────────────────────────────────────
  { step: 0, midi: 38, steps: 8, gain: 0.55, voice: 'bass' },
  { step: 8, midi: 45, steps: 8, gain: 0.42, voice: 'bass' },
  { step: 16, midi: 38, steps: 8, gain: 0.55, voice: 'bass' },
  { step: 24, midi: 43, steps: 8, gain: 0.42, voice: 'bass' },

  // ── Giai điệu (A4=69, B4=71, D5=74, E5=76, F#5=66) ─────────────────────
  { step: 0, midi: 69, steps: 2, gain: 0.5, voice: 'lead' },
  { step: 3, midi: 74, steps: 2, gain: 0.34, voice: 'lead' },
  { step: 6, midi: 76, steps: 1, gain: 0.28, voice: 'lead' },
  { step: 8, midi: 74, steps: 2, gain: 0.4, voice: 'lead' },
  { step: 12, midi: 71, steps: 2, gain: 0.3, voice: 'lead' },
  { step: 14, midi: 69, steps: 2, gain: 0.38, voice: 'lead' },
  { step: 16, midi: 66, steps: 2, gain: 0.32, voice: 'lead' },
  { step: 20, midi: 69, steps: 2, gain: 0.38, voice: 'lead' },
  { step: 22, midi: 71, steps: 1, gain: 0.28, voice: 'lead' },
  { step: 24, midi: 74, steps: 3, gain: 0.42, voice: 'lead' },
  { step: 28, midi: 71, steps: 2, gain: 0.31, voice: 'lead' },
  { step: 30, midi: 69, steps: 2, gain: 0.3, voice: 'lead' },
]

/** Nốt theo từng bước — dựng một lần, tránh filter mỗi tick scheduler. */
const BY_STEP: ReadonlyMap<number, readonly ScoreNote[]> = (() => {
  const map = new Map<number, ScoreNote[]>()
  for (const note of SCORE) {
    const bucket = map.get(note.step) ?? []
    bucket.push(note)
    map.set(note.step, bucket)
  }
  return map
})()

/** Toàn bộ nốt của một vòng. `readonly` để không ai sửa "bản nhạc" lúc chạy. */
export function phraseNotes(): readonly ScoreNote[] {
  return SCORE
}

/** Các nốt bắt đầu tại `step`. Bước không có nốt ⇒ mảng rỗng (không phải undefined). */
export function notesAtStep(step: number): readonly ScoreNote[] {
  return BY_STEP.get(step) ?? []
}

/** MIDI → Hz. 69 = A4 = 440Hz. */
export function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12)
}
