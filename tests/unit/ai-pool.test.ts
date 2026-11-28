/**
 * Story 6-3 AC1–AC4 — pool logic thuần: FIFO, concurrency cap, stats, close,
 * abort. Dùng `compute` inject ⇒ không spawn thread, tất định ~10ms.
 */

import { describe, it, expect } from 'vitest'

import {
  AiAbortedError,
  AiPoolClosedError,
  createAiPool,
  type AiComputeRequest,
  type AiComputeResult,
} from '../../src/server/ai/pool'
import { runAiRequest, mulberry32 } from '../../src/server/ai/worker'
import { initialState } from '../../src/core/rules/engine'
import type { Position } from '../../src/shared/types'

function request(): AiComputeRequest {
  return { state: initialState(15), ruleset: 'vn' }
}

/** compute giả: đếm concurrency, trả move theo thứ tự gọi. */
function makeTracked() {
  const state = { active: 0, peak: 0, calls: 0 }
  const compute = async (_req: AiComputeRequest): Promise<AiComputeResult> => {
    state.active += 1
    state.peak = Math.max(state.peak, state.active)
    state.calls += 1
    const order = state.calls
    await new Promise((resolve) => setTimeout(resolve, 5))
    state.active -= 1
    return { move: { row: order, col: 0 } as Position, nodes: 1 }
  }
  return { compute, state }
}

// ---------------------------------------------------------------------------
// AC1 — concurrency cap + FIFO
// ---------------------------------------------------------------------------

describe('AC1 — pool size 2, FIFO', () => {
  it('6 task song song với size=2 ⇒ không quá 2 chạy đồng thời, đủ 6 kết quả', async () => {
    const tracked = makeTracked()
    const pool = createAiPool({ size: 2, compute: tracked.compute })
    const results = await Promise.all(
      Array.from({ length: 6 }, () => pool.compute(request())),
    )
    expect(results).toHaveLength(6)
    expect(tracked.state.calls).toBe(6)
    expect(tracked.state.peak).toBeLessThanOrEqual(2)
    expect(tracked.state.peak).toBe(2)
    await pool.close()
  })

  it('size=1 ⇒ tuần tự hoàn toàn (peak 1), thứ tự FIFO theo row', async () => {
    const tracked = makeTracked()
    const pool = createAiPool({ size: 1, compute: tracked.compute })
    const results = await Promise.all(
      Array.from({ length: 4 }, () => pool.compute(request())),
    )
    expect(tracked.state.peak).toBe(1)
    expect(results.map((r) => r.move?.row)).toEqual([1, 2, 3, 4])
    await pool.close()
  })
})

// ---------------------------------------------------------------------------
// AC2 — stats
// ---------------------------------------------------------------------------

describe('AC2 — stats', () => {
  it('busy/queued phản ánh đúng trong lúc chạy, về 0 khi xong', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => { release = resolve })
    const pool = createAiPool({
      size: 2,
      compute: async () => {
        await gate
        return { move: { row: 0, col: 0 }, nodes: 0 }
      },
    })
    const tasks = [0, 1, 2, 3].map(() => pool.compute(request()))
    // Cho drain chạy 1 microtask.
    await new Promise((resolve) => setTimeout(resolve, 0))
    const mid = pool.stats()
    expect(mid.size).toBe(2)
    expect(mid.busy).toBe(2)
    expect(mid.queued).toBe(2)
    release()
    await Promise.all(tasks)
    expect(pool.stats()).toEqual({ size: 2, busy: 0, queued: 0 })
    await pool.close()
  })
})

// ---------------------------------------------------------------------------
// AC3 — close
// ---------------------------------------------------------------------------

describe('AC3 — close', () => {
  it('close() reject task đang chờ bằng AiPoolClosedError', async () => {
    const pool = createAiPool({
      size: 1,
      compute: async () => {
        await new Promise((resolve) => setTimeout(resolve, 50))
        return { move: { row: 0, col: 0 }, nodes: 0 }
      },
    })
    const first = pool.compute(request()) // chiếm worker
    const queued = pool.compute(request()) // xếp hàng
    await new Promise((resolve) => setTimeout(resolve, 0))
    await pool.close()
    await expect(queued).rejects.toBeInstanceOf(AiPoolClosedError)
    await expect(first).resolves.toBeDefined()
  })

  it('close() lần 2 không lỗi; compute sau close reject ngay', async () => {
    const pool = createAiPool({ size: 1, compute: async () => ({ move: null, nodes: 0 }) })
    await pool.close()
    await expect(pool.close()).resolves.toBeUndefined()
    await expect(pool.compute(request())).rejects.toBeInstanceOf(AiPoolClosedError)
  })
})

// ---------------------------------------------------------------------------
// AC4 — AbortSignal
// ---------------------------------------------------------------------------

describe('AC4 — abort', () => {
  it('abort task đang chờ ⇒ loại khỏi queue, task khác vẫn chạy', async () => {
    const pool = createAiPool({
      size: 1,
      compute: async () => {
        await new Promise((resolve) => setTimeout(resolve, 20))
        return { move: { row: 9, col: 9 }, nodes: 0 }
      },
    })
    const controller = new AbortController()
    const first = pool.compute(request())
    const aborted = pool.compute(request(), controller.signal)
    controller.abort()
    await expect(aborted).rejects.toBeInstanceOf(AiAbortedError)
    await expect(first).resolves.toEqual({ move: { row: 9, col: 9 }, nodes: 0 })
    expect(pool.stats().queued).toBe(0)
    await pool.close()
  })

  it('signal đã abort trước khi gọi ⇒ reject ngay, không xếp hàng', async () => {
    const pool = createAiPool({ size: 1, compute: async () => ({ move: null, nodes: 0 }) })
    const controller = new AbortController()
    controller.abort()
    await expect(pool.compute(request(), controller.signal)).rejects.toBeInstanceOf(AiAbortedError)
    expect(pool.stats().queued).toBe(0)
    await pool.close()
  })
})

// ---------------------------------------------------------------------------
// Worker entry thuần (không thread) — bảo vệ D2
// ---------------------------------------------------------------------------

describe('worker entry — runAiRequest', () => {
  it('mulberry32 deterministic: cùng seed ⇒ cùng dãy', () => {
    const a = mulberry32(42)
    const b = mulberry32(42)
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })

  it('runAiRequest trả nước hợp lệ cho bàn trống (trung tâm)', () => {
    const response = runAiRequest({ id: 1, state: initialState(15), ruleset: 'vn', rngSeed: 7 })
    expect(response.id).toBe(1)
    expect(response.move).toEqual({ row: 7, col: 7 })
  })
})
