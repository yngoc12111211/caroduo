/**
 * "Bản nhạc" nhạc nền — kiểm dữ liệu, không kiểm âm thanh.
 *
 * Lỗi cần chặn: nốt ngoài quãng nghe được, nốt âm, loop quá ngắn (nghe lặp
 * chói tai), bước đầu im lặng (bấm bật mà 2 giây không có gì), hoặc quá nhiều
 * nốt chồng nhau ⇒ clipping dù master gain nhỏ.
 */

import { describe, it, expect } from 'vitest'

import {
  PHRASE_STEPS,
  STEP_SECONDS,
  midiToHz,
  notesAtStep,
  phraseNotes,
} from '../../src/client/music/score'

describe('score — dữ liệu bản nhạc', () => {
  it('vòng dài hơn 10 giây (lặp ngắn quá sẽ nghe chói)', () => {
    expect(PHRASE_STEPS * STEP_SECONDS).toBeGreaterThan(10)
  })

  it('có nốt ngay bước 0 — bấm bật là nghe thấy, không chờ', () => {
    expect(notesAtStep(0).length).toBeGreaterThan(0)
    expect(phraseNotes().some((n) => n.step === 0)).toBe(true)
  })

  it('mọi nốt nằm trong vòng và có thời lượng/biên độ hợp lệ', () => {
    for (const note of phraseNotes()) {
      expect(Number.isInteger(note.step)).toBe(true)
      expect(note.step).toBeGreaterThanOrEqual(0)
      expect(note.step).toBeLessThan(PHRASE_STEPS)
      expect(Number.isInteger(note.steps)).toBe(true)
      expect(note.steps).toBeGreaterThanOrEqual(1)
      expect(note.gain).toBeGreaterThan(0)
      expect(note.gain).toBeLessThanOrEqual(0.6)
      expect(note.midi).toBeGreaterThanOrEqual(24)
      expect(note.midi).toBeLessThanOrEqual(96)
      expect(note.voice === 'lead' || note.voice === 'bass').toBe(true)
    }
  })

  it('bass ở quãng trầm, giai điệu ở quãng giữa — không lẫn vai', () => {
    for (const note of phraseNotes()) {
      if (note.voice === 'bass') expect(note.midi).toBeLessThan(50)
      else expect(note.midi).toBeGreaterThanOrEqual(60)
    }
    expect(phraseNotes().some((n) => n.voice === 'bass')).toBe(true)
    expect(phraseNotes().some((n) => n.voice === 'lead')).toBe(true)
  })

  it('không chồng tiếng quá dày (tổng biên độ mọi nốt đang kêu < 1.2, master chỉ 0.14)', () => {
    const total = new Array<number>(PHRASE_STEPS).fill(0)
    for (const note of phraseNotes()) {
      for (let i = 0; i < note.steps; i += 1) {
        const at = (note.step + i) % PHRASE_STEPS
        // Nốt vắt qua cuối vòng thì rơi về đầu vòng (engine lặp).
        total[at] = (total[at] ?? 0) + note.gain
      }
    }
    for (const sum of total) expect(sum).toBeLessThan(1.2)
  })

  it('trải đều vòng: ít nhất 8 bước khác nhau có nốt', () => {
    const steps = new Set(phraseNotes().map((n) => n.step))
    expect(steps.size).toBeGreaterThanOrEqual(8)
  })

  it('notesAtStep trả mảng rỗng cho bước ngoài vòng (không undefined)', () => {
    expect(notesAtStep(PHRASE_STEPS)).toEqual([])
    expect(notesAtStep(-1)).toEqual([])
    expect(notesAtStep(999)).toEqual([])
  })

  it('notesAtStep(step) khớp với lọc thủ công', () => {
    for (let step = 0; step < PHRASE_STEPS; step += 1) {
      const manual = phraseNotes().filter((n) => n.step === step)
      expect(notesAtStep(step).map((n) => n.midi)).toEqual(manual.map((n) => n.midi))
    }
  })

  it('midiToHz neo đúng A4 = 440Hz và các quãng tám', () => {
    expect(midiToHz(69)).toBe(440)
    expect(midiToHz(57)).toBeCloseTo(220, 6)
    expect(midiToHz(81)).toBeCloseTo(880, 6)
    expect(midiToHz(60)).toBeCloseTo(261.6256, 3)
  })
})
