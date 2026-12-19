/**
 * Bản "Ballad" — piano nhẹ nhàng kiểu nhạc pop ballad đang thịnh hành.
 *
 * ── Vì sao có bản thứ tư (và vì sao nó là mặc định mới) ─────────────────────
 * Ba bản đầu (Chill / Lo-fi / Valse) đều dựng từ oscillator khô không reverb:
 * nghe "beep nhựa", không gian phẳng. Người nghe thử trên điện thoại đánh giá
 * là dở. Bản Ballad sửa đúng GỐC âm thanh thay vì chỉ đổi giai điệu:
 *   • Nhạc cụ chính là piano/EP mềm (sóng hài `partials` tắt dần) thay cho
 *     triangle chói.
 *   • Có REVERB (Convolver với impulse sinh sẵn) + lọc thông thấp trên toàn
 *     bản ⇒ âm thanh ấm, có không gian, hết cảm giác tiếng máy.
 *   • Không trống gõ — ballad nhẹ chỉ cần bass + pad + piano + chuông thưa.
 *
 * ── Giai điệu ───────────────────────────────────────────────────────────────
 * Đô trưởng (C), tiến trình ballad quen thuộc 16 ô, mỗi ô 8 bước (4/4):
 *   A: Cmaj7 | G/B | Am7 | Fmaj7 | Cmaj7 | Em7 | Fmaj7 | G
 *   B: Fmaj7 | G | Em7 | Am7 | Dm7 | G | Cmaj7 | Cadd9
 * Câu A dịu, câu B mở cao lên G5 rồi hạ dần về C5. Giai điệu chỉ đi bậc / nhảy
 * tối đa quãng bốn (≤ 5 nửa cung) — đủ "nhẹ nhàng", không kịch tính.
 * Đây là giai điệu TỰ VIẾT, không chép bài hát có bản quyền nào.
 *
 * ── Quãng bốn bè ────────────────────────────────────────────────────────────
 * bass < 50 (36–49), pad 50–69, lead 67–79, bell 80–88. Không chạm Web API:
 * mọi thứ ở đây là dữ liệu thuần để test tĩnh và tái lập được.
 */

import type { ScoreNote, ScoreVoice } from './score'
import type { DrumHit, TrackEffects, VoiceTimbre } from './track'

/** Thời lượng một bước (móc đơn), giây. 0.42s ⇒ 16 ô ≈ 53.8s, ~71 BPM. */
export const BALLAD_STEP_SECONDS = 0.42

/** Số bước một ô (4/4, mỗi bước là móc đơn). */
export const BALLAD_BAR_STEPS = 8

/** Số ô của vòng. */
export const BALLAD_BARS = 16

/** Số bước một vòng — đủ dài (≥ 50 giây) để không lộ chỗ lặp. */
export const BALLAD_PHRASE_STEPS = BALLAD_BARS * BALLAD_BAR_STEPS

/** Ballad không swing — nhịp đều, mềm. */
export const BALLAD_SWING_SECONDS = 0

/** Hợp âm (4 nốt pad, MIDI 50–69) cho từng ô. */
const C_MAJ7 = [55, 59, 60, 64] as const // G3 B3 C4 E4
const G_OVER_B = [55, 59, 62, 67] as const // G3 B3 D4 G4
const A_MIN7 = [57, 60, 64, 67] as const // A3 C4 E4 G4
const F_MAJ7 = [53, 57, 60, 64] as const // F3 A3 C4 E4
const E_MIN7 = [52, 55, 59, 62] as const // E3 G3 B3 D4
const D_MIN7 = [50, 53, 57, 60] as const // D3 F3 A3 C4
const G_MAJOR = [55, 59, 62, 67] as const // G3 B3 D4 G4
const C_ADD9 = [55, 60, 62, 64] as const // G3 C4 D4 E4

/**
 * Tiến trình 16 ô:
 *   câu A (ô 0–7):  Cmaj7 | G/B | Am7 | Fmaj7 | Cmaj7 | Em7 | Fmaj7 | G
 *   câu B (ô 8–15): Fmaj7 | G | Em7 | Am7 | Dm7 | G | Cmaj7 | Cadd9
 */
const CHORDS: readonly (readonly number[])[] = [
  C_MAJ7,
  G_OVER_B,
  A_MIN7,
  F_MAJ7,
  C_MAJ7,
  E_MIN7,
  F_MAJ7,
  G_MAJOR,
  F_MAJ7,
  G_MAJOR,
  E_MIN7,
  A_MIN7,
  D_MIN7,
  G_MAJOR,
  C_MAJ7,
  C_ADD9,
]

/** Gốc bass từng ô (đều < 50): C3 B2 A2 F2 C3 E2 F2 G2 | F2 G2 E2 A2 D2 G2 C3 C3. */
const BASS_ROOTS: readonly number[] = [
  48, 47, 45, 41, 48, 40, 41, 43, 41, 43, 40, 45, 38, 43, 48, 48,
]

/**
 * Giai điệu piano — câu A (bước 0–63) dịu, câu B (64–127) mở cao lên G5.
 * Mọi bước nhảy giữa hai nốt liền nhau ≤ 5 nửa cung (quãng bốn đúng).
 */
const LEAD: readonly ScoreNote[] = [
  // ── Câu A ────────────────────────────────────────────────────────────────
  { step: 0, midi: 76, steps: 4, gain: 0.22, voice: 'lead' }, // E5
  { step: 4, midi: 74, steps: 2, gain: 0.18, voice: 'lead' }, // D5
  { step: 6, midi: 72, steps: 2, gain: 0.18, voice: 'lead' }, // C5
  { step: 8, midi: 74, steps: 4, gain: 0.20, voice: 'lead' }, // D5
  { step: 12, midi: 71, steps: 4, gain: 0.18, voice: 'lead' }, // B4
  { step: 16, midi: 72, steps: 3, gain: 0.20, voice: 'lead' }, // C5
  { step: 19, midi: 71, steps: 1, gain: 0.15, voice: 'lead' }, // B4
  { step: 20, midi: 69, steps: 4, gain: 0.18, voice: 'lead' }, // A4
  { step: 24, midi: 69, steps: 2, gain: 0.17, voice: 'lead' }, // A4
  { step: 26, midi: 72, steps: 2, gain: 0.19, voice: 'lead' }, // C5
  { step: 28, midi: 69, steps: 4, gain: 0.18, voice: 'lead' }, // A4
  { step: 32, midi: 67, steps: 2, gain: 0.17, voice: 'lead' }, // G4
  { step: 34, midi: 72, steps: 4, gain: 0.20, voice: 'lead' }, // C5
  { step: 38, midi: 76, steps: 2, gain: 0.20, voice: 'lead' }, // E5
  { step: 40, midi: 74, steps: 4, gain: 0.20, voice: 'lead' }, // D5
  { step: 44, midi: 76, steps: 2, gain: 0.19, voice: 'lead' }, // E5
  { step: 46, midi: 74, steps: 2, gain: 0.18, voice: 'lead' }, // D5
  { step: 48, midi: 72, steps: 4, gain: 0.20, voice: 'lead' }, // C5
  { step: 52, midi: 69, steps: 4, gain: 0.18, voice: 'lead' }, // A4
  { step: 56, midi: 74, steps: 4, gain: 0.21, voice: 'lead' }, // D5
  { step: 60, midi: 71, steps: 4, gain: 0.18, voice: 'lead' }, // B4

  // ── Câu B ────────────────────────────────────────────────────────────────
  { step: 64, midi: 72, steps: 3, gain: 0.20, voice: 'lead' }, // C5
  { step: 67, midi: 74, steps: 1, gain: 0.16, voice: 'lead' }, // D5
  { step: 68, midi: 76, steps: 4, gain: 0.22, voice: 'lead' }, // E5
  { step: 72, midi: 74, steps: 4, gain: 0.20, voice: 'lead' }, // D5
  { step: 76, midi: 79, steps: 4, gain: 0.22, voice: 'lead' }, // G5 (đỉnh)
  { step: 80, midi: 79, steps: 2, gain: 0.20, voice: 'lead' }, // G5
  { step: 82, midi: 76, steps: 2, gain: 0.19, voice: 'lead' }, // E5
  { step: 84, midi: 74, steps: 4, gain: 0.19, voice: 'lead' }, // D5
  { step: 88, midi: 72, steps: 3, gain: 0.20, voice: 'lead' }, // C5
  { step: 91, midi: 71, steps: 1, gain: 0.15, voice: 'lead' }, // B4
  { step: 92, midi: 69, steps: 4, gain: 0.18, voice: 'lead' }, // A4
  { step: 96, midi: 74, steps: 4, gain: 0.21, voice: 'lead' }, // D5
  { step: 100, midi: 77, steps: 4, gain: 0.20, voice: 'lead' }, // F5
  { step: 104, midi: 76, steps: 4, gain: 0.20, voice: 'lead' }, // E5
  { step: 108, midi: 74, steps: 4, gain: 0.19, voice: 'lead' }, // D5
  { step: 112, midi: 72, steps: 4, gain: 0.20, voice: 'lead' }, // C5
  { step: 116, midi: 76, steps: 2, gain: 0.20, voice: 'lead' }, // E5
  { step: 118, midi: 74, steps: 2, gain: 0.18, voice: 'lead' }, // D5
  { step: 120, midi: 72, steps: 8, gain: 0.22, voice: 'lead' }, // C5 ngân cuối
]

/** Chuông thưa — điểm sáng ở chuyển câu, rất nhỏ để không chói. */
const BELL: readonly ScoreNote[] = [
  { step: 32, midi: 84, steps: 6, gain: 0.04, voice: 'bell' }, // C6
  { step: 64, midi: 81, steps: 6, gain: 0.04, voice: 'bell' }, // A5
  { step: 96, midi: 86, steps: 6, gain: 0.04, voice: 'bell' }, // D6
  { step: 120, midi: 88, steps: 8, gain: 0.035, voice: 'bell' }, // E6
]

/** Toàn bộ nốt có cao độ của bản Ballad. */
export const BALLAD_NOTES: readonly ScoreNote[] = (() => {
  const notes: ScoreNote[] = []
  for (let bar = 0; bar < BALLAD_BARS; bar += 1) {
    const step = bar * BALLAD_BAR_STEPS
    const chord = CHORDS[bar] ?? C_MAJ7
    for (const midi of chord) {
      notes.push({ step, midi, steps: BALLAD_BAR_STEPS, gain: 0.05, voice: 'pad' })
    }
    notes.push({
      step,
      midi: BASS_ROOTS[bar] ?? 48,
      steps: BALLAD_BAR_STEPS,
      gain: 0.24,
      voice: 'bass',
    })
  }
  notes.push(...LEAD, ...BELL)
  return notes
})()

/** Ballad nhẹ không dùng trống gõ — giữ đúng kiểu `DrumHit[]` cho engine. */
export const BALLAD_DRUMS: readonly DrumHit[] = []

/**
 * Timbre riêng cho bản Ballad — KHÔNG dùng chung `VOICE_TIMBRE` của ba bản kia.
 * `partials` (biên độ hài 1, 2, 3…) biến sine/triangle khô thành tiếng piano/EP
 * mềm; engine dùng `createPeriodicWave` để dựng, thiếu API thì rơi về `wave`.
 */
export const BALLAD_TIMBRE: Record<ScoreVoice, VoiceTimbre> = {
  bass: { wave: 'sine', attack: 0.08, pan: 0, shape: 'sustain', release: 0.7, partials: [1, 0.18] },
  pad: {
    wave: 'sine',
    attack: 0.55,
    pan: -0.22,
    shape: 'sustain',
    release: 1.1,
    partials: [1, 0.22, 0.08],
  },
  lead: {
    wave: 'triangle',
    attack: 0.012,
    pan: 0.08,
    shape: 'pluck',
    release: 0,
    partials: [1, 0.42, 0.16, 0.07, 0.03],
  },
  bell: {
    wave: 'sine',
    attack: 0.005,
    pan: 0.3,
    shape: 'pluck',
    release: 0,
    partials: [1, 0.3, 0.12, 0.05],
  },
}

/**
 * Hiệu ứng toàn bản: lọc thông thấp cắt phần chói (> 4.8kHz) + reverb gửi ướt
 * 38%, cắt trầm dưới 200Hz trước khi vào reverb để bass không bị đục.
 */
export const BALLAD_EFFECTS: TrackEffects = {
  toneHz: 4800,
  reverb: { seconds: 2.8, decay: 2.4, wet: 0.38, highpassHz: 200 },
}
