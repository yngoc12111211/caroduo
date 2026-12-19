/**
 * Bản "Valse" (nhịp van-xe 3/4) — dữ liệu THUẦN, không chạm Web API.
 *
 * ── Vì sao có bản thứ ba ──────────────────────────────────────────────────
 *   • Chill  (score.ts) — khúc ngũ cung không trống, 4/4, cảm giác trôi.
 *   • Lo-fi  (lofi.ts)  — beat hip-hop 4/4, có trống + swing, hợp âm 7 màu.
 *   • Valse  (file này) — nhịp 3/4 "um-pa-pa" cổ điển: trầm ở phách 1, hai
 *     tiếng nhẹ ở phách 2–3. Người lớn tuổi / người chơi quen nhạc Việt
 *     "van-xe" nhận ra nhịp ngay từ ô đầu, và không trùng cảm giác hai bản kia.
 *
 * ── Khác hai bản kia ở đâu ────────────────────────────────────────────────
 *   • Ô chỉ 6 bước (3 phách × 2 móc đơn), KHÔNG phải 8 bước như 4/4. Bước
 *     0.26s ⇒ phách 0.52s (≈115 BPM), ô 1.56s, vòng 24 ô = 144 bước ≈ 37.4s.
 *   • KHÔNG swing (`swingSeconds = 0`): van-xe phải đều như đồng hồ khiêu vũ.
 *   • Trống: kick nhẹ ở phách 1, hat rất nhỏ ở phách 2 và 3 ⇒ nghe "bùm –
 *     tách – tách"; câu B (ô 8–15) thêm snare mỏng ở phách 2 để đổi màu.
 *   • Hoà âm Rê trưởng đầy đủ (có nửa cung, khác ngũ cung bản Chill):
 *     A  (ô 0–7):  D | D | G | A7 | D | Bm | Em | A7
 *     B  (ô 8–15): G | Em | A7 | D | Bm | Em | A7 | A7
 *     A' (ô 16–23): D | D | G | A7 | D | Bm | Em | A7  (giai điệu khác câu A)
 *
 * ── Quãng của bốn bè (giữ y hệt hai bản kia để dùng chung `VOICE_TIMBRE`) ──
 * bass < 50, pad 50–69, lead 71–78, bell 81–88.
 */

import type { ScoreNote } from './score'
import type { DrumHit } from './track'

/** Thời lượng một bước (móc đơn), giây. 0.26s ⇒ phách 0.52s ≈ 115 BPM. */
export const VALSE_STEP_SECONDS = 0.26

/** Số bước mỗi phách (đen = 2 móc đơn). */
export const VALSE_STEPS_PER_BEAT = 2

/** Nhịp 3/4 — ba phách mỗi ô. */
export const VALSE_BEATS_PER_BAR = 3

/** Số bước một ô: 3 phách × 2 bước = 6. */
export const VALSE_BAR_STEPS = VALSE_BEATS_PER_BAR * VALSE_STEPS_PER_BEAT

/** Số ô của vòng — câu A 8 ô + câu B 8 ô + câu A' 8 ô. */
export const VALSE_BARS = 24

/** Tổng số bước một vòng: 24 × 6 = 144 (≈ 37.4 giây). */
export const VALSE_PHRASE_STEPS = VALSE_BARS * VALSE_BAR_STEPS

/** Van-xe giữ nhịp đều — không swing (khác lo-fi). */
export const VALSE_SWING_SECONDS = 0

/** Hợp âm 3 nốt pad (quãng 50–69). */
const D_MAJOR = [50, 57, 66] // D3 A3 F#4
const G_MAJOR = [55, 59, 62] // G3 B3 D4
const A_SEVEN = [57, 61, 67] // A3 C#4 G4
const B_MINOR = [59, 62, 66] // B3 D4 F#4
const E_MINOR = [52, 55, 59] // E3 G3 B3

/** Bass < 50: gốc + quãng năm (cùng quãng trầm với hai bản kia). */
const BASS_D = { root: 38, fifth: 45 } // D2 / A2
const BASS_G = { root: 43, fifth: 38 } // G2 / D2
const BASS_A = { root: 45, fifth: 40 } // A2 / E2
const BASS_BM = { root: 47, fifth: 42 } // B2 / F#2
const BASS_EM = { root: 40, fifth: 47 } // E2 / B2

/** Pad: 3 nốt hợp âm ngân cả ô (6 bước). */
function padChord(step: number, midis: readonly number[]): ScoreNote[] {
  return midis.map((midi) => ({ step, midi, steps: VALSE_BAR_STEPS, gain: 0.07, voice: 'pad' }))
}

/**
 * Bass "um-pa": gốc ngân 1 phách ở đầu ô, quãng năm nhẹ ở phách 3 dẫn sang
 * ô sau (phách 2 để trống cho pad + hat "pa").
 */
function bassBar(step: number, chord: { root: number; fifth: number }): ScoreNote[] {
  return [
    { step, midi: chord.root, steps: 2, gain: 0.30, voice: 'bass' },
    { step: step + 4, midi: chord.fifth, steps: 1, gain: 0.14, voice: 'bass' },
  ]
}

/** Một ô giai điệu: `[offset trong ô, midi, số bước, biên độ]`. */
type LeadHit = readonly [offset: number, midi: number, steps: number, gain: number]

/**
 * Giai điệu 24 ô (lead, quãng 71–78: B4 C#5 D5 E5 F#5 — thang Rê trưởng).
 * Chủ yếu nốt đen (2 bước) theo phách 1-2-3, thỉnh thoảng ngân 2 phách.
 * Câu A, B, A' khác nhau để vòng 37 giây không lộ chỗ lặp.
 */
const LEAD_BARS: readonly (readonly LeadHit[])[] = [
  // ── Câu A (ô 0–7) — mở bằng rải lên D–E–F# ────────────────────────────
  [[0, 74, 2, 0.22], [2, 76, 2, 0.22], [4, 78, 2, 0.24]],
  [[0, 78, 4, 0.24], [4, 76, 2, 0.22]],
  [[0, 74, 2, 0.22], [2, 71, 2, 0.22], [4, 74, 2, 0.22]],
  [[0, 73, 2, 0.22], [2, 76, 2, 0.22], [4, 74, 2, 0.22]],
  [[0, 74, 2, 0.22], [2, 78, 2, 0.22], [4, 76, 2, 0.22]],
  [[0, 78, 2, 0.22], [2, 74, 2, 0.22], [4, 71, 2, 0.22]],
  [[0, 71, 2, 0.22], [2, 74, 2, 0.22], [4, 76, 2, 0.22]],
  [[0, 76, 4, 0.24], [4, 73, 2, 0.20]],
  // ── Câu B (ô 8–15) — lên cao, ngân ở phách 1 rồi hạ dần ──────────────
  [[0, 78, 2, 0.22], [2, 74, 2, 0.22], [4, 71, 2, 0.22]],
  [[0, 76, 2, 0.22], [2, 74, 2, 0.22], [4, 71, 2, 0.22]],
  [[0, 73, 2, 0.22], [2, 74, 2, 0.22], [4, 76, 2, 0.22]],
  [[0, 78, 4, 0.24], [4, 74, 2, 0.22]],
  [[0, 78, 2, 0.22], [2, 76, 2, 0.22], [4, 74, 2, 0.22]],
  [[0, 76, 2, 0.22], [2, 74, 2, 0.22], [4, 71, 2, 0.22]],
  [[0, 73, 2, 0.22], [2, 76, 2, 0.22], [4, 78, 2, 0.22]],
  [[0, 76, 4, 0.24], [4, 73, 2, 0.20]],
  // ── Câu A' (ô 16–23) — nhắc câu A nhưng đảo đầu câu + kết khác ────────
  [[0, 78, 2, 0.22], [2, 76, 2, 0.22], [4, 74, 2, 0.22]],
  [[0, 76, 4, 0.24], [4, 78, 2, 0.22]],
  [[0, 74, 2, 0.22], [2, 71, 2, 0.22], [4, 74, 2, 0.22]],
  [[0, 73, 2, 0.22], [2, 76, 2, 0.22], [4, 74, 2, 0.22]],
  [[0, 74, 2, 0.22], [2, 78, 2, 0.22], [4, 76, 2, 0.22]],
  [[0, 74, 2, 0.22], [2, 71, 2, 0.22], [4, 74, 2, 0.22]],
  [[0, 76, 2, 0.22], [2, 74, 2, 0.22], [4, 71, 2, 0.22]],
  [[0, 73, 2, 0.22], [2, 76, 2, 0.22], [4, 73, 2, 0.20]],
]

/** Hợp âm từng ô (ô → 3 nốt pad). */
const CHORDS: readonly (readonly number[])[] = [
  D_MAJOR, D_MAJOR, G_MAJOR, A_SEVEN, D_MAJOR, B_MINOR, E_MINOR, A_SEVEN,
  G_MAJOR, E_MINOR, A_SEVEN, D_MAJOR, B_MINOR, E_MINOR, A_SEVEN, A_SEVEN,
  D_MAJOR, D_MAJOR, G_MAJOR, A_SEVEN, D_MAJOR, B_MINOR, E_MINOR, A_SEVEN,
]

/** Bass từng ô. */
const BASSES: readonly { root: number; fifth: number }[] = [
  BASS_D, BASS_D, BASS_G, BASS_A, BASS_D, BASS_BM, BASS_EM, BASS_A,
  BASS_G, BASS_EM, BASS_A, BASS_D, BASS_BM, BASS_EM, BASS_A, BASS_A,
  BASS_D, BASS_D, BASS_G, BASS_A, BASS_D, BASS_BM, BASS_EM, BASS_A,
]

/** Chuông điểm sáng ở đầu câu B, câu A' và giữa câu A' (A5=81, B5=83, D6=86). */
const BELL: readonly ScoreNote[] = [
  { step: 12, midi: 86, steps: 2, gain: 0.06, voice: 'bell' }, // D6 — đầu ô 2 (G)
  { step: 48, midi: 83, steps: 2, gain: 0.06, voice: 'bell' }, // B5 — đầu câu B
  { step: 96, midi: 86, steps: 2, gain: 0.06, voice: 'bell' }, // D6 — đầu câu A'
  { step: 120, midi: 81, steps: 2, gain: 0.06, voice: 'bell' }, // A5 — đầu ô 20 (D)
]

/** Rải giai điệu của các ô thành nốt tuyệt đối. */
function leadNotes(): ScoreNote[] {
  const notes: ScoreNote[] = []
  for (let bar = 0; bar < VALSE_BARS; bar += 1) {
    const base = bar * VALSE_BAR_STEPS
    for (const [offset, midi, steps, gain] of LEAD_BARS[bar] ?? []) {
      notes.push({ step: base + offset, midi, steps, gain, voice: 'lead' })
    }
  }
  return notes
}

/** Toàn bộ nốt có cao độ của bản valse. */
export const VALSE_NOTES: readonly ScoreNote[] = (() => {
  const notes: ScoreNote[] = []
  for (let bar = 0; bar < VALSE_BARS; bar += 1) {
    const step = bar * VALSE_BAR_STEPS
    const chord = CHORDS[bar] ?? D_MAJOR
    const bass = BASSES[bar] ?? BASS_D
    notes.push(...bassBar(step, bass), ...padChord(step, chord))
  }
  notes.push(...leadNotes(), ...BELL)
  return notes
})()

/**
 * Trống "um-pa-pa" của một ô: kick nhẹ ở phách 1, hat ở phách 2 và 3.
 * Câu B (ô 8–15) thêm snare mỏng ở phách 2 để đổi màu giữa bài.
 */
function barDrums(bar: number): DrumHit[] {
  const base = bar * VALSE_BAR_STEPS
  const hits: DrumHit[] = [
    { step: base, voice: 'kick', gain: 0.28 },
    { step: base + VALSE_STEPS_PER_BEAT, voice: 'hat', gain: 0.05 },
    { step: base + VALSE_STEPS_PER_BEAT * 2, voice: 'hat', gain: 0.05 },
  ]
  if (bar >= 8 && bar <= 15) {
    hits.push({ step: base + VALSE_STEPS_PER_BEAT, voice: 'snare', gain: 0.10 })
  }
  return hits
}

/** Toàn bộ hit trống của bản valse. */
export const VALSE_DRUMS: readonly DrumHit[] = (() => {
  const hits: DrumHit[] = []
  for (let bar = 0; bar < VALSE_BARS; bar += 1) hits.push(...barDrums(bar))
  return hits
})()
