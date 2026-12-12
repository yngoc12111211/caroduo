/**
 * Engine nhạc nền — test bằng AudioContext giả, không cần jsdom.
 *
 * Lỗi cần chặn (đều là lỗi thật của Web Audio):
 *   • `start()` gọi 2 lần ⇒ 2 scheduler chạy song song, nhạc nhanh gấp đôi.
 *   • Nốt không có `stop()` ⇒ oscillator sống mãi, rò rỉ node/CPU.
 *   • `stop()` không suspend ⇒ tab ẩn vẫn đốt pin.
 *   • `dispose()` không đóng context ⇒ vượt giới hạn AudioContext của trình duyệt.
 *   • Môi trường không có Web Audio ⇒ ném lỗi làm sập trang chủ.
 */

import { describe, it, expect } from 'vitest'

import { createMusicEngine } from '../../src/client/music/engine'

class FakeParam {
  value = 0
  readonly scheduled: Array<[string, number]> = []

  setValueAtTime(value: number): void {
    this.scheduled.push(['set', value])
  }

  linearRampToValueAtTime(value: number): void {
    this.scheduled.push(['linear', value])
  }

  exponentialRampToValueAtTime(value: number): void {
    this.scheduled.push(['exp', value])
  }

  cancelScheduledValues(): void {
    this.scheduled.length = 0
  }
}

class FakeNode {
  readonly connected: FakeNode[] = []
  disconnected = false

  connect(target: FakeNode): void {
    this.connected.push(target)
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
  currentTime = 0
  readonly destination = new FakeNode()
  readonly oscillators: FakeOscillator[] = []
  readonly gains: FakeGain[] = []
  resumeCount = 0
  suspendCount = 0
  closeCount = 0
  resumeThrows = false

  createOscillator(): FakeOscillator {
    const oscillator = new FakeOscillator()
    this.oscillators.push(oscillator)
    return oscillator
  }

  createGain(): FakeGain {
    const gain = new FakeGain()
    this.gains.push(gain)
    return gain
  }

  resume(): Promise<void> {
    this.resumeCount += 1
    if (this.resumeThrows) throw new Error('NotAllowedError')
    return Promise.resolve()
  }

  suspend(): Promise<void> {
    this.suspendCount += 1
    return Promise.resolve()
  }

  close(): Promise<void> {
    this.closeCount += 1
    return Promise.resolve()
  }
}

interface Harness {
  ctx: FakeContext
  engine: ReturnType<typeof createMusicEngine>
  runTick(): void
  runSuspend(): void
  cleared: number[]
  createCount(): number
}

function harness(make?: () => FakeContext | null): Harness {
  const ctx = new FakeContext()
  const factory = make ?? (() => ctx)
  let tick: (() => void) | null = null
  let suspend: (() => void) | null = null
  const cleared: number[] = []
  let creates = 0

  const engine = createMusicEngine({
    createContext: () => {
      creates += 1
      const value = factory()
      return value as unknown as AudioContext
    },
    setInterval: (fn) => {
      tick = fn
      return 7
    },
    clearInterval: (id) => {
      cleared.push(id)
    },
    setTimeout: (fn) => {
      suspend = fn
      return 9
    },
    clearTimeout: (id) => {
      cleared.push(id)
    },
  })

  return {
    ctx,
    engine,
    runTick: () => {
      if (tick === null) throw new Error('engine chưa đặt ticker')
      tick()
    },
    runSuspend: () => {
      if (suspend === null) throw new Error('engine chưa đặt suspend timer')
      suspend()
    },
    cleared,
    createCount: () => creates,
  }
}

describe('music engine', () => {
  it('start dựng master gain, nối vào destination và phát nốt ngay', () => {
    const h = harness()
    expect(h.engine.start()).toBe(true)
    expect(h.engine.isPlaying()).toBe(true)
    expect(h.createCount()).toBe(1)
    expect(h.ctx.resumeCount).toBe(1)

    // gains[0] là master; các gain sau là envelope của từng nốt.
    const master = h.ctx.gains[0]
    expect(master).toBeDefined()
    expect(master?.connected[0]).toBe(h.ctx.destination)

    // Lookahead 1.5s ⇒ ít nhất nốt ở bước 0 (bass + lead) đã được đặt.
    expect(h.ctx.oscillators.length).toBeGreaterThanOrEqual(2)
  })

  it('mỗi oscillator đều có start + stop (không rò rỉ node)', () => {
    const h = harness()
    h.engine.start()
    h.ctx.currentTime = 10
    h.runTick()

    expect(h.ctx.oscillators.length).toBeGreaterThan(2)
    for (const osc of h.ctx.oscillators) {
      expect(osc.startedAt).toHaveLength(1)
      expect(osc.stoppedAt).toHaveLength(1)
      expect(osc.stoppedAt[0] ?? 0).toBeGreaterThan(osc.startedAt[0] ?? 0)
      expect(osc.onended).not.toBeNull()
      // Envelope phải được nối vào master (gains[0]), không nối thẳng ra loa.
      expect(osc.connected).toHaveLength(1)
    }
  })

  it('onended giải phóng cả oscillator lẫn envelope', () => {
    const h = harness()
    h.engine.start()
    const osc = h.ctx.oscillators[0]
    const envelope = osc?.connected[0]
    osc?.onended?.()
    expect(osc?.disconnected).toBe(true)
    expect(envelope?.disconnected).toBe(true)
  })

  it('start lần 2 không nhân đôi scheduler/context', () => {
    const h = harness()
    h.engine.start()
    const before = h.ctx.oscillators.length
    expect(h.engine.start()).toBe(true)
    expect(h.createCount()).toBe(1)
    expect(h.ctx.resumeCount).toBe(1)
    expect(h.ctx.oscillators.length).toBe(before)
  })

  it('tick lập lịch thêm nốt theo thời gian trôi (lookahead)', () => {
    const h = harness()
    h.engine.start()
    const before = h.ctx.oscillators.length
    h.ctx.currentTime = 12
    h.runTick()
    expect(h.ctx.oscillators.length).toBeGreaterThan(before)
  })

  it('stop dừng ticker, trả suất và suspend sau fade-out', () => {
    const h = harness()
    h.engine.start()
    h.engine.stop()

    expect(h.engine.isPlaying()).toBe(false)
    expect(h.cleared).toContain(7)

    const master = h.ctx.gains[0]
    expect(master?.gain.scheduled.some(([kind]) => kind === 'exp')).toBe(true)

    h.runSuspend()
    expect(h.ctx.suspendCount).toBe(1)
  })

  it('stop khi chưa start là vô hại (không throw, không suspend)', () => {
    const h = harness()
    expect(() => h.engine.stop()).not.toThrow()
    expect(h.engine.isPlaying()).toBe(false)
    expect(h.ctx.suspendCount).toBe(0)
    expect(h.createCount()).toBe(0)
  })

  it('start lại sau stop dùng LẠI context và resume lại', () => {
    const h = harness()
    h.engine.start()
    h.engine.stop()
    expect(h.engine.start()).toBe(true)
    expect(h.createCount()).toBe(1)
    expect(h.ctx.resumeCount).toBe(2)
    // Chỉ MỘT master gain nối thẳng ra loa — start lại không tạo master thứ 2.
    expect(h.ctx.gains.filter((g) => g.connected.includes(h.ctx.destination))).toHaveLength(1)
  })

  it('start lại sau stop huỷ suspend timer đang chờ', () => {
    const h = harness()
    h.engine.start()
    h.engine.stop()
    h.engine.start()
    expect(h.cleared).toContain(9)
    // Timer đã bị huỷ ⇒ nếu nó có chạy muộn cũng không suspend.
    h.runSuspend()
    expect(h.ctx.suspendCount).toBe(0)
    expect(h.engine.isPlaying()).toBe(true)
  })

  it('dispose đóng context đúng một lần dù gọi lặp', () => {
    const h = harness()
    h.engine.start()
    h.engine.dispose()
    h.engine.dispose()
    expect(h.ctx.closeCount).toBe(1)
    expect(h.engine.isPlaying()).toBe(false)
  })

  it('tick sau dispose không làm gì', () => {
    const h = harness()
    h.engine.start()
    h.engine.stop()
    h.engine.dispose()
    const before = h.ctx.oscillators.length
    h.runTick()
    expect(h.ctx.oscillators.length).toBe(before)
  })

  it('không có Web Audio ⇒ start trả false, không throw', () => {
    const h = harness(() => null)
    expect(() => h.engine.start()).not.toThrow()
    expect(h.engine.start()).toBe(false)
    expect(h.engine.isPlaying()).toBe(false)
    expect(h.ctx.oscillators).toHaveLength(0)
  })

  it('resume bị chặn (autoplay policy) ⇒ start false, không throw', () => {
    const ctx = new FakeContext()
    ctx.resumeThrows = true
    const h = harness(() => ctx)
    expect(() => h.engine.start()).not.toThrow()
    expect(h.engine.start()).toBe(false)
    expect(h.engine.isPlaying()).toBe(false)
  })
})
