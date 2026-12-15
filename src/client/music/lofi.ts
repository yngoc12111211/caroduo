/**
 * Bản "lo-fi / chill ambient" — dữ liệu THUẦN, không chạm Web API.
 *
 * ── Vì sao có bản thứ hai ──────────────────────────────────────────────────
 * Bản "Chill" (`score.ts`) là ngũ cung Rê trưởng, 4 bè, không trống — nghe sạch
 * nhưng thiếu nhịp, dễ trôi. Người chơi quen "lo-fi beats để tập trung" muốn
 * có tiếng trống đều, hợp âm 7 màu jazz và chút swing. Đây là bản đó.
 *
 * ── Khác bản Chill ở đâu ───────────────────────────────────────────────────
 *   • Nhịp chậm hơn: bước 0.40s (≈75 BPM tính theo phách đen) ⇒ vòng 96 bước
 *     ≈ 38.4s. Vòng dài để tai không nhận ra chỗ lặp.
 *   • Có TRỐNG: kick (bùm), snare (tách) ở phách 2 và 6 của mỗi ô, hat ở các
 *     bước lẻ. Đây là thứ làm nên "lo-fi beat" — phần hoà âm một mình không đủ.
 *   • SWING: hit ở bước LẺ bị đẩy muộn `LOFI_SWING_SECONDS` (≈15% bước) ⇒
 *     cảm giác "lười", không đều như máy đếm nhịp.
 *   • Hợp âm 7 màu jazz: Dmaj7 → Bm7 → Gmaj7 → A7; nửa sau đổi sang
 *     Em7 → A7 → Gmaj7 → A7 → Dmaj7 để câu B không trùng câu A.
 *
 * ── Quãng của bốn bè (giữ y bản Chill) ─────────────────────────────────────
 * bass < 50, pad 50–69, lead 71–78, bell 81–88. Giữ đúng quãng để engine dùng
 * chung `VOICE_TIMBRE`, và để test khoá được "không lẫn vai".
 */

import type { ScoreNote } from './score'
import type { DrumHit } from './track'

/** Thời lượng một bước, giây. 0.40s ⇒ vòng 96 bước ≈ 38.4s (75 BPM). */
export const LOFI_STEP_SECONDS = 0.4

/** Số bước một vòng — 12 ô × 8 bước (nhịp 4/4, mỗi bước là móc đơn). */
export const LOFI_PHRASE_STEPS = 96

/** Số ô của vòng. Mỗi ô 8 bước. */
export const LOFI_BARS = LOFI_PHRASE_STEPS / 8

/** Đẩy hit ở bước lẻ muộn chừng này — tạo swing. 0.06s ≈ 15% bước. */
export const LOFI_SWING_SECONDS = 0.06

/** Hợp âm mỗi ô (4 nốt pad). Đặt tên để đọc được tiến trình. */
const D_MAJ7 = [50, 54, 57, 61] // D3 F#3 A3 C#4
const B_MIN7 = [59, 62, 66, 69] // B3 D4 F#4 A4
const G_MAJ7 = [55, 59, 62, 66] // G3 B3 D4 F#4
const A_7 = [57, 61, 64, 67] // A3 C#4 E4 G4
const E_MIN7 = [52, 55, 59, 62] // E3 G3 B3 D4

/** Gốc + quãng năm của từng ô, viết dưới dạng MIDI (đều < 50). */
const BASS_D = { root: 38, fifth: 45 } // D2 / A2
const BASS_BM = { root: 47, fifth: 42 } // B2 / F#2
const BASS_G = { root: 43, fifth: 38 } // G2 / D2
const BASS_A = { root: 45, fifth: 40 } // A2 / E2
const BASS_EM = { root: 40, fifth: 47 } // E2 / B2

/** Pad: 4 nốt hợp âm ngân cả ô. */
function padChord(step: number, midis: readonly number[]): ScoreNote[] {
  return midis.map((midi) => ({ step, midi, steps: 8, gain: 0.06, voice: 'pad' }))
}

/**
 * Bass "boom-bap": gốc ở đầu ô, gốc nhắc lại ở bước 3 (lệch nhịp), quãng năm
 * ở bước 6 dẫn sang ô sau. Ngân 2 bước mỗi nốt để không đục.
 */
function bassBar(step: number, chord: { root: number; fifth: number }): ScoreNote[] {
  return [
    { step, midi: chord.root, steps: 2, gain: 0.32, voice: 'bass' },
    { step: step + 3, midi: chord.root, steps: 2, gain: 0.26, voice: 'bass' },
    { step: step + 6, midi: chord.fifth, steps: 2, gain: 0.24, voice: 'bass' },
  ]
}

/** Trống của một ô: kick 0 & 3, snare 2 & 6, hat ở các bước lẻ. */
function barDrums(bar: number): DrumHit[] {
  const base = bar * 8
  const hits: DrumHit[] = [
    { step: base, voice: 'kick', gain: 0.55 },
    { step: base + 3, voice: 'kick', gain: 0.42 },
    { step: base + 2, voice: 'snare', gain: 0.22 },
    { step: base + 6, voice: 'snare', gain: 0.22 },
  ]
  for (const offset of [1, 3, 5, 7]) {
    hits.push({ step: base + offset, voice: 'hat', gain: 0.07 })
  }
  // Cuối mỗi câu (ô 6 và ô 12) thêm một cú kick rơi để "đẩy" sang câu sau.
  if (bar === 5 || bar === 11) hits.push({ step: base + 7, voice: 'kick', gain: 0.34 })
  return hits
}

/**
 * Tiến trình 12 ô:
 *   câu A (ô 1–6):  Dmaj7 | Bm7 | Gmaj7 | A7 | Dmaj7 | Bm7
 *   câu B (ô 7–12): Em7 | A7 | Gmaj7 | A7 | Dmaj7 | Dmaj7
 */
const CHORDS: readonly (readonly number[])[] = [
  D_MAJ7,
  B_MIN7,
  G_MAJ7,
  A_7,
  D_MAJ7,
  B_MIN7,
  E_MIN7,
  A_7,
  G_MAJ7,
  A_7,
  D_MAJ7,
  D_MAJ7,
]

const BASSES: readonly { root: number; fifth: number }[] = [
  BASS_D,
  BASS_BM,
  BASS_G,
  BASS_A,
  BASS_D,
  BASS_BM,
  BASS_EM,
  BASS_A,
  BASS_G,
  BASS_A,
  BASS_D,
  BASS_D,
]

/** Giai điệu — rải rác, nghỉ nhiều, có nốt lệch nhịp (đặc trưng lo-fi). */
const LEAD: readonly ScoreNote[] = [
  // câu A
  { step: 0, midi: 74, steps: 3, gain: 0.24, voice: 'lead' },
  { step: 4, midi: 78, steps: 2, gain: 0.22, voice: 'lead' },
  { step: 7, midi: 76, steps: 1, gain: 0.18, voice: 'lead' },
  { step: 8, midi: 74, steps: 2, gain: 0.22, voice: 'lead' },
  { step: 11, midi: 71, steps: 2, gain: 0.20, voice: 'lead' },
  { step: 14, midi: 74, steps: 2, gain: 0.20, voice: 'lead' },
  { step: 16, midi: 78, steps: 3, gain: 0.24, voice: 'lead' },
  { step: 20, midi: 74, steps: 2, gain: 0.22, voice: 'lead' },
  { step: 23, midi: 71, steps: 1, gain: 0.18, voice: 'lead' },
  { step: 24, midi: 76, steps: 2, gain: 0.22, voice: 'lead' },
  { step: 27, midi: 74, steps: 2, gain: 0.20, voice: 'lead' },
  { step: 30, midi: 71, steps: 2, gain: 0.18, voice: 'lead' },
  { step: 32, midi: 74, steps: 2, gain: 0.24, voice: 'lead' },
  { step: 35, midi: 78, steps: 2, gain: 0.22, voice: 'lead' },
  { step: 38, midi: 76, steps: 1, gain: 0.18, voice: 'lead' },
  { step: 40, midi: 71, steps: 2, gain: 0.20, voice: 'lead' },
  { step: 43, midi: 74, steps: 2, gain: 0.20, voice: 'lead' },
  { step: 46, midi: 76, steps: 2, gain: 0.20, voice: 'lead' },
  // câu B — mở cao hơn rồi hạ dần
  { step: 48, midi: 76, steps: 3, gain: 0.24, voice: 'lead' },
  { step: 52, midi: 74, steps: 2, gain: 0.22, voice: 'lead' },
  { step: 55, midi: 71, steps: 1, gain: 0.18, voice: 'lead' },
  { step: 56, midi: 74, steps: 2, gain: 0.22, voice: 'lead' },
  { step: 59, midi: 76, steps: 2, gain: 0.20, voice: 'lead' },
  { step: 62, midi: 78, steps: 2, gain: 0.18, voice: 'lead' },
  { step: 64, midi: 78, steps: 2, gain: 0.24, voice: 'lead' },
  { step: 67, midi: 76, steps: 2, gain: 0.22, voice: 'lead' },
  { step: 70, midi: 74, steps: 1, gain: 0.18, voice: 'lead' },
  { step: 72, midi: 76, steps: 2, gain: 0.22, voice: 'lead' },
  { step: 75, midi: 74, steps: 2, gain: 0.22, voice: 'lead' },
  { step: 78, midi: 71, steps: 1, gain: 0.18, voice: 'lead' },
  { step: 80, midi: 74, steps: 3, gain: 0.24, voice: 'lead' },
  { step: 84, midi: 71, steps: 2, gain: 0.18, voice: 'lead' },
  { step: 87, midi: 74, steps: 1, gain: 0.18, voice: 'lead' },
  { step: 88, midi: 78, steps: 2, gain: 0.22, voice: 'lead' },
  { step: 91, midi: 74, steps: 2, gain: 0.20, voice: 'lead' },
  { step: 94, midi: 76, steps: 2, gain: 0.16, voice: 'lead' },
]

/** Chuông/piano lẻ — điểm sáng ở mỗi lần đổi câu, rất nhỏ. */
const BELL: readonly ScoreNote[] = [
  { step: 8, midi: 81, steps: 2, gain: 0.05, voice: 'bell' }, // A5
  { step: 24, midi: 86, steps: 2, gain: 0.05, voice: 'bell' }, // D6
  { step: 40, midi: 88, steps: 2, gain: 0.05, voice: 'bell' }, // E6
  { step: 56, midi: 83, steps: 2, gain: 0.05, voice: 'bell' }, // B5
  { step: 72, midi: 86, steps: 2, gain: 0.05, voice: 'bell' }, // D6
  { step: 88, midi: 81, steps: 2, gain: 0.05, voice: 'bell' }, // A5
]

/** Toàn bộ nốt có cao độ của bản lo-fi. */
export const LOFI_NOTES: readonly ScoreNote[] = (() => {
  const notes: ScoreNote[] = []
  for (let bar = 0; bar < LOFI_BARS; bar += 1) {
    const step = bar * 8
    const chord = CHORDS[bar] ?? D_MAJ7
    const bass = BASSES[bar] ?? BASS_D
    notes.push(...bassBar(step, bass), ...padChord(step, chord))
  }
  notes.push(...LEAD, ...BELL)
  return notes
})()

/** Toàn bộ hit trống của bản lo-fi. */
export const LOFI_DRUMS: readonly DrumHit[] = (() => {
  const hits: DrumHit[] = []
  for (let bar = 0; bar < LOFI_BARS; bar += 1) hits.push(...barDrums(bar))
  return hits
})()
