/**
 * Bản lo-fi + danh mục bản nhạc — kiểm DỮ LIỆU, không kiểm âm thanh.
 *
 * Lỗi cần chặn:
 *   • Vòng quá ngắn ⇒ người chơi nghe ra chỗ lặp sau 10 giây.
 *   • Trống "rơi" ngoài ô, thiếu kick/snare ⇒ gọi là lo-fi mà không có nhịp.
 *   • Bè lẫn quãng nhau ⇒ pad đè giai điệu, không phân biệt được vai.
 *   • Chọn Lo-fi mà engine vẫn phát Chill (dữ liệu không được nối vào `TRACKS`).
 */

import { describe, it, expect } from 'vitest'

import {
  LOFI_BARS,
  LOFI_DRUMS,
  LOFI_NOTES,
  LOFI_PHRASE_STEPS,
  LOFI_STEP_SECONDS,
  LOFI_SWING_SECONDS,
} from '../../src/client/music/lofi'
import { phraseNotes } from '../../src/client/music/score'
import {
  DEFAULT_MUSIC_STYLE,
  MUSIC_STYLES,
  TRACKS,
  isMusicStyle,
  nextStyle,
  styleLabel,
  trackFor,
} from '../../src/client/music/track'

describe('lo-fi — dữ liệu bản nhạc', () => {
  it('vòng đủ dài (≥ 24 giây) để không lộ chỗ lặp', () => {
    expect(LOFI_PHRASE_STEPS).toBe(LOFI_BARS * 8)
    expect(LOFI_PHRASE_STEPS * LOFI_STEP_SECONDS).toBeGreaterThanOrEqual(24)
    // Chậm hơn bản Chill: bước dài hơn ⇒ cảm giác "lười" của lo-fi.
    expect(LOFI_STEP_SECONDS).toBeGreaterThan(0.3)
  })

  it('có tiếng ngay bước 0 — bấm bật là nghe thấy', () => {
    expect(LOFI_NOTES.some((n) => n.step === 0)).toBe(true)
  })

  it('mọi nốt nằm trong vòng, thời lượng/biên độ/cao độ hợp lệ', () => {
    for (const note of LOFI_NOTES) {
      expect(Number.isInteger(note.step)).toBe(true)
      expect(note.step).toBeGreaterThanOrEqual(0)
      expect(note.step).toBeLessThan(LOFI_PHRASE_STEPS)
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
    for (const note of LOFI_NOTES) {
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

  it('mỗi ô có ĐÚNG 4 nốt pad ngân cả ô (hợp âm 7 màu jazz)', () => {
    const pad = LOFI_NOTES.filter((n) => n.voice === 'pad')
    for (let bar = 0; bar < LOFI_BARS; bar += 1) {
      const inBar = pad.filter((n) => n.step === bar * 8)
      expect(inBar).toHaveLength(4)
      for (const note of inBar) expect(note.steps).toBe(8)
    }
    expect(pad).toHaveLength(LOFI_BARS * 4)
  })

  it('mỗi ô có bass gốc ở đầu ô (quãng trầm, không lẫn với pad)', () => {
    const bass = LOFI_NOTES.filter((n) => n.voice === 'bass')
    for (let bar = 0; bar < LOFI_BARS; bar += 1) {
      expect(bass.some((n) => n.step === bar * 8)).toBe(true)
    }
  })

  it('câu A và câu B khác nhau (không chép nguyên để đội thời lượng)', () => {
    const half = LOFI_PHRASE_STEPS / 2
    const leadOf = (from: number, to: number): string[] =>
      LOFI_NOTES.filter((n) => n.voice === 'lead' && n.step >= from && n.step < to)
        .sort((a, b) => a.step - b.step)
        .map((n) => `${n.step - from}:${n.midi}:${n.steps}`)
    expect(leadOf(0, half).length).toBeGreaterThan(0)
    expect(leadOf(half, LOFI_PHRASE_STEPS).length).toBeGreaterThan(0)
    expect(leadOf(0, half)).not.toEqual(leadOf(half, LOFI_PHRASE_STEPS))
  })

  it('không chồng tiếng quá dày (tổng biên độ mọi nốt đang kêu < 1.2)', () => {
    const total = new Array<number>(LOFI_PHRASE_STEPS).fill(0)
    for (const note of LOFI_NOTES) {
      for (let i = 0; i < note.steps; i += 1) {
        const at = (note.step + i) % LOFI_PHRASE_STEPS
        total[at] = (total[at] ?? 0) + note.gain
      }
    }
    for (const sum of total) expect(sum).toBeLessThan(1.2)
  })

  it('có trống thật: kick + snare mỗi ô, hat ở bước lẻ', () => {
    expect(LOFI_DRUMS.length).toBeGreaterThan(0)
    for (let bar = 0; bar < LOFI_BARS; bar += 1) {
      const base = bar * 8
      const inBar = LOFI_DRUMS.filter((h) => h.step >= base && h.step < base + 8)
      expect(inBar.some((h) => h.voice === 'kick' && h.step === base)).toBe(true)
      expect(inBar.some((h) => h.voice === 'snare' && h.step === base + 2)).toBe(true)
      expect(inBar.some((h) => h.voice === 'snare' && h.step === base + 6)).toBe(true)
      for (const offset of [1, 3, 5, 7]) {
        expect(inBar.some((h) => h.voice === 'hat' && h.step === base + offset)).toBe(true)
      }
    }
  })

  it('hit trống nằm trong vòng, biên độ hợp lệ, và không dày hơn nốt có cao độ', () => {
    for (const hit of LOFI_DRUMS) {
      expect(Number.isInteger(hit.step)).toBe(true)
      expect(hit.step).toBeGreaterThanOrEqual(0)
      expect(hit.step).toBeLessThan(LOFI_PHRASE_STEPS)
      expect(hit.gain).toBeGreaterThan(0)
      expect(hit.gain).toBeLessThanOrEqual(0.6)
      expect(['kick', 'snare', 'hat']).toContain(hit.voice)
    }
    // Kick to nhất, hat nhỏ nhất — nếu đảo thì beat sẽ chói.
    const max = (voice: string): number =>
      Math.max(...LOFI_DRUMS.filter((h) => h.voice === voice).map((h) => h.gain))
    expect(max('kick')).toBeGreaterThan(max('snare'))
    expect(max('snare')).toBeGreaterThan(max('hat'))
  })

  it('swing nằm giữa 0 và một bước (đẩy nhẹ, không làm rơi nhịp)', () => {
    expect(LOFI_SWING_SECONDS).toBeGreaterThan(0)
    expect(LOFI_SWING_SECONDS).toBeLessThan(LOFI_STEP_SECONDS)
  })
})

describe('TRACKS — danh mục bản nhạc', () => {
  it('có đúng các kiểu đã khai báo, mặc định là Ballad', () => {
    expect(Object.keys(TRACKS).sort()).toEqual([...MUSIC_STYLES].sort())
    expect(DEFAULT_MUSIC_STYLE).toBe('ballad')
    expect(trackFor(DEFAULT_MUSIC_STYLE).style).toBe('ballad')
  })

  it('Lo-fi được nối thật vào TRACKS (đúng nốt + trống + tempo)', () => {
    const lofi = trackFor('lofi')
    expect(lofi.notes).toBe(LOFI_NOTES)
    expect(lofi.drums).toBe(LOFI_DRUMS)
    expect(lofi.stepSeconds).toBe(LOFI_STEP_SECONDS)
    expect(lofi.phraseSteps).toBe(LOFI_PHRASE_STEPS)
    expect(lofi.swingSeconds).toBe(LOFI_SWING_SECONDS)
    expect(lofi.drumsAtStep(0).some((h) => h.voice === 'kick')).toBe(true)
    expect(lofi.notesAtStep(0).length).toBeGreaterThan(0)
  })

  it('Chill KHÔNG có trống (bản cũ không đổi tiếng)', () => {
    const chill = trackFor('chill')
    expect(chill.drums).toHaveLength(0)
    expect(chill.drumsAtStep(0)).toEqual([])
    expect(chill.notes).toBe(phraseNotes())
    expect(chill.swingSeconds).toBe(0)
  })

  it('notesAtStep/drumsAtStep khớp lọc thủ công và trả [] ngoài vòng', () => {
    const lofi = trackFor('lofi')
    for (let step = 0; step < LOFI_PHRASE_STEPS; step += 1) {
      expect(lofi.notesAtStep(step).map((n) => `${n.midi}:${n.voice}`)).toEqual(
        LOFI_NOTES.filter((n) => n.step === step).map((n) => `${n.midi}:${n.voice}`),
      )
      expect(lofi.drumsAtStep(step).map((h) => h.voice)).toEqual(
        LOFI_DRUMS.filter((h) => h.step === step).map((h) => h.voice),
      )
    }
    expect(lofi.notesAtStep(LOFI_PHRASE_STEPS)).toEqual([])
    expect(lofi.drumsAtStep(-1)).toEqual([])
    expect(lofi.notesAtStep(999)).toEqual([])
  })

  it('nhãn + vòng chọn kiểu + đọc giá trị rác', () => {
    expect(styleLabel('ballad')).toBe('Ballad')
    expect(styleLabel('chill')).toBe('Chill')
    expect(styleLabel('lofi')).toBe('Lo-fi')
    expect(styleLabel('valse')).toBe('Valse')
    expect(nextStyle('ballad')).toBe('chill')
    expect(nextStyle('chill')).toBe('lofi')
    expect(nextStyle('lofi')).toBe('valse')
    expect(nextStyle('valse')).toBe('ballad')
    expect(isMusicStyle('ballad')).toBe(true)
    expect(isMusicStyle('lofi')).toBe(true)
    expect(isMusicStyle('chill')).toBe(true)
    expect(isMusicStyle('valse')).toBe(true)
    expect(isMusicStyle('jazz')).toBe(false)
    expect(isMusicStyle(null)).toBe(false)
    expect(isMusicStyle(undefined)).toBe(false)
  })
})
