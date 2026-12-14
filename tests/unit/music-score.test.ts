/**
 * "Bản nhạc" nhạc nền — kiểm dữ liệu, không kiểm âm thanh.
 *
 * Lỗi cần chặn: nốt ngoài quãng nghe được, nốt âm, loop quá ngắn (nghe lặp
 * chói tai), bước đầu im lặng (bấm bật mà 2 giây không có gì), quá nhiều
 * nốt chồng nhau ⇒ clipping dù master gain nhỏ, hai bè lẫn quãng nhau, hoặc
 * câu B bị chép y câu A (vòng lặp vẫn ngắn như cũ).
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
  it('vòng dài hơn 10 giây và đủ dài để không lộ vòng lặp (≥ 24s)', () => {
    expect(PHRASE_STEPS * STEP_SECONDS).toBeGreaterThan(10)
    expect(PHRASE_STEPS * STEP_SECONDS).toBeGreaterThanOrEqual(24)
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
      expect(['lead', 'bass', 'pad', 'bell']).toContain(note.voice)
    }
  })

  it('đủ 4 bè: bass, pad, lead, bell', () => {
    for (const voice of ['bass', 'pad', 'lead', 'bell'] as const) {
      expect(phraseNotes().some((n) => n.voice === voice)).toBe(true)
    }
  })

  it('mỗi bè giữ đúng quãng của mình — không lẫn vai, không chồng quãng', () => {
    for (const note of phraseNotes()) {
      switch (note.voice) {
        case 'bass':
          expect(note.midi).toBeLessThan(50)
          break
        case 'pad':
          expect(note.midi).toBeGreaterThanOrEqual(50)
          expect(note.midi).toBeLessThanOrEqual(69)
          break
        case 'lead':
          expect(note.midi).toBeGreaterThanOrEqual(71)
          expect(note.midi).toBeLessThanOrEqual(78)
          break
        case 'bell':
          expect(note.midi).toBeGreaterThanOrEqual(81)
          expect(note.midi).toBeLessThanOrEqual(88)
          break
      }
    }
  })

  it('mỗi ô 8 bước có đúng 3 nốt pad (một hợp âm) — nền hoà âm luôn đủ', () => {
    const pad = phraseNotes().filter((n) => n.voice === 'pad')
    for (let bar = 0; bar < PHRASE_STEPS / 8; bar += 1) {
      const inBar = pad.filter((n) => n.step === bar * 8)
      expect(inBar).toHaveLength(3)
      for (const note of inBar) expect(note.steps).toBe(8)
    }
    expect(pad).toHaveLength((PHRASE_STEPS / 8) * 3)
  })

  it('câu A và câu B khác nhau (không chép nguyên để đội thời lượng)', () => {
    const half = PHRASE_STEPS / 2
    const leadOf = (from: number, to: number): string[] =>
      phraseNotes()
        .filter((n) => n.voice === 'lead' && n.step >= from && n.step < to)
        .sort((a, b) => a.step - b.step)
        .map((n) => `${n.step - from}:${n.midi}:${n.steps}`)
    expect(leadOf(0, half).length).toBeGreaterThan(0)
    expect(leadOf(half, PHRASE_STEPS).length).toBeGreaterThan(0)
    expect(leadOf(0, half)).not.toEqual(leadOf(half, PHRASE_STEPS))
  })

  it('không chồng tiếng quá dày (tổng biên độ mọi nốt đang kêu < 1.2, master chỉ 0.16)', () => {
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
