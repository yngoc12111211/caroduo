/**
 * Hiệu ứng âm thanh (đặt quân / chat / thắng / thua) — dữ liệu + engine với
 * AudioContext giả, không cần jsdom.
 *
 * Lỗi cần chặn:
 *   • Nốt dài hơn thời gian chờ tải lại màn kết quả ⇒ tiếng thắng bị cắt cụt.
 *   • Thiếu Web Audio (WebView cũ, audio bị chặn) ⇒ ném lỗi làm sập ván.
 *   • `resume()` bị từ chối (ngoài gesture) ⇒ unhandled rejection.
 *   • Spam message ⇒ hàng trăm node sống cùng lúc, hết RAM trên mobile.
 *   • `dispose()` không đóng context ⇒ rò AudioContext.
 */

import { describe, it, expect } from 'vitest'

import {
  MAX_CONCURRENT_VOICES,
  SFX_NOTES,
  createSfxEngine,
  sfxDurationSeconds,
  type SfxKind,
} from '../../src/client/music/sfx'
import { RESULT_SFX_DELAY_MS } from '../../src/client/music/sfx-player'

const KINDS: readonly SfxKind[] = ['place', 'chat', 'win', 'lose']

class FakeParam {
  value = 0
  readonly events: Array<{ kind: 'set' | 'linear' | 'exp'; value: number; time: number }> = []

  setValueAtTime(value: number, time: number): void {
    this.value = value
    this.events.push({ kind: 'set', value, time })
  }

  linearRampToValueAtTime(value: number, time: number): void {
    this.value = value
    this.events.push({ kind: 'linear', value, time })
  }

  exponentialRampToValueAtTime(value: number, time: number): void {
    this.value = value
    this.events.push({ kind: 'exp', value, time })
  }
}

class FakeNode {
  readonly targets: FakeNode[] = []
  disconnected = false

  connect(target: FakeNode): void {
    this.targets.push(target)
  }

  disconnect(): void {
    this.disconnected = true
  }
}

class FakeOscillator extends FakeNode {
  type = 'sine'
  readonly frequency = new FakeParam()
  onended: (() => void) | null = null
  readonly startedAt: number[] = []
  readonly stoppedAt: number[] = []

  start(at: number): void {
    this.startedAt.push(at)
  }

  stop(at: number): void {
    this.stoppedAt.push(at)
  }
}

class FakeGain extends FakeNode {
  readonly gain = new FakeParam()
}

class FakeContext {
  currentTime = 1
  readonly destination = new FakeNode()
  readonly oscillators: FakeOscillator[] = []
  readonly gains: FakeGain[] = []
  resumeCount = 0
  closeCount = 0
  resumeRejects = false
  oscillatorThrows = false

  resume(): Promise<void> {
    this.resumeCount += 1
    return this.resumeRejects ? Promise.reject(new Error('NotAllowedError')) : Promise.resolve()
  }

  close(): Promise<void> {
    this.closeCount += 1
    return Promise.resolve()
  }

  createOscillator(): FakeOscillator {
    if (this.oscillatorThrows) throw new Error('InvalidStateError')
    const oscillator = new FakeOscillator()
    this.oscillators.push(oscillator)
    return oscillator
  }

  createGain(): FakeGain {
    const gain = new FakeGain()
    this.gains.push(gain)
    return gain
  }
}

function asAudioContext(ctx: FakeContext): AudioContext {
  return ctx as unknown as AudioContext
}

function engineWith(ctx: FakeContext) {
  let created = 0
  const engine = createSfxEngine({
    createContext: () => {
      created += 1
      return asAudioContext(ctx)
    },
  })
  return { engine, createdCount: () => created }
}

describe('SFX — dữ liệu nốt', () => {
  it('mỗi hiệu ứng có nốt, tần số cao độ trong khoảng nghe được, gain vừa phải', () => {
    for (const kind of KINDS) {
      const notes = SFX_NOTES[kind]
      expect(notes.length).toBeGreaterThan(0)
      for (const note of notes) {
        expect(note.hz).toBeGreaterThanOrEqual(40)
        expect(note.hz).toBeLessThanOrEqual(4000)
        if (note.toHz !== undefined) {
          expect(note.toHz).toBeGreaterThanOrEqual(40)
          expect(note.toHz).toBeLessThan(note.hz)
        }
        expect(note.gain).toBeGreaterThan(0)
        expect(note.gain).toBeLessThanOrEqual(0.3)
        expect(note.seconds).toBeGreaterThan(0.02)
        expect(note.at).toBeGreaterThanOrEqual(0)
      }
    }
  })

  it('thắng đi lên, thua đi xuống — nghe là biết kết quả', () => {
    expect(SFX_NOTES.win.at(-1)!.hz).toBeGreaterThan(SFX_NOTES.win[0]!.hz)
    expect(SFX_NOTES.lose.at(-1)!.hz).toBeLessThan(SFX_NOTES.lose[0]!.hz)
  })

  it('mọi hiệu ứng kết thúc TRƯỚC khi màn kết quả tải lại', () => {
    for (const kind of KINDS) {
      expect(sfxDurationSeconds(kind) * 1000).toBeLessThan(RESULT_SFX_DELAY_MS)
    }
    // Chừa biên ≥ 50ms cho trễ lập lịch trên điện thoại yếu.
    expect(RESULT_SFX_DELAY_MS - sfxDurationSeconds('win') * 1000).toBeGreaterThanOrEqual(50)
  })

  it('đặt quân là một tiếng ngắn trượt trầm (không chói, không lẫn nhạc)', () => {
    expect(SFX_NOTES.place).toHaveLength(1)
    const [place] = SFX_NOTES.place
    expect(place!.toHz).toBeDefined()
    expect(place!.seconds).toBeLessThan(0.15)
    expect(place!.wave).toBe('triangle')
  })
})

describe('SFX — engine Web Audio', () => {
  it('play("place") tạo đúng 1 oscillator, nối tới master → destination, có start/stop', () => {
    const ctx = new FakeContext()
    const { engine } = engineWith(ctx)
    engine.play('place')
    expect(ctx.oscillators).toHaveLength(1)
    const [osc] = ctx.oscillators
    expect(osc!.type).toBe('triangle')
    expect(osc!.startedAt).toHaveLength(1)
    expect(osc!.stoppedAt[0]!).toBeGreaterThan(osc!.startedAt[0]!)
    // Quãng trượt 660 → 330Hz.
    const freqs = osc!.frequency.events
    expect(freqs[0]).toMatchObject({ kind: 'set', value: 660 })
    expect(freqs.some((e) => e.kind === 'exp' && e.value === 330)).toBe(true)
    // gain (1 master + 1 envelope): envelope → master → destination.
    expect(ctx.gains).toHaveLength(2)
    const [master, envelope] = ctx.gains
    expect(envelope!.targets).toContain(master)
    expect(master!.targets).toContain(ctx.destination)
    expect(ctx.resumeCount).toBe(1)
  })

  it('play("chat") phát 2 nốt lần lượt, nốt sau cao hơn nốt trước', () => {
    const ctx = new FakeContext()
    const { engine } = engineWith(ctx)
    engine.play('chat')
    expect(ctx.oscillators).toHaveLength(2)
    const [a, b] = ctx.oscillators
    expect(b!.startedAt[0]!).toBeGreaterThan(a!.startedAt[0]!)
    expect(b!.frequency.events[0]!.value).toBeGreaterThan(a!.frequency.events[0]!.value)
  })

  it('thiếu Web Audio (createContext trả null) ⇒ im lặng, không ném', () => {
    const engine = createSfxEngine({ createContext: () => null })
    expect(() => engine.play('win')).not.toThrow()
    expect(() => engine.dispose()).not.toThrow()
  })

  it('createOscillator ném lỗi (audio bị chặn) ⇒ không ném ra ngoài', () => {
    const ctx = new FakeContext()
    ctx.oscillatorThrows = true
    const { engine } = engineWith(ctx)
    expect(() => engine.play('win')).not.toThrow()
    expect(ctx.oscillators).toHaveLength(0)
  })

  it('resume() bị từ chối ⇒ không thành unhandled rejection', async () => {
    const ctx = new FakeContext()
    ctx.resumeRejects = true
    const { engine } = engineWith(ctx)
    expect(() => engine.play('chat')).not.toThrow()
    // Cho microtask chạy — nếu rejection không được bắt, vitest sẽ báo lỗi.
    await Promise.resolve()
    await Promise.resolve()
  })

  it('chỉ tạo MỘT AudioContext dù play nhiều lần', () => {
    const ctx = new FakeContext()
    const { engine, createdCount } = engineWith(ctx)
    engine.play('place')
    engine.play('chat')
    engine.play('win')
    expect(createdCount()).toBe(1)
  })

  it('onended nhả node (disconnect cả oscillator lẫn envelope)', () => {
    const ctx = new FakeContext()
    const { engine } = engineWith(ctx)
    engine.play('place')
    const [osc] = ctx.oscillators
    expect(osc!.onended).not.toBeNull()
    osc!.onended!()
    expect(osc!.disconnected).toBe(true)
    expect(ctx.gains[1]!.disconnected).toBe(true)
  })

  it('chặn spam: số nốt đang kêu không vượt MAX_CONCURRENT_VOICES', () => {
    const ctx = new FakeContext()
    const { engine } = engineWith(ctx)
    // Không gọi onended ⇒ mọi nốt vẫn "đang kêu".
    for (let i = 0; i < 20; i += 1) engine.play('win')
    expect(ctx.oscillators.length).toBe(MAX_CONCURRENT_VOICES)
  })

  it('sau onended, ngân sách nốt được trả lại', () => {
    const ctx = new FakeContext()
    const { engine } = engineWith(ctx)
    for (let i = 0; i < 20; i += 1) engine.play('win')
    expect(ctx.oscillators.length).toBe(MAX_CONCURRENT_VOICES)
    for (const osc of ctx.oscillators) osc.onended?.()
    engine.play('place')
    expect(ctx.oscillators.length).toBe(MAX_CONCURRENT_VOICES + 1)
  })

  it('dispose() đóng context; play sau đó tạo context mới', () => {
    const first = new FakeContext()
    const second = new FakeContext()
    let calls = 0
    const engine = createSfxEngine({
      createContext: () => asAudioContext(++calls === 1 ? first : second),
    })
    engine.play('place')
    engine.dispose()
    expect(first.closeCount).toBe(1)
    engine.play('place')
    expect(calls).toBe(2)
    expect(second.oscillators).toHaveLength(1)
    engine.dispose()
    expect(second.closeCount).toBe(1)
  })
})
