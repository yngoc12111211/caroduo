/**
 * "Bản nhạc" nền của CaroDuo — dữ liệu THUẦN, không chạm Web API.
 *
 * ── Vì sao sinh bằng Web Audio thay vì file .mp3 ───────────────────────────
 *   • Không bản quyền, không phải ghi license vào repo.
 *   • 0 KB asset: người chơi mở link trên 3G vẫn không tải thêm gì.
 *   • Đổi được tempo/giai điệu/hợp âm bằng sửa vài con số dưới đây.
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
 *
 * ── Bốn bè (nâng cấp 2026-12-15) ───────────────────────────────────────────
 *   bass  quãng trầm, đổi hợp âm mỗi 8 bước — giữ nhịp hoà âm.
 *   pad   3 nốt hợp âm ngân dài (D → Bm → G → A), lấp khoảng trống giữa bass
 *         và giai điệu. Bản cũ chỉ có 2 bè nên nghe "trơ" và lộ vòng lặp.
 *   lead  giai điệu chính, câu A (bước 0–31) và câu B (32–63) khác nhau để
 *         vòng lặp 27 giây không bị nhận ra quá sớm.
 *   bell  một nốt chuông rất nhỏ ở mỗi lần đổi hợp âm — tạo điểm sáng, giúp
 *         chuyển đoạn có "phím" thay vì trôi đều.
 *
 * Quãng của bốn bè KHÔNG chồng nhau (bass < 50, pad 50–69, lead 71–78,
 * bell 81–88) để test khoá được "không lẫn vai" theo đúng một trục.
 */

/** Thời lượng một bước, tính bằng giây. 0.42s ⇒ vòng 64 bước ≈ 26.9s. */
export const STEP_SECONDS = 0.42

/** Số bước của một vòng. Engine lặp vô hạn theo modulo. */
export const PHRASE_STEPS = 64

/** Bè của bản nhạc — engine chọn timbre/envelope/pan theo tên này. */
export type ScoreVoice = 'bass' | 'pad' | 'lead' | 'bell'

export interface ScoreNote {
  /** Bước bắt đầu trong vòng (0..PHRASE_STEPS-1). */
  readonly step: number
  /** Cao độ MIDI (69 = A4 = 440Hz). */
  readonly midi: number
  /** Độ dài tính theo bước, tối thiểu 1. */
  readonly steps: number
  /** Biên độ đỉnh của nốt (0..1). Nhạc nền nên nhỏ. */
  readonly gain: number
  readonly voice: ScoreVoice
}

/**
 * Bass (D2=38, B2=47, G2=43, A2=45) + pad hợp âm + giai điệu + chuông.
 * Viết tay (không random) để kết quả tất định — cùng một bản nhạc mỗi lần mở,
 * và test so được từng nốt.
 *
 * Tiến trình hợp âm 8 ô, mỗi ô 8 bước: D → Bm → G → A, lặp lại và biến tấu
 * ở nửa sau (D → G → Bm → A) để câu B không trùng câu A.
 */
const SCORE: readonly ScoreNote[] = [
  // ── Bass: gốc hợp âm, ngân cả ô ─────────────────────────────────────────
  { step: 0, midi: 38, steps: 8, gain: 0.38, voice: 'bass' }, // D2
  { step: 8, midi: 47, steps: 8, gain: 0.34, voice: 'bass' }, // B2
  { step: 16, midi: 43, steps: 8, gain: 0.36, voice: 'bass' }, // G2
  { step: 24, midi: 45, steps: 8, gain: 0.34, voice: 'bass' }, // A2
  { step: 32, midi: 38, steps: 8, gain: 0.38, voice: 'bass' }, // D2
  { step: 40, midi: 43, steps: 8, gain: 0.36, voice: 'bass' }, // G2
  { step: 48, midi: 47, steps: 8, gain: 0.34, voice: 'bass' }, // B2
  { step: 56, midi: 45, steps: 8, gain: 0.34, voice: 'bass' }, // A2

  // ── Pad: 3 nốt hợp âm, ngân cả ô (D, Bm, G, A) ──────────────────────────
  // D: D3 A3 F#4
  { step: 0, midi: 50, steps: 8, gain: 0.08, voice: 'pad' },
  { step: 0, midi: 57, steps: 8, gain: 0.08, voice: 'pad' },
  { step: 0, midi: 66, steps: 8, gain: 0.08, voice: 'pad' },
  // Bm: B3 D4 F#4
  { step: 8, midi: 59, steps: 8, gain: 0.08, voice: 'pad' },
  { step: 8, midi: 62, steps: 8, gain: 0.08, voice: 'pad' },
  { step: 8, midi: 66, steps: 8, gain: 0.08, voice: 'pad' },
  // G: G3 B3 D4
  { step: 16, midi: 55, steps: 8, gain: 0.08, voice: 'pad' },
  { step: 16, midi: 59, steps: 8, gain: 0.08, voice: 'pad' },
  { step: 16, midi: 62, steps: 8, gain: 0.08, voice: 'pad' },
  // A: A3 E4 A4
  { step: 24, midi: 57, steps: 8, gain: 0.08, voice: 'pad' },
  { step: 24, midi: 64, steps: 8, gain: 0.08, voice: 'pad' },
  { step: 24, midi: 69, steps: 8, gain: 0.08, voice: 'pad' },
  // D: D3 A3 F#4
  { step: 32, midi: 50, steps: 8, gain: 0.08, voice: 'pad' },
  { step: 32, midi: 57, steps: 8, gain: 0.08, voice: 'pad' },
  { step: 32, midi: 66, steps: 8, gain: 0.08, voice: 'pad' },
  // G: G3 B3 D4
  { step: 40, midi: 55, steps: 8, gain: 0.08, voice: 'pad' },
  { step: 40, midi: 59, steps: 8, gain: 0.08, voice: 'pad' },
  { step: 40, midi: 62, steps: 8, gain: 0.08, voice: 'pad' },
  // Bm: B3 D4 F#4
  { step: 48, midi: 59, steps: 8, gain: 0.08, voice: 'pad' },
  { step: 48, midi: 62, steps: 8, gain: 0.08, voice: 'pad' },
  { step: 48, midi: 66, steps: 8, gain: 0.08, voice: 'pad' },
  // A: A3 E4 A4
  { step: 56, midi: 57, steps: 8, gain: 0.08, voice: 'pad' },
  { step: 56, midi: 64, steps: 8, gain: 0.08, voice: 'pad' },
  { step: 56, midi: 69, steps: 8, gain: 0.08, voice: 'pad' },

  // ── Lead câu A (0–31): B4=71, D5=74, E5=76, F#5=78 ─────────────────────
  { step: 0, midi: 71, steps: 3, gain: 0.34, voice: 'lead' },
  { step: 3, midi: 74, steps: 2, gain: 0.28, voice: 'lead' },
  { step: 5, midi: 76, steps: 1, gain: 0.22, voice: 'lead' },
  { step: 6, midi: 74, steps: 2, gain: 0.26, voice: 'lead' },
  { step: 8, midi: 78, steps: 2, gain: 0.28, voice: 'lead' },
  { step: 10, midi: 76, steps: 2, gain: 0.24, voice: 'lead' },
  { step: 12, midi: 74, steps: 2, gain: 0.26, voice: 'lead' },
  { step: 14, midi: 71, steps: 2, gain: 0.24, voice: 'lead' },
  { step: 16, midi: 74, steps: 3, gain: 0.30, voice: 'lead' },
  { step: 19, midi: 71, steps: 1, gain: 0.22, voice: 'lead' },
  { step: 20, midi: 76, steps: 2, gain: 0.26, voice: 'lead' },
  { step: 22, midi: 74, steps: 2, gain: 0.24, voice: 'lead' },
  { step: 24, midi: 76, steps: 2, gain: 0.30, voice: 'lead' },
  { step: 26, midi: 74, steps: 2, gain: 0.26, voice: 'lead' },
  { step: 28, midi: 71, steps: 2, gain: 0.24, voice: 'lead' },
  { step: 30, midi: 74, steps: 1, gain: 0.22, voice: 'lead' },
  { step: 31, midi: 76, steps: 1, gain: 0.22, voice: 'lead' },

  // ── Lead câu B (32–63): mở cao hơn rồi hạ dần ──────────────────────────
  { step: 32, midi: 78, steps: 2, gain: 0.30, voice: 'lead' },
  { step: 34, midi: 76, steps: 1, gain: 0.22, voice: 'lead' },
  { step: 35, midi: 74, steps: 2, gain: 0.28, voice: 'lead' },
  { step: 37, midi: 71, steps: 2, gain: 0.24, voice: 'lead' },
  { step: 39, midi: 74, steps: 1, gain: 0.22, voice: 'lead' },
  { step: 40, midi: 76, steps: 2, gain: 0.28, voice: 'lead' },
  { step: 42, midi: 74, steps: 2, gain: 0.26, voice: 'lead' },
  { step: 44, midi: 71, steps: 2, gain: 0.24, voice: 'lead' },
  { step: 46, midi: 74, steps: 2, gain: 0.24, voice: 'lead' },
  { step: 48, midi: 78, steps: 2, gain: 0.26, voice: 'lead' },
  { step: 50, midi: 76, steps: 2, gain: 0.26, voice: 'lead' },
  { step: 52, midi: 74, steps: 3, gain: 0.24, voice: 'lead' },
  { step: 55, midi: 71, steps: 1, gain: 0.22, voice: 'lead' },
  { step: 56, midi: 76, steps: 2, gain: 0.26, voice: 'lead' },
  { step: 58, midi: 74, steps: 2, gain: 0.26, voice: 'lead' },
  { step: 60, midi: 71, steps: 2, gain: 0.22, voice: 'lead' },
  { step: 62, midi: 74, steps: 2, gain: 0.20, voice: 'lead' },

  // ── Bell: điểm sáng ngay sau mỗi lần đổi hợp âm (A5=81, B5=83, D6=86, E6=88)
  { step: 8, midi: 81, steps: 2, gain: 0.07, voice: 'bell' },
  { step: 24, midi: 88, steps: 2, gain: 0.07, voice: 'bell' },
  { step: 40, midi: 86, steps: 2, gain: 0.07, voice: 'bell' },
  { step: 56, midi: 81, steps: 2, gain: 0.07, voice: 'bell' },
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
