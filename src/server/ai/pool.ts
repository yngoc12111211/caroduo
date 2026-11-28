/**
 * AI worker pool — story 6-3 D1/D5. Giữ AI NGOÀI main thread để PvP không bị
 * chặn (Gap G3, NFR-P3 p95 < 200ms).
 *
 * ── Vì sao pool thay vì spawn mỗi lần ──────────────────────────────────────
 * Spawn worker ~20–50ms — với AI reply 80ms sau nước human, spawn sẽ ăn gần hết
 * ngân sách. Pool 2 worker giữ thread sống, chỉ chuyển message (~0.1ms).
 *
 * ── Queue FIFO, không bỏ task ──────────────────────────────────────────────
 * Nếu cả 2 worker bận, task xếp hàng chờ (không reject) — AI reply trễ vài
 * trăm ms chấp nhận được, còn "mất nước AI" thì không. Chỉ `close()` hoặc
 * AbortSignal mới loại task.
 *
 * ── `compute` injectable ───────────────────────────────────────────────────
 * Test truyền `compute` thuần ⇒ kiểm queue/concurrency/close tất định, không
 * spawn thread. Production dùng worker thật (`workerPath` mặc định trỏ file
 * biên dịch cùng thư mục).
 */

import { Worker } from 'node:worker_threads'

import type { ImplementedRulesetId } from '../../core/rules/rulesets'
import type { GameState, Position } from '../../shared/types'
import type { AiWorkerRequest, AiWorkerResponse } from './worker'

export interface AiComputeRequest {
  readonly state: GameState
  readonly ruleset: ImplementedRulesetId
  readonly depth?: number
  readonly maxNodes?: number
  readonly candidateLimit?: number
  readonly rngSeed?: number
}

export interface AiComputeResult {
  readonly move: Position | null
  readonly nodes: number
}

export interface AiPoolStats {
  readonly size: number
  readonly busy: number
  readonly queued: number
}

export interface AiPoolOptions {
  /** Số worker chạy song song — mặc định 2 (Gap G3). */
  readonly size?: number
  /** Đường dẫn worker đã biên dịch; mặc định `worker.js` cạnh file này. */
  readonly workerPath?: string
  /**
   * Hàm tính thay thế — test truyền vào để không spawn thread.
   * Production KHÔNG truyền ⇒ dùng worker thật.
   */
  readonly compute?: (request: AiComputeRequest) => Promise<AiComputeResult>
}

export interface AiPool {
  compute(request: AiComputeRequest, signal?: AbortSignal): Promise<AiComputeResult>
  stats(): AiPoolStats
  close(): Promise<void>
}

export class AiPoolClosedError extends Error {
  constructor() {
    super('AI pool đã đóng')
    this.name = 'AiPoolClosedError'
  }
}

export class AiAbortedError extends Error {
  constructor() {
    super('AI task đã bị hủy')
    this.name = 'AbortError'
  }
}

interface QueueItem {
  readonly request: AiComputeRequest
  readonly resolve: (result: AiComputeResult) => void
  readonly reject: (error: Error) => void
  settled: boolean
}

const DEFAULT_SIZE = 2

/** Chạy 1 task qua worker thật: tạo message id, chờ response cùng id. */
function makeWorkerCompute(workerPath: string): {
  compute: (request: AiComputeRequest) => Promise<AiComputeResult>
  terminate: () => Promise<void>
} {
  const worker = new Worker(workerPath)
  let nextId = 1
  const pending = new Map<number, {
    resolve: (result: AiComputeResult) => void
    reject: (error: Error) => void
  }>()

  worker.on('message', (response: AiWorkerResponse & { error?: string }) => {
    const entry = pending.get(response.id)
    if (entry === undefined) return
    pending.delete(response.id)
    if (response.error !== undefined) {
      entry.reject(new Error(response.error))
      return
    }
    entry.resolve({ move: response.move, nodes: response.nodes })
  })

  worker.on('error', (err: Error) => {
    for (const entry of pending.values()) entry.reject(err)
    pending.clear()
  })

  return {
    compute: (request) => new Promise<AiComputeResult>((resolve, reject) => {
      const id = nextId
      nextId += 1
      pending.set(id, { resolve, reject })
      const message: AiWorkerRequest = {
        id,
        state: request.state,
        ruleset: request.ruleset,
        ...(request.depth === undefined ? {} : { depth: request.depth }),
        ...(request.maxNodes === undefined ? {} : { maxNodes: request.maxNodes }),
        ...(request.candidateLimit === undefined ? {} : { candidateLimit: request.candidateLimit }),
        ...(request.rngSeed === undefined ? {} : { rngSeed: request.rngSeed }),
      }
      worker.postMessage(message)
    }),
    terminate: () => worker.terminate().then(() => undefined),
  }
}

/**
 * Tạo pool. Mỗi "lane" là 1 worker (hoặc 1 closure `compute` khi test) — chạy
 * tuần tự trong lane, nhiều lane song song, queue FIFO chung.
 */
export function createAiPool(options: AiPoolOptions = {}): AiPool {
  const size = Math.max(1, options.size ?? DEFAULT_SIZE)
  const closed = { value: false }
  const queue: QueueItem[] = []

  // Lane: mỗi lane có 1 hàm compute riêng và cờ busy.
  interface Lane {
    readonly compute: (request: AiComputeRequest) => Promise<AiComputeResult>
    readonly terminate: () => Promise<void>
    busy: boolean
  }

  const lanes: Lane[] = []
  for (let i = 0; i < size; i += 1) {
    if (options.compute !== undefined) {
      lanes.push({ compute: options.compute, terminate: () => Promise.resolve(), busy: false })
    } else {
      const workerPath = options.workerPath ?? require.resolve('./worker.js')
      const built = makeWorkerCompute(workerPath)
      lanes.push({ compute: built.compute, terminate: built.terminate, busy: false })
    }
  }

  function drain(): void {
    if (closed.value) return
    for (const lane of lanes) {
      if (lane.busy) continue
      const item = queue.shift()
      if (item === undefined) return
      if (item.settled) continue // đã bị abort trong lúc chờ
      lane.busy = true
      void lane.compute(item.request).then(
        (result) => {
          lane.busy = false
          if (!item.settled) {
            item.settled = true
            item.resolve(result)
          }
          drain()
        },
        (err: unknown) => {
          lane.busy = false
          if (!item.settled) {
            item.settled = true
            item.reject(err instanceof Error ? err : new Error(String(err)))
          }
          drain()
        },
      )
    }
  }

  return {
    compute(request, signal) {
      if (closed.value) return Promise.reject(new AiPoolClosedError())
      if (signal?.aborted === true) return Promise.reject(new AiAbortedError())

      return new Promise<AiComputeResult>((resolve, reject) => {
        const item: QueueItem = { request, resolve, reject, settled: false }
        queue.push(item)
        if (signal !== undefined) {
          signal.addEventListener('abort', () => {
            if (item.settled) return
            item.settled = true
            reject(new AiAbortedError())
          }, { once: true })
        }
        drain()
      })
    },

    stats() {
      const busy = lanes.filter((lane) => lane.busy).length
      return { size, busy, queued: queue.filter((item) => !item.settled).length }
    },

    async close() {
      if (closed.value) return
      closed.value = true
      for (const item of queue) {
        if (item.settled) continue
        item.settled = true
        item.reject(new AiPoolClosedError())
      }
      queue.length = 0
      await Promise.all(lanes.map((lane) => lane.terminate()))
    },
  }
}
