/**
 * Bản Valse (nhịp 3/4) — kiểm DỮ LIỆU, không kiểm âm thanh.
 *
 * Lỗi cần chặn:
 *   • Ô 3/4 bị viết thành 8 bước (4/4) ⇒ mất cảm giác van-xe, thành beat thường.
 *   • Không có "um" ở phách 1 hoặc thiếu "pa" ở phách 2–3 ⇒ chỉ là hợp âm trôi.
 *   • Swing lọt sang valse ⇒ nhịp khiêu vũ bị lười, lệch phách.
 *   • Câu A' chép nguyên câu A ⇒ vòng lặp lộ sớm.
 *   • Chọn Valse mà engine vẫn phát bản khác (dữ liệu không nối vào `TRACKS`).
 */

import { describe, it, expect } from 'vitest'

import {
  VALSE_BARS,
  VALSE_BAR_STEPS,
  VALSE_BEATS_PER_BAR,
  VALSE_DRUMS,
  VALSE_NOTES,
  VALSE_PHRASE_STEPS,
  VALSE_STEP_SECONDS,
  VALSE_STEPS_PER_BEAT,
  VALSE_SWING_SECONDS,
} from '../../src/client/music/valse'
import { LOFI_BARS, LOFI_PHRASE_STEPS } from '../../src/client/music/lofi'
import { nextStyle, styleLabel, trackFor } from '../../src/client/music/track'

describe('valse — dữ liệu bản nhạc', () => {
  it('nhịp 3/4 thật: ô 6 bước (khác ô 8 bước của 4/4), vòng đủ dài (≥ 24 giây)', () => {
    expect(VALSE_BEATS_PER_BAR).toBe(3)
    expect(VALSE_STEPS_PER_BEAT).toBe(2)
    expect(VALSE_BAR_STEPS).toBe(6)
    // Khác ô 8 bước của bản 4/4 (lo-fi) — nếu bằng nhau là đã viết nhầm nhịp.
    expect(VALSE_BAR_STEPS).not.toBe(LOFI_PHRASE_STEPS / LOFI_BARS)
    expect(VALSE_PHRASE_STEPS).toBe(VALSE_BARS * VALSE_BAR_STEPS)
    expect(VALSE_PHRASE_STEPS).toBe(VALSE_BARS * VALSE_BEATS_PER_BAR * VALSE_STEPS_PER_BEAT)
    expect(VALSE_PHRASE_STEPS * VALSE_STEP_SECONDS).toBeGreaterThanOrEqual(24)
    // Bước ngắn hơn bản Lo-fi (0.4s) nhưng không quá nhanh kiểu nhạc nhảy.
    expect(VALSE_STEP_SECONDS).toBeGreaterThan(0.15)
    expect(VALSE_STEP_SECONDS).toBeLessThan(0.4)
  })

  it('KHÔNG swing: van-xe phải đều (khác lo-fi)', () => {
    expect(VALSE_SWING_SECONDS).toBe(0)
  })

  it('có tiếng ngay bước 0 — bấm bật là nghe thấy', () => {
    expect(VALSE_NOTES.some((n) => n.step === 0)).toBe(true)
  })

  it('mọi nốt nằm trong vòng, thời lượng/biên độ/cao độ hợp lệ', () => {
    for (const note of VALSE_NOTES) {
      expect(Number.isInteger(note.step)).toBe(true)
      expect(note.step).toBeGreaterThanOrEqual(0)
      expect(note.step).toBeLessThan(VALSE_PHRASE_STEPS)
      expect(Number.isInteger(note.steps)).toBe(true)
      expect(note.steps).toBeGreaterThanOrEqual(1)
      expect(note.gain).toBeGreaterThan(0)
      expect(note.gain).toBeLessThanOrEqual(0.6)
      expect(note.midi).toBeGreaterThanOrEqual(24)
      expect(note.midi).toBeLessThanOrEqual(96)
      expect(['lead', 'bass', 'pad', 'bell']).toContain(note.voice)
    }
  })

  it('mỗi bè giữ đúng quãng của mình (bass < 50, pad 50–69, lead 71–78, bell 81–88)', () => {
    for (const note of VALSE_NOTES) {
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

  it('mỗi ô có ĐÚNG 3 nốt pad ngân cả ô (hợp âm ba nốt)', () => {
    const pad = VALSE_NOTES.filter((n) => n.voice === 'pad')
    for (let bar = 0; bar < VALSE_BARS; bar += 1) {
      const inBar = pad.filter((n) => n.step === bar * VALSE_BAR_STEPS)
      expect(inBar).toHaveLength(3)
      for (const note of inBar) expect(note.steps).toBe(VALSE_BAR_STEPS)
    }
    expect(pad).toHaveLength(VALSE_BARS * 3)
  })

  it('mỗi ô có bass "um" ở phách 1 và quãng năm ở phách 3 (không chiếm phách 2)', () => {
    const bass = VALSE_NOTES.filter((n) => n.voice === 'bass')
    for (let bar = 0; bar < VALSE_BARS; bar += 1) {
      const base = bar * VALSE_BAR_STEPS
      const inBar = bass.filter((n) => n.step >= base && n.step < base + VALSE_BAR_STEPS)
      expect(inBar.some((n) => n.step === base)).toBe(true)
      expect(inBar.some((n) => n.step === base + 4)).toBe(true)
      // Phách 2 (bước base+2) để trống cho pad + hat "pa".
      expect(inBar.some((n) => n.step === base + 2)).toBe(false)
    }
  })

  it('mỗi ô đều có giai điệu lead (không ô nào câm)', () => {
    const lead = VALSE_NOTES.filter((n) => n.voice === 'lead')
    for (let bar = 0; bar < VALSE_BARS; bar += 1) {
      const base = bar * VALSE_BAR_STEPS
      expect(lead.some((n) => n.step >= base && n.step < base + VALSE_BAR_STEPS)).toBe(true)
    }
  })

  it('ba câu A / B / A\' khác nhau (không chép nguyên để đội thời lượng)', () => {
    const section = (fromBar: number, toBar: number): string[] =>
      VALSE_NOTES.filter((n) => n.voice === 'lead')
        .filter((n) => n.step >= fromBar * VALSE_BAR_STEPS && n.step < toBar * VALSE_BAR_STEPS)
        .sort((a, b) => a.step - b.step)
        .map((n) => `${n.step - fromBar * VALSE_BAR_STEPS}:${n.midi}:${n.steps}`)
    const a = section(0, 8)
    const b = section(8, 16)
    const aPrime = section(16, 24)
    expect(a.length).toBeGreaterThan(0)
    expect(b.length).toBeGreaterThan(0)
    expect(aPrime.length).toBeGreaterThan(0)
    expect(a).not.toEqual(b)
    expect(a).not.toEqual(aPrime)
    expect(b).not.toEqual(aPrime)
  })

  it('không chồng tiếng quá dày (tổng biên độ mọi nốt đang kêu < 1.2)', () => {
    const total = new Array<number>(VALSE_PHRASE_STEPS).fill(0)
    for (const note of VALSE_NOTES) {
      for (let i = 0; i < note.steps; i += 1) {
        const at = (note.step + i) % VALSE_PHRASE_STEPS
        total[at] = (total[at] ?? 0) + note.gain
      }
    }
    for (const sum of total) expect(sum).toBeLessThan(1.2)
  })

  it('trống "um-pa-pa": kick phách 1, hat phách 2 & 3 mỗi ô; không có hit ngoài vòng', () => {
    expect(VALSE_DRUMS.length).toBeGreaterThan(0)
    for (const hit of VALSE_DRUMS) {
      expect(Number.isInteger(hit.step)).toBe(true)
      expect(hit.step).toBeGreaterThanOrEqual(0)
      expect(hit.step).toBeLessThan(VALSE_PHRASE_STEPS)
      expect(hit.gain).toBeGreaterThan(0)
      expect(hit.gain).toBeLessThanOrEqual(0.6)
      expect(['kick', 'snare', 'hat']).toContain(hit.voice)
    }
    for (let bar = 0; bar < VALSE_BARS; bar += 1) {
      const base = bar * VALSE_BAR_STEPS
      const inBar = VALSE_DRUMS.filter((h) => h.step >= base && h.step < base + VALSE_BAR_STEPS)
      expect(inBar.some((h) => h.voice === 'kick' && h.step === base)).toBe(true)
      expect(inBar.some((h) => h.voice === 'hat' && h.step === base + 2)).toBe(true)
      expect(inBar.some((h) => h.voice === 'hat' && h.step === base + 4)).toBe(true)
    }
  })

  it('snare chỉ ở câu B (ô 8–15), phách 2 — đổi màu giữa bài; biên độ kick > snare > hat', () => {
    const snares = VALSE_DRUMS.filter((h) => h.voice === 'snare')
    expect(snares.length).toBeGreaterThan(0)
    for (const hit of snares) {
      const bar = Math.floor(hit.step / VALSE_BAR_STEPS)
      expect(bar).toBeGreaterThanOrEqual(8)
      expect(bar).toBeLessThanOrEqual(15)
      expect(hit.step % VALSE_BAR_STEPS).toBe(2)
    }
    const max = (voice: string): number =>
      Math.max(...VALSE_DRUMS.filter((h) => h.voice === voice).map((h) => h.gain))
    expect(max('kick')).toBeGreaterThan(max('snare'))
    expect(max('snare')).toBeGreaterThan(max('hat'))
  })
})

describe('TRACKS — Valse đã nối dây', () => {
  it('Valse được nối thật vào TRACKS (đúng nốt + trống + tempo + không swing)', () => {
    const valse = trackFor('valse')
    expect(valse.notes).toBe(VALSE_NOTES)
    expect(valse.drums).toBe(VALSE_DRUMS)
    expect(valse.stepSeconds).toBe(VALSE_STEP_SECONDS)
    expect(valse.phraseSteps).toBe(VALSE_PHRASE_STEPS)
    expect(valse.swingSeconds).toBe(0)
    expect(valse.drumsAtStep(0).some((h) => h.voice === 'kick')).toBe(true)
    expect(valse.notesAtStep(0).length).toBeGreaterThan(0)
  })

  it('notesAtStep/drumsAtStep khớp lọc thủ công và trả [] ngoài vòng', () => {
    const valse = trackFor('valse')
    for (let step = 0; step < VALSE_PHRASE_STEPS; step += 1) {
      expect(valse.notesAtStep(step).map((n) => `${n.midi}:${n.voice}`)).toEqual(
        VALSE_NOTES.filter((n) => n.step === step).map((n) => `${n.midi}:${n.voice}`),
      )
      expect(valse.drumsAtStep(step).map((h) => h.voice)).toEqual(
        VALSE_DRUMS.filter((h) => h.step === step).map((h) => h.voice),
      )
    }
    expect(valse.notesAtStep(VALSE_PHRASE_STEPS)).toEqual([])
    expect(valse.drumsAtStep(-1)).toEqual([])
    expect(valse.notesAtStep(999)).toEqual([])
  })

  it('nhãn "Valse" và vòng chọn kiểu bốn bản quay về Ballad', () => {
    expect(styleLabel('valse')).toBe('Valse')
    expect(nextStyle('valse')).toBe('ballad')
    expect(nextStyle(nextStyle(nextStyle(nextStyle('valse'))))).toBe('valse')
  })
})
