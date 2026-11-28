/**
 * AI worker — story 6-3 D2. Chạy `minimaxMove` NGOÀI main thread.
 *
 * ── Vì sao JSON thay vì truyền hàm ─────────────────────────────────────────
 * `worker_threads` chỉ chuyển được structured-clone: function KHÔNG qua được.
 * Nên `rng` được thay bằng `rngSeed` (số) và dựng lại bằng mulberry32 — kết
 * quả deterministic, test tái lập được.
 *
 * ── Không import DB/HTTP ───────────────────────────────────────────────────
 * Worker khởi động < 50ms và không giữ kết nối DB. `core/ai` thuần (I2) nên
 * an toàn để chạy ở thread riêng.
 */

import { parentPort } from 'node:worker_threads'

import { AI_CALIBRATION, calibratedMove } from '../../core/ai/calibration'
import type { ImplementedRulesetId } from '../../core/rules/rulesets'
import type { GameState, Position } from '../../shared/types'

export interface AiWorkerRequest {
  readonly id: number
  readonly state: GameState
  readonly ruleset: ImplementedRulesetId
  readonly depth?: number
  readonly maxNodes?: number
  readonly candidateLimit?: number
  readonly rngSeed?: number
}

export interface AiWorkerResponse {
  readonly id: number
  readonly move: Position | null
  readonly nodes: number
}

/**
 * RNG tất định từ seed — thay cho `Math.random` khi qua biên worker.
 * Mulberry32: 1 dòng, phân phối đủ tốt cho tie-break, cùng seed ⇒ cùng dãy.
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }
}

/** Xử lý 1 request — tách khỏi message handler để test trực tiếp được. */
export function runAiRequest(request: AiWorkerRequest): AiWorkerResponse {
  // 6-5: dùng profile hiệu chỉnh (blunderRate) — KHÔNG phải minimax thuần.
  // Giữ chữ ký request 6-3: khi caller truyền depth/maxNodes/candidateLimit,
  // tạo profile riêng phủ lên AI_CALIBRATION để test cũ vẫn đúng.
  const base = AI_CALIBRATION
  const profile = {
    depth: request.depth ?? base.depth,
    maxNodes: request.maxNodes ?? base.maxNodes,
    candidateLimit: request.candidateLimit ?? base.candidateLimit,
    blunderRate: base.blunderRate,
  }
  const result = calibratedMove(request.state, {
    ruleset: request.ruleset,
    profile,
    rng: mulberry32(request.rngSeed ?? 1),
  })
  return { id: request.id, move: result.move, nodes: result.nodes }
}

// Chỉ đăng ký listener khi thực sự chạy trong worker thread (parentPort ≠ null).
// Nhờ vậy file này import được từ unit test mà không cần thread.
if (parentPort !== null) {
  parentPort.on('message', (request: AiWorkerRequest) => {
    try {
      parentPort?.postMessage(runAiRequest(request))
    } catch (err) {
      parentPort?.postMessage({
        id: request.id,
        move: null,
        nodes: 0,
        error: err instanceof Error ? err.message : String(err),
      })
    }
  })
}
