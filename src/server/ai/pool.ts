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

/**
 * Chạy task qua worker thật: tạo message id, chờ response cùng id.
 *
 * ── Worker được DỰNG LẠI khi chết (sửa 2026-12-06) ─────────────────────────
 * Bản trước tạo `new Worker(...)` MỘT lần trong closure và không bao giờ dựng
 * lại. Worker chết vì bất cứ lý do gì (OOM trên bàn 19, native crash,
 * `process.exit()` trong code AI) là lane đó chết VĨNH VIỄN: `postMessage()`
 * sau `exit` không throw (đã đo bằng probe), nên mọi `compute()` sau đó treo
 * im lặng. Trên production điều này nghĩa là: một ván AI làm worker chết ⇒
 * **toàn bộ** tính năng "Chơi với AI" của instance hỏng cho tới khi restart
 * process. Người chơi thấy "AI đang suy nghĩ" quay mãi.
 *
 * Nay mỗi worker sở hữu `pending` riêng, và `exit` vừa reject đúng những task
 * của worker đó vừa đặt `current = null` ⇒ task kế tiếp tự spawn worker mới.
 * Chỉ reject task của worker CHẾT: task đang chạy trên worker khác (lane khác)
 * không được đụng tới.
 */
function makeWorkerCompute(workerPath: string): {
  compute: (request: AiComputeRequest) => Promise<AiComputeResult>
  terminate: () => Promise<void>
} {
  interface Slot {
    readonly worker: Worker
    readonly pending: Map<number, {
      resolve: (result: AiComputeResult) => void
      reject: (error: Error) => void
    }>
  }

  let current: Slot | null = null
  let closed = false
  let nextId = 1

  function spawn(): Slot {
    const worker = new Worker(workerPath)
    const pending = new Map<number, {
      resolve: (result: AiComputeResult) => void
      reject: (error: Error) => void
    }>()
    const slot: Slot = { worker, pending }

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

    /**
     * Worker phát `'error'` khi handler ném; `'exit'` khi TIẾN TRÌNH con chết.
     * Hai sự kiện KHÔNG loại trừ nhau và `'error'` không phải lúc nào cũng có
     * (xem ghi chú dài ở handler `exit`). Dọn `pending` ở cả hai, nhưng chỉ
     * xoá `current` nếu slot này vẫn là slot đang dùng.
     */
    const dropSlot = (reason: Error): void => {
      for (const entry of pending.values()) entry.reject(reason)
      pending.clear()
      if (current === slot) current = null
    }

    worker.on('error', (err: Error) => dropSlot(err))
    worker.on('exit', (code) => dropSlot(new Error(`AI worker đã thoát (code ${code})`)))

    current = slot
    return slot
  }

  return {
    compute: (request) => new Promise<AiComputeResult>((resolve, reject) => {
      if (closed) {
        reject(new AiPoolClosedError())
        return
      }
      /**
       * `spawn()` có thể throw (đường dẫn worker sai, hết file descriptor/thread).
       * Nằm trong executor của Promise ⇒ tự biến thành rejection, đúng ý.
       */
      const slot = current ?? spawn()
      const id = nextId
      nextId += 1
      slot.pending.set(id, { resolve, reject })
      const message: AiWorkerRequest = {
        id,
        state: request.state,
        ruleset: request.ruleset,
        ...(request.depth === undefined ? {} : { depth: request.depth }),
        ...(request.maxNodes === undefined ? {} : { maxNodes: request.maxNodes }),
        ...(request.candidateLimit === undefined ? {} : { candidateLimit: request.candidateLimit }),
        ...(request.rngSeed === undefined ? {} : { rngSeed: request.rngSeed }),
      }
      try {
        slot.worker.postMessage(message)
      } catch (err) {
        // Worker vừa chết giữa `spawn()` và `postMessage()`.
        slot.pending.delete(id)
        reject(err instanceof Error ? err : new Error(String(err)))
      }
    }),
    terminate: async () => {
      closed = true
      const slot = current
      current = null
      if (slot === null) return
      // Reject task đang chạy TRƯỚC khi terminate để chúng không chờ `'exit'`.
      for (const entry of slot.pending.values()) entry.reject(new AiPoolClosedError())
      slot.pending.clear()
      await slot.worker.terminate()
    },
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
