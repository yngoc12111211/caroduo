/**
 * Bản Ballad (piano nhẹ nhàng) — kiểm DỮ LIỆU + hiệu ứng, không kiểm âm thanh.
 *
 * Lỗi cần chặn:
 *   • Giai điệu nhảy quãng lớn / quá dày ⇒ hết "nhẹ nhàng", thành ồn.
 *   • Bản Ballad thiếu reverb/lọc ⇒ quay lại đúng tiếng "beep nhựa" đã bị chê.
 *   • Timbre lead lại là triangle khô ⇒ không khác gì bản cũ.
 *   • Chọn Ballad mà engine vẫn phát bản khác (không nối vào `TRACKS`).
 *   • Mặc định vẫn là bản cũ ⇒ người mới nghe ngay bản dở.
 */

import { describe, it, expect } from 'vitest'

import {
  BALLAD_BARS,
  BALLAD_BAR_STEPS,
  BALLAD_DRUMS,
  BALLAD_EFFECTS,
  BALLAD_NOTES,
  BALLAD_PHRASE_STEPS,
  BALLAD_STEP_SECONDS,
  BALLAD_SWING_SECONDS,
  BALLAD_TIMBRE,
} from '../../src/client/music/ballad'
import {
  DEFAULT_MUSIC_STYLE,
  MUSIC_STYLES,
  TRACKS,
  nextStyle,
  styleLabel,
  trackFor,
} from '../../src/client/music/track'

describe('ballad — dữ liệu bản nhạc', () => {
  it('16 ô × 8 bước, vòng ≥ 50 giây, không swing, không trống gõ', () => {
    expect(BALLAD_BARS).toBe(16)
    expect(BALLAD_BAR_STEPS).toBe(8)
    expect(BALLAD_PHRASE_STEPS).toBe(BALLAD_BARS * BALLAD_BAR_STEPS)
    expect(BALLAD_PHRASE_STEPS * BALLAD_STEP_SECONDS).toBeGreaterThanOrEqual(50)
    expect(BALLAD_STEP_SECONDS).toBeGreaterThan(0.3)
    expect(BALLAD_STEP_SECONDS).toBeLessThan(0.6)
    expect(BALLAD_SWING_SECONDS).toBe(0)
    expect(BALLAD_DRUMS).toHaveLength(0)
  })

  it('có tiếng ngay bước 0 — bấm bật là nghe thấy', () => {
    expect(BALLAD_NOTES.some((n) => n.step === 0)).toBe(true)
  })

  it('mọi nốt nằm trong vòng, thời lượng/biên độ/cao độ hợp lệ', () => {
    for (const note of BALLAD_NOTES) {
      expect(Number.isInteger(note.step)).toBe(true)
      expect(note.step).toBeGreaterThanOrEqual(0)
      expect(note.step).toBeLessThan(BALLAD_PHRASE_STEPS)
      expect(Number.isInteger(note.steps)).toBe(true)
      expect(note.steps).toBeGreaterThanOrEqual(1)
      expect(note.gain).toBeGreaterThan(0)
      expect(note.gain).toBeLessThanOrEqual(0.6)
      expect(note.midi).toBeGreaterThanOrEqual(24)
      expect(note.midi).toBeLessThanOrEqual(96)
      expect(['lead', 'bass', 'pad', 'bell']).toContain(note.voice)
    }
  })

  it('mỗi bè giữ đúng quãng (bass < 50, pad 50–69, lead 67–79, bell 80–88)', () => {
    for (const note of BALLAD_NOTES) {
      switch (note.voice) {
        case 'bass':
          expect(note.midi).toBeLessThan(50)
          break
        case 'pad':
          expect(note.midi).toBeGreaterThanOrEqual(50)
          expect(note.midi).toBeLessThanOrEqual(69)
          break
        case 'lead':
          expect(note.midi).toBeGreaterThanOrEqual(67)
          expect(note.midi).toBeLessThanOrEqual(79)
          break
        case 'bell':
          expect(note.midi).toBeGreaterThanOrEqual(80)
          expect(note.midi).toBeLessThanOrEqual(88)
          break
      }
    }
  })

  it('mỗi ô có ĐÚNG 4 nốt pad ngân cả ô và 1 nốt bass gốc ở đầu ô', () => {
    const pad = BALLAD_NOTES.filter((n) => n.voice === 'pad')
    const bass = BALLAD_NOTES.filter((n) => n.voice === 'bass')
    expect(pad).toHaveLength(BALLAD_BARS * 4)
    expect(bass).toHaveLength(BALLAD_BARS)
    for (let bar = 0; bar < BALLAD_BARS; bar += 1) {
      const start = bar * BALLAD_BAR_STEPS
      const inBarPad = pad.filter((n) => n.step === start)
      expect(inBarPad).toHaveLength(4)
      for (const note of inBarPad) expect(note.steps).toBe(BALLAD_BAR_STEPS)
      const inBarBass = bass.filter((n) => n.step === start)
      expect(inBarBass).toHaveLength(1)
      expect(inBarBass[0]?.steps).toBe(BALLAD_BAR_STEPS)
    }
  })

  it('mỗi ô đều có giai điệu piano (không ô nào câm)', () => {
    const lead = BALLAD_NOTES.filter((n) => n.voice === 'lead')
    for (let bar = 0; bar < BALLAD_BARS; bar += 1) {
      const base = bar * BALLAD_BAR_STEPS
      expect(lead.some((n) => n.step >= base && n.step < base + BALLAD_BAR_STEPS)).toBe(true)
    }
  })

  it('giai điệu NHẸ NHÀNG: bước nhảy liền kề ≤ quãng bốn (5 nửa cung), đỉnh G5 ở câu B', () => {
    const lead = BALLAD_NOTES.filter((n) => n.voice === 'lead').sort((a, b) => a.step - b.step)
    expect(lead.length).toBeGreaterThan(20)
    let maxLeap = 0
    let maxMidi = 0
    for (let i = 1; i < lead.length; i += 1) {
      const leap = Math.abs((lead[i]?.midi ?? 0) - (lead[i - 1]?.midi ?? 0))
      maxLeap = Math.max(maxLeap, leap)
    }
    for (const note of lead) maxMidi = Math.max(maxMidi, note.midi)
    expect(maxLeap).toBeLessThanOrEqual(5)
    expect(maxMidi).toBe(79)
    const half = BALLAD_PHRASE_STEPS / 2
    // Câu A không vượt quá E5; đỉnh G5 chỉ xuất hiện ở câu B.
    expect(Math.max(...lead.filter((n) => n.step < half).map((n) => n.midi))).toBeLessThanOrEqual(76)
    expect(lead.some((n) => n.step >= half && n.midi === 79)).toBe(true)
  })

  it('câu A và câu B khác nhau (không chép nguyên để đội thời lượng)', () => {
    const half = BALLAD_PHRASE_STEPS / 2
    const leadOf = (from: number, to: number): string[] =>
      BALLAD_NOTES.filter((n) => n.voice === 'lead' && n.step >= from && n.step < to)
        .sort((a, b) => a.step - b.step)
        .map((n) => `${n.step - from}:${n.midi}:${n.steps}`)
    expect(leadOf(0, half).length).toBeGreaterThan(0)
    expect(leadOf(half, BALLAD_PHRASE_STEPS).length).toBeGreaterThan(0)
    expect(leadOf(0, half)).not.toEqual(leadOf(half, BALLAD_PHRASE_STEPS))
  })

  it('không chồng tiếng quá dày (tổng biên độ mọi nốt đang kêu < 1.2)', () => {
    const total = new Array<number>(BALLAD_PHRASE_STEPS).fill(0)
    for (const note of BALLAD_NOTES) {
      for (let i = 0; i < note.steps; i += 1) {
        const at = (note.step + i) % BALLAD_PHRASE_STEPS
        total[at] = (total[at] ?? 0) + note.gain
      }
    }
    for (const sum of total) expect(sum).toBeLessThan(1.2)
  })

  it('có reverb + lọc thông thấp để KHÔNG còn tiếng khô "beep nhựa"', () => {
    expect(BALLAD_EFFECTS.toneHz).toBeDefined()
    expect(BALLAD_EFFECTS.toneHz ?? 0).toBeGreaterThan(2500)
    expect(BALLAD_EFFECTS.toneHz ?? 99999).toBeLessThanOrEqual(6000)
    const reverb = BALLAD_EFFECTS.reverb
    expect(reverb).toBeDefined()
    if (reverb === undefined) return
    expect(reverb.seconds).toBeGreaterThanOrEqual(1.5)
    expect(reverb.decay).toBeGreaterThan(0)
    expect(reverb.wet).toBeGreaterThan(0.15)
    expect(reverb.wet).toBeLessThan(0.7)
    expect(reverb.highpassHz).toBeGreaterThanOrEqual(100)
    expect(reverb.highpassHz).toBeLessThanOrEqual(400)
  })

  it('timbre riêng: lead piano/EP có sóng hài tắt dần, attack ngắn; pad lên chậm', () => {
    const lead = BALLAD_TIMBRE.lead
    const pad = BALLAD_TIMBRE.pad
    expect(lead.partials).toBeDefined()
    expect(lead.partials?.length ?? 0).toBeGreaterThanOrEqual(3)
    expect(lead.partials?.[0]).toBe(1)
    // Hài bậc cao nhỏ dần ⇒ mềm, không gắt như triangle khô.
    const partials = lead.partials ?? []
    for (let i = 1; i < partials.length; i += 1) {
      expect(partials[i] ?? 0).toBeLessThan(partials[i - 1] ?? 0)
    }
    expect(lead.shape).toBe('pluck')
    expect(pad.partials).toBeDefined()
    expect(pad.attack).toBeGreaterThan(lead.attack * 10)
    expect(BALLAD_TIMBRE.bass.partials).toBeDefined()
    expect(BALLAD_TIMBRE.bell.partials).toBeDefined()
    // Đây là timbre RIÊNG, không phải VOICE_TIMBRE mặc định của ba bản cũ.
    expect(trackFor('ballad').timbre).toBe(BALLAD_TIMBRE)
  })
})

describe('TRACKS — Ballad đã nối dây và là mặc định', () => {
  it('Ballad được nối thật vào TRACKS (nốt + timbre + hiệu ứng + tempo)', () => {
    const ballad = trackFor('ballad')
    expect(ballad.notes).toBe(BALLAD_NOTES)
    expect(ballad.drums).toBe(BALLAD_DRUMS)
    expect(ballad.timbre).toBe(BALLAD_TIMBRE)
    expect(ballad.effects).toBe(BALLAD_EFFECTS)
    expect(ballad.stepSeconds).toBe(BALLAD_STEP_SECONDS)
    expect(ballad.phraseSteps).toBe(BALLAD_PHRASE_STEPS)
    expect(ballad.swingSeconds).toBe(BALLAD_SWING_SECONDS)
    expect(ballad.notesAtStep(0).length).toBeGreaterThan(0)
    expect(ballad.drumsAtStep(0)).toEqual([])
  })

  it('notesAtStep/drumsAtStep khớp lọc thủ công và trả [] ngoài vòng', () => {
    const ballad = trackFor('ballad')
    for (let step = 0; step < BALLAD_PHRASE_STEPS; step += 1) {
      expect(ballad.notesAtStep(step).map((n) => `${n.midi}:${n.voice}`)).toEqual(
        BALLAD_NOTES.filter((n) => n.step === step).map((n) => `${n.midi}:${n.voice}`),
      )
      expect(ballad.drumsAtStep(step)).toEqual([])
    }
    expect(ballad.notesAtStep(BALLAD_PHRASE_STEPS)).toEqual([])
    expect(ballad.notesAtStep(-1)).toEqual([])
    expect(ballad.notesAtStep(999)).toEqual([])
  })

  it('mặc định là Ballad; nhãn + vòng bốn kiểu đúng thứ tự', () => {
    expect(DEFAULT_MUSIC_STYLE).toBe('ballad')
    expect(MUSIC_STYLES[0]).toBe('ballad')
    expect(styleLabel('ballad')).toBe('Ballad')
    expect(nextStyle('ballad')).toBe('chill')
    expect(nextStyle('valse')).toBe('ballad')
    expect(Object.keys(TRACKS).sort()).toEqual([...MUSIC_STYLES].sort())
  })
})
