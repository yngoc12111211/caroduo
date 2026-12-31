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

import {
  createMusicEngine,
  DRUM_LENGTH_SECONDS,
  KICK_DROP_SECONDS,
  KICK_END_HZ,
  KICK_START_HZ,
  VOICE_TIMBRE,
} from '../../src/client/music/engine'
import { STEP_SECONDS, midiToHz, phraseNotes } from '../../src/client/music/score'
import { LOFI_SWING_SECONDS, LOFI_STEP_SECONDS } from '../../src/client/music/lofi'
import { VALSE_STEP_SECONDS, VALSE_SWING_SECONDS } from '../../src/client/music/valse'
import { BALLAD_EFFECTS, BALLAD_NOTES, BALLAD_TIMBRE } from '../../src/client/music/ballad'
import type { MusicStyle } from '../../src/client/music/track'

class FakeParam {
  value = 0
  readonly scheduled: Array<[string, number]> = []
  /** Bản ghi đầy đủ (kèm mốc thời gian) cho test envelope. */
  readonly events: Array<{ kind: string; value: number; time: number | null }> = []

  setValueAtTime(value: number, time?: number): void {
    this.scheduled.push(['set', value])
    this.events.push({ kind: 'set', value, time: time ?? null })
  }

  linearRampToValueAtTime(value: number, time?: number): void {
    this.scheduled.push(['linear', value])
    this.events.push({ kind: 'linear', value, time: time ?? null })
  }

  exponentialRampToValueAtTime(value: number, time?: number): void {
    this.scheduled.push(['exp', value])
    this.events.push({ kind: 'exp', value, time: time ?? null })
  }

  cancelScheduledValues(): void {
    this.scheduled.length = 0
    this.events.length = 0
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
    // Graph thật: disconnect() gỡ hết đích đã nối. Mô phỏng đúng để test
    // "đổi kiểu nhạc dựng lại graph" không xanh giả vì node cũ còn trong mảng.
    this.connected.length = 0
  }
}

class FakeOscillator extends FakeNode {
  type = 'sine'
  readonly frequency = new FakeParam()
  periodicWave: unknown = null
  onended: (() => void) | null = null
  readonly startedAt: number[] = []
  readonly stoppedAt: number[] = []

  setPeriodicWave(wave: unknown): void {
    this.periodicWave = wave
  }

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

class FakePanner extends FakeNode {
  readonly pan = new FakeParam()
}

class FakeBuffer {
  readonly samples: Float32Array

  constructor(length: number) {
    this.samples = new Float32Array(length)
  }

  getChannelData(): Float32Array {
    return this.samples
  }
}

class FakeBufferSource extends FakeNode {
  buffer: FakeBuffer | null = null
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

class FakeFilter extends FakeNode {
  type = 'lowpass'
  readonly frequency = new FakeParam()
}

class FakeConvolver extends FakeNode {
  buffer: FakeBuffer | null = null
}

class FakeContext {
  currentTime = 0
  sampleRate = 48000
  readonly destination = new FakeNode()
  readonly oscillators: FakeOscillator[] = []
  readonly gains: FakeGain[] = []
  readonly panners: FakePanner[] = []
  readonly buffers: FakeBuffer[] = []
  readonly sources: FakeBufferSource[] = []
  readonly filters: FakeFilter[] = []
  readonly convolvers: FakeConvolver[] = []
  readonly waves: Array<{ real: number[]; imag: number[] }> = []
  resumeCount = 0
  suspendCount = 0
  closeCount = 0
  resumeThrows = false
  pannerThrows = false
  bufferThrows = false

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

  createStereoPanner(): FakePanner {
    if (this.pannerThrows) throw new Error('NotSupportedError')
    const panner = new FakePanner()
    this.panners.push(panner)
    return panner
  }

  createBuffer(_channels: number, length: number): FakeBuffer {
    if (this.bufferThrows) throw new Error('NotSupportedError')
    const buffer = new FakeBuffer(length)
    this.buffers.push(buffer)
    return buffer
  }

  createBufferSource(): FakeBufferSource {
    const source = new FakeBufferSource()
    this.sources.push(source)
    return source
  }

  createBiquadFilter(): FakeFilter {
    const filter = new FakeFilter()
    this.filters.push(filter)
    return filter
  }

  createConvolver(): FakeConvolver {
    const convolver = new FakeConvolver()
    this.convolvers.push(convolver)
    return convolver
  }

  createPeriodicWave(real: Float32Array, imag: Float32Array): unknown {
    const wave = { real: [...real], imag: [...imag] }
    this.waves.push(wave)
    return wave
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

function harness(make?: () => FakeContext | null, style?: MusicStyle): Harness {
  let created = false
  let active: FakeContext | null = null
  /**
   * Context do engine dùng. Tạo NGAY (và nhớ lại) thay vì để `h.ctx` là một
   * context khác không ai phát — nếu không, test về panner/trống sẽ assert
   * trên object rỗng và xanh giả.
   */
  const factory = (): FakeContext | null => {
    if (!created) {
      created = true
      active = make === undefined ? new FakeContext() : make()
    }
    return active
  }
  const ctx = factory() ?? new FakeContext()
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
    // Các test cũ kiểm bản Chill (không hiệu ứng); ballad có describe riêng.
    style: style ?? 'chill',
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

/** Chạy đồng hồ giả từng 400ms như ticker thật — đủ để lập lịch trọn một vòng. */
function runSeconds(h: Harness, seconds: number): void {
  for (let ms = 0; ms <= seconds * 1000; ms += 400) {
    h.ctx.currentTime = ms / 1000
    h.runTick()
  }
}

/** Oscillator của nốt `midi` bắt đầu tại `at` (quãng 4 bè không chồng nhau). */
function oscAt(h: Harness, midi: number, at: number): FakeOscillator {
  const hz = midiToHz(midi)
  const found = h.ctx.oscillators.find(
    (o) => o.frequency.events[0]?.value === hz && o.startedAt[0] === at,
  )
  if (found === undefined) throw new Error(`không thấy oscillator midi ${midi} tại ${at}`)
  return found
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

  it('onended giải phóng cả oscillator, envelope lẫn panner', () => {
    const h = harness()
    h.engine.start()
    const osc = h.ctx.oscillators[0]
    const envelope = osc?.connected[0]
    const panner = envelope?.connected[0]
    osc?.onended?.()
    expect(osc?.disconnected).toBe(true)
    expect(envelope?.disconnected).toBe(true)
    expect(panner?.disconnected).toBe(true)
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

  it('timbre đúng theo bè (bass/pad/bell sine, lead triangle) suốt cả vòng', () => {
    const h = harness()
    h.engine.start()
    runSeconds(h, 30)

    const byHz = new Map(phraseNotes().map((n) => [midiToHz(n.midi), n]))
    const voicesSeen = new Set<string>()
    for (const osc of h.ctx.oscillators) {
      const hz = osc.frequency.events[0]?.value
      const note = hz === undefined ? undefined : byHz.get(hz)
      expect(note).toBeDefined()
      if (note === undefined) continue
      voicesSeen.add(note.voice)
      expect(osc.type).toBe(VOICE_TIMBRE[note.voice].wave)
    }
    expect([...voicesSeen].sort()).toEqual(['bass', 'bell', 'lead', 'pad'])
  })

  it('mỗi nốt đi qua panner riêng (đúng vị trí stereo) rồi mới vào master', () => {
    const h = harness()
    h.engine.start()
    runSeconds(h, 30)

    const byHz = new Map(phraseNotes().map((n) => [midiToHz(n.midi), n]))
    expect(h.ctx.panners).toHaveLength(h.ctx.oscillators.length)
    for (const osc of h.ctx.oscillators) {
      const hz = osc.frequency.events[0]?.value
      const note = hz === undefined ? undefined : byHz.get(hz)
      if (note === undefined) throw new Error('oscillator lạ')
      const envelope = osc.connected[0]
      const panner = envelope?.connected[0] as FakePanner | undefined
      expect(panner).toBeDefined()
      expect(h.ctx.panners).toContain(panner)
      expect(panner?.connected[0]).toBe(h.ctx.gains[0])
      expect(panner?.pan.events).toEqual([
        { kind: 'set', value: VOICE_TIMBRE[note.voice].pan, time: osc.startedAt[0] },
      ])
    }
  })

  it('thiếu createStereoPanner ⇒ phát mono (envelope nối thẳng master), không throw', () => {
    const ctx = new FakeContext()
    ;(ctx as unknown as { createStereoPanner?: unknown }).createStereoPanner = undefined
    const h = harness(() => ctx)
    expect(() => h.engine.start()).not.toThrow()
    expect(h.engine.isPlaying()).toBe(true)
    const envelope = h.ctx.oscillators[0]?.connected[0]
    expect(envelope?.connected[0]).toBe(h.ctx.gains[0])
  })

  it('createStereoPanner ném lỗi ⇒ rơi về mono, nhạc vẫn chạy', () => {
    const ctx = new FakeContext()
    ctx.pannerThrows = true
    const h = harness(() => ctx)
    expect(() => h.engine.start()).not.toThrow()
    expect(h.engine.isPlaying()).toBe(true)
    const envelope = h.ctx.oscillators[0]?.connected[0]
    expect(envelope?.connected[0]).toBe(h.ctx.gains[0])
  })

  it('pad giữ âm tới cuối ô rồi mới nhả; lead tắt dần ngay sau attack ngắn', () => {
    const h = harness()
    h.engine.start()
    const start = h.ctx.oscillators[0]?.startedAt[0] ?? 0

    const padNote = phraseNotes().find((n) => n.voice === 'pad' && n.step === 0)
    const leadNote = phraseNotes().find((n) => n.voice === 'lead' && n.step === 0)
    if (padNote === undefined || leadNote === undefined) throw new Error('thiếu nốt bước 0')

    const padOsc = oscAt(h, padNote.midi, start)
    const padEnv = padOsc.connected[0] as FakeGain | undefined
    if (padEnv === undefined) throw new Error('thiếu envelope pad')
    const padDuration = padNote.steps * STEP_SECONDS
    const padPeak = padEnv.gain.events.filter((e) => e.kind === 'linear')
    expect(padPeak[0]?.time).toBeCloseTo(start + VOICE_TIMBRE.pad.attack, 6)
    const padHold = padEnv.gain.events.filter((e) => e.kind === 'set' && e.value === padNote.gain)
    expect(padHold).toHaveLength(1)
    expect(padHold[0]?.time).toBeCloseTo(start + padDuration - VOICE_TIMBRE.pad.release, 6)
    const padOff = padEnv.gain.events.filter((e) => e.kind === 'exp')
    expect(padOff[0]?.time).toBeCloseTo(start + padDuration, 6)

    const leadOsc = oscAt(h, leadNote.midi, start)
    const leadEnv = leadOsc.connected[0] as FakeGain | undefined
    if (leadEnv === undefined) throw new Error('thiếu envelope lead')
    const leadPeak = leadEnv.gain.events.filter((e) => e.kind === 'linear')
    expect(leadPeak[0]?.time).toBeCloseTo(start + VOICE_TIMBRE.lead.attack, 6)
    expect(VOICE_TIMBRE.lead.attack).toBeLessThan(VOICE_TIMBRE.pad.attack)
    // Pluck: không có mốc "giữ âm" — tắt dần liền từ đỉnh.
    expect(
      leadEnv.gain.events.filter((e) => e.kind === 'set' && e.value === leadNote.gain),
    ).toHaveLength(0)
  })
})

/** Oscillator kick: cao độ rơi nên chỉ nhận diện được bằng giá trị đầu. */
function kickAt(h: Harness, at: number): FakeOscillator {
  const found = h.ctx.oscillators.find(
    (o) => o.frequency.events[0]?.value === KICK_START_HZ && o.startedAt[0] === at,
  )
  if (found === undefined) throw new Error(`không thấy kick tại ${at}`)
  return found
}

describe('music engine — bản lo-fi (trống + swing)', () => {
  // Lookahead 1.5s từ mốc 0.12 ⇒ các bước 0..3 của ô đầu được đặt ngay:
  // 0.12 kick, 0.52 hat(+swing), 0.92 snare, 1.32 kick+hat(+swing).
  const STEP_AT = (index: number): number => 0.12 + index * LOFI_STEP_SECONDS

  it('kick ngay bước 0: sine rơi 130 → 45Hz, tự stop sau độ dài âm', () => {
    const h = harness(undefined, 'lofi')
    expect(h.engine.start()).toBe(true)

    const kick = kickAt(h, 0.12)
    expect(kick.type).toBe('sine')
    expect(kick.frequency.events).toEqual([
      { kind: 'set', value: KICK_START_HZ, time: 0.12 },
      { kind: 'exp', value: KICK_END_HZ, time: 0.12 + KICK_DROP_SECONDS },
    ])
    expect(kick.stoppedAt[0]).toBeCloseTo(0.12 + DRUM_LENGTH_SECONDS.kick + 0.02, 6)

    const envelope = kick.connected[0] as FakeGain
    expect(envelope.connected[0]).toBe(h.ctx.gains[0])
    expect(envelope.gain.events.filter((e) => e.kind === 'exp')[0]?.value).toBe(0.0001)
  })

  it('snare/hat dùng nhiễu, lọc bandpass/highpass; buffer chỉ tạo MỘT lần', () => {
    const h = harness(undefined, 'lofi')
    h.engine.start()

    expect(h.ctx.buffers).toHaveLength(1)
    expect(h.ctx.buffers[0]?.samples.length).toBe(Math.floor(48000 * 0.4))

    // sources[0] = hat bước 1, [1] = snare bước 2, [2] = hat bước 3.
    const hat = h.ctx.sources[0]
    const snare = h.ctx.sources[1]
    if (hat === undefined || snare === undefined) throw new Error('thiếu snare/hat')

    expect(hat.buffer).toBe(h.ctx.buffers[0])
    expect(snare.buffer).toBe(h.ctx.buffers[0])

    const hatFilter = hat.connected[0] as FakeFilter
    const snareFilter = snare.connected[0] as FakeFilter
    expect(hatFilter.type).toBe('highpass')
    expect(hatFilter.frequency.events[0]?.value).toBe(7000)
    expect(snareFilter.type).toBe('bandpass')
    expect(snareFilter.frequency.events[0]?.value).toBe(1800)

    // Nhiễu đi qua lọc rồi envelope rồi master.
    const hatFilterConnected = hatFilter.connected[0] as FakeGain
    expect(hatFilterConnected.connected[0]).toBe(h.ctx.gains[0])
    expect((snareFilter.connected[0] as FakeGain).connected[0]).toBe(h.ctx.gains[0])

    // Chạy thêm 3 giây: hàng chục hit nữa nhưng vẫn chỉ một buffer.
    runSeconds(h, 3)
    expect(h.ctx.sources.length).toBeGreaterThan(2)
    expect(h.ctx.buffers).toHaveLength(1)
  })

  it('hit ở bước LẺ bị đẩy muộn đúng bằng swing; snare phách chẵn không lệch', () => {
    const h = harness(undefined, 'lofi')
    h.engine.start()

    const hat = h.ctx.sources[0]
    const snare = h.ctx.sources[1]
    expect(hat?.startedAt[0]).toBeCloseTo(STEP_AT(1) + LOFI_SWING_SECONDS, 6)
    expect(snare?.startedAt[0]).toBeCloseTo(STEP_AT(2), 6)

    // Kick ở bước 3 cũng lẻ ⇒ phải bị đẩy muộn y như hat.
    const expectedKick = STEP_AT(3) + LOFI_SWING_SECONDS
    const bar3Kick = h.ctx.oscillators.find(
      (o) =>
        o.frequency.events[0]?.value === KICK_START_HZ &&
        Math.abs((o.startedAt[0] ?? -1) - expectedKick) < 1e-9,
    )
    expect(bar3Kick).toBeDefined()
    expect(bar3Kick?.startedAt[0]).toBeCloseTo(expectedKick, 6)
    expect(LOFI_SWING_SECONDS).toBeGreaterThan(0)
    expect(LOFI_SWING_SECONDS).toBeLessThan(LOFI_STEP_SECONDS)
  })

  it('onended của hit giải phóng source, envelope lẫn filter', () => {
    const h = harness(undefined, 'lofi')
    h.engine.start()
    const source = h.ctx.sources[0]
    const filter = source?.connected[0]
    const envelope = filter?.connected[0]
    source?.onended?.()
    expect(source?.disconnected).toBe(true)
    expect(filter?.disconnected).toBe(true)
    expect(envelope?.disconnected).toBe(true)
  })

  it('thiếu createBufferSource ⇒ bỏ snare/hat, kick + giai điệu vẫn kêu', () => {
    const ctx = new FakeContext()
    ;(ctx as unknown as { createBufferSource?: unknown }).createBufferSource = undefined
    const h = harness(() => ctx, 'lofi')
    expect(() => h.engine.start()).not.toThrow()
    expect(h.engine.isPlaying()).toBe(true)
    expect(h.ctx.sources).toHaveLength(0)
    expect(h.ctx.oscillators.some((o) => o.frequency.events[0]?.value === KICK_START_HZ)).toBe(true)
  })

  it('createBuffer ném lỗi ⇒ bỏ snare/hat, không throw', () => {
    const ctx = new FakeContext()
    ctx.bufferThrows = true
    const h = harness(() => ctx, 'lofi')
    expect(() => h.engine.start()).not.toThrow()
    expect(h.engine.isPlaying()).toBe(true)
    expect(h.ctx.sources).toHaveLength(0)
    expect(h.ctx.buffers).toHaveLength(0)
    expect(h.ctx.oscillators.some((o) => o.frequency.events[0]?.value === KICK_START_HZ)).toBe(true)
  })

  it('thiếu createBiquadFilter ⇒ hit nối thẳng envelope → master', () => {
    const ctx = new FakeContext()
    ;(ctx as unknown as { createBiquadFilter?: unknown }).createBiquadFilter = undefined
    const h = harness(() => ctx, 'lofi')
    h.engine.start()
    const source = h.ctx.sources[0]
    const envelope = source?.connected[0] as FakeGain | undefined
    expect(h.ctx.filters).toHaveLength(0)
    expect(envelope).toBeDefined()
    expect(envelope?.connected[0]).toBe(h.ctx.gains[0])
  })

  it('setStyle trước khi start ⇒ mở đầu bằng bản mới', () => {
    const h = harness(undefined, 'chill')
    h.engine.setStyle('lofi')
    expect(h.createCount()).toBe(0)
    h.engine.start()
    expect(h.ctx.oscillators.some((o) => o.frequency.events[0]?.value === KICK_START_HZ)).toBe(true)
  })

  it('setStyle khi đang phát ⇒ phát lại từ đầu bản mới; cùng kiểu thì không làm gì', () => {
    const h = harness(undefined, 'chill')
    h.engine.start()
    expect(h.ctx.oscillators.some((o) => o.frequency.events[0]?.value === KICK_START_HZ)).toBe(false)

    h.engine.setStyle('lofi')
    expect(h.ctx.resumeCount).toBe(2)
    expect(h.engine.isPlaying()).toBe(true)
    expect(kickAt(h, 0.12)).toBeDefined()

    h.engine.setStyle('lofi')
    expect(h.ctx.resumeCount).toBe(2)
  })
})

describe('music engine — bản valse (3/4, không swing)', () => {
  it('kick phách 1 và hat phách 2 đúng mốc — KHÔNG bị đẩy swing như lo-fi', () => {
    const h = harness(undefined, 'valse')
    expect(h.engine.start()).toBe(true)

    expect(kickAt(h, 0.12)).toBeDefined()

    // Bước 2 = phách 2: 0.12 + 2 × 0.26 = 0.64s. Nếu lỡ áp swing của lo-fi
    // (hoặc nhịp 4/4 bước 0.4s) thì mốc này lệch ngay.
    const hat = h.ctx.sources[0]
    if (hat === undefined) throw new Error('thiếu hat phách 2')
    expect(hat.startedAt[0]).toBeCloseTo(0.12 + 2 * VALSE_STEP_SECONDS, 6)
    expect(VALSE_SWING_SECONDS).toBe(0)

    // Giai điệu gốc D5 (74) ở bước 0, E5 (76) ở bước 2 (phách 2).
    expect(oscAt(h, 74, 0.12)).toBeDefined()
    expect(oscAt(h, 76, 0.12 + 2 * VALSE_STEP_SECONDS)).toBeDefined()
  })
})

describe('music engine — bản ballad (reverb + lọc thông thấp + sóng hài)', () => {
  it('graph: đường khô qua lowpass, đường ướt qua highpass → convolver → wet → loa', () => {
    const h = harness(undefined, 'ballad')
    expect(h.engine.start()).toBe(true)

    const master = h.ctx.gains[0]
    const reverb = BALLAD_EFFECTS.reverb
    if (master === undefined || reverb === undefined) throw new Error('thiếu graph/ reverb')

    const lowpass = h.ctx.filters.find((f) => f.type === 'lowpass')
    const highpass = h.ctx.filters.find((f) => f.type === 'highpass')
    expect(lowpass).toBeDefined()
    expect(highpass).toBeDefined()
    expect(lowpass?.frequency.value).toBe(BALLAD_EFFECTS.toneHz)
    expect(highpass?.frequency.value).toBe(reverb.highpassHz)

    // Khô: master → lowpass → loa.
    expect(master.connected).toContain(lowpass)
    expect(lowpass?.connected[0]).toBe(h.ctx.destination)

    // Ướt: master → highpass → convolver → wet gain → loa.
    const convolver = h.ctx.convolvers[0]
    expect(convolver).toBeDefined()
    expect(master.connected).toContain(highpass)
    expect(highpass?.connected[0]).toBe(convolver)
    // Impulse sinh một lần, đúng độ dài reverb, gắn vào convolver.
    expect(h.ctx.buffers).toHaveLength(1)
    expect(h.ctx.buffers[0]?.samples.length).toBe(Math.floor(48000 * reverb.seconds))
    expect(convolver?.buffer).toBe(h.ctx.buffers[0])

    const wet = convolver?.connected[0] as FakeGain | undefined
    expect(wet).toBeDefined()
    expect(wet?.gain.value).toBe(reverb.wet)
    expect(wet?.connected[0]).toBe(h.ctx.destination)
  })

  it('nốt piano dùng PeriodicWave từ partials; pad/bass/bell cũng có sóng hài', () => {
    const h = harness(undefined, 'ballad')
    h.engine.start()

    // Nốt lead đầu tiên E5 (76) tại bước 0 (0.12s).
    const leadOsc = oscAt(h, 76, 0.12)
    expect(leadOsc.periodicWave).not.toBeNull()
    const leadPartials = BALLAD_TIMBRE.lead.partials ?? []
    expect(leadPartials.length).toBeGreaterThanOrEqual(3)
    // imag[0] luôn 0 (thành phần DC); hài bậc n nằm ở imag[n].
    // Float32Array làm tròn số ⇒ so gần đúng, không so chuỗi.
    const matching = h.ctx.waves.find(
      (w) =>
        w.imag.length === leadPartials.length + 1 &&
        w.imag[0] === 0 &&
        w.real.every((v) => v === 0) &&
        leadPartials.every((p, i) => Math.abs((w.imag[i + 1] ?? 0) - p) < 1e-6),
    )
    expect(matching).toBeDefined()

    // Mọi oscillator trong lookahead đầu đều mang sóng hài (không có oscillator khô).
    for (const osc of h.ctx.oscillators) expect(osc.periodicWave).not.toBeNull()
  })

  it('cache PeriodicWave theo bộ partials — không cấp phát lại mỗi nốt', () => {
    const h = harness(undefined, 'ballad')
    h.engine.start()
    const afterStart = h.ctx.waves.length
    expect(afterStart).toBeGreaterThan(0)
    expect(afterStart).toBeLessThan(h.ctx.oscillators.length)
    runSeconds(h, 6)
    expect(h.ctx.oscillators.length).toBeGreaterThan(afterStart)
    expect(h.ctx.waves).toHaveLength(afterStart)
  })

  it('thiếu createPeriodicWave/createConvolver ⇒ rơi về sóng gốc + phát khô, không throw', () => {
    const ctx = new FakeContext()
    const mutable = ctx as unknown as { createPeriodicWave?: unknown; createConvolver?: unknown }
    mutable.createPeriodicWave = undefined
    mutable.createConvolver = undefined
    const h = harness(() => ctx, 'ballad')
    expect(() => h.engine.start()).not.toThrow()
    expect(h.engine.isPlaying()).toBe(true)
    expect(h.ctx.waves).toHaveLength(0)
    expect(h.ctx.convolvers).toHaveLength(0)
    // Nốt lead vẫn kêu với dạng sóng fallback triangle, và đường khô vẫn còn.
    const leadOsc = oscAt(h, 76, 0.12)
    expect(leadOsc.periodicWave).toBeNull()
    expect(leadOsc.type).toBe(BALLAD_TIMBRE.lead.wave)
    const lowpass = h.ctx.filters.find((f) => f.type === 'lowpass')
    expect(lowpass?.connected[0]).toBe(h.ctx.destination)
  })

  it('start lại cùng bản KHÔNG dựng lại graph/impulse', () => {
    const h = harness(undefined, 'ballad')
    h.engine.start()
    h.engine.stop()
    h.engine.start()
    expect(h.ctx.buffers).toHaveLength(1)
    expect(h.ctx.convolvers).toHaveLength(1)
    expect(h.ctx.filters.filter((f) => f.type === 'lowpass')).toHaveLength(1)
  })

  it('đổi sang bản không hiệu ứng ⇒ tháo reverb/lowpass, master nối thẳng loa', () => {
    const h = harness(undefined, 'ballad')
    h.engine.start()
    const lowpass = h.ctx.filters.find((f) => f.type === 'lowpass')
    h.engine.setStyle('chill')
    expect(h.engine.isPlaying()).toBe(true)
    expect(lowpass?.disconnected).toBe(true)
    expect(h.ctx.gains[0]?.connected).toEqual([h.ctx.destination])

    // Quay lại ballad ⇒ dựng graph mới (impulse/convolver mới).
    h.engine.setStyle('ballad')
    expect(h.ctx.convolvers).toHaveLength(2)
    const newLowpass = h.ctx.filters.filter((f) => f.type === 'lowpass').at(-1)
    expect(h.ctx.gains[0]?.connected).toContain(newLowpass)
  })

  it('mọi nốt ballad đều có start + stop (kể cả sóng hài không làm rò node)', () => {
    const h = harness(undefined, 'ballad')
    h.engine.start()
    runSeconds(h, 6)
    expect(h.ctx.oscillators.length).toBeGreaterThan(5)
    for (const osc of h.ctx.oscillators) {
      expect(osc.startedAt).toHaveLength(1)
      expect(osc.stoppedAt).toHaveLength(1)
      expect(osc.stoppedAt[0] ?? 0).toBeGreaterThan(osc.startedAt[0] ?? 0)
      expect(osc.onended).not.toBeNull()
    }
    // Bước 0 có đủ 3 bè có mặt tại đó: bass + pad + lead (bell ở bước 32).
    const atStart = BALLAD_NOTES.filter((n) => n.step === 0)
    expect(new Set(atStart.map((n) => n.voice))).toEqual(new Set(['bass', 'pad', 'lead']))
    // Mỗi nốt vẫn đi qua panner riêng rồi vào master như ba bản kia.
    expect(h.ctx.panners.length).toBe(h.ctx.oscillators.length)
    expect(h.ctx.panners[0]?.connected[0]).toBe(h.ctx.gains[0])
  })
})

