/**
 * AI đối thủ mức "vừa" — entry point. HÀM THUẦN, I2: chỉ import shared +
 * core/rules + core/ai.
 *
 * ── Lịch sử ───────────────────────────────────────────────────────────────
 * 4-5: heuristic 3 tầng (thắng ngay → chặn → shapeScore).
 * 6-1: shapeScore tách thành `evaluate.ts` (threat classification dùng chung).
 * 6-2: bước 3 nâng lên minimax + alpha-beta (nhìn xa 1 nước hơn, tạo/chặn
 *      open_four từ open_three). Bước 1&2 GIỮ NGUYÊN — vẫn qua engine, vẫn
 *      đảm bảo ≥90% chặn/thắng ngay (F-12 AC3/AC4) bất kể cấu hình depth.
 *
 * `rng` injectable để phá tie + test deterministic. Không tin state client —
 * caller replay từ move_log server (4-1/4-2).
 */

import { replayForSpec } from '../rules/engine'
import { RULESETS } from '../rules/rulesets'
import type { ImplementedRulesetId } from '../rules/rulesets'
import { minimaxMove } from './minimax'
import type { BoardSize, GameState, Position } from '../../shared/types'

export interface ChooseMoveOptions {
  readonly state: GameState
  /** Luật hiện tại — mặc định 'vn'. */
  readonly ruleset?: ImplementedRulesetId
  /** RNG ∈ [0,1) để phá tie — injectable. */
  readonly rng?: () => number
  /** Độ sâu tìm kiếm — mặc định 2 (đủ cho AI mức "vừa", <800ms). */
  readonly depth?: number
  /** Hard-cap số node evaluate — bảo vệ NFR-P5 (<1s). */
  readonly maxNodes?: number
}

/**
 * Chọn nước đi cho `state.turn`. Trả `null` khi bàn đầy / ván kết thúc.
 *
 * Chỉ là lớp mỏng trên `minimaxMove`: giữ chữ ký 4-5 để repo/gateway không
 * phải đổi, đồng thời cho test inject `depth`/`maxNodes` khi cần đo.
 */
export function chooseMove(options: ChooseMoveOptions): Position | null {
  return minimaxMove(options.state, {
    ...(options.ruleset === undefined ? {} : { ruleset: options.ruleset }),
    ...(options.rng === undefined ? {} : { rng: options.rng }),
    ...(options.depth === undefined ? {} : { depth: options.depth }),
    ...(options.maxNodes === undefined ? {} : { maxNodes: options.maxNodes }),
  }).move
}

/** Tiện ích cho test/repo: replay log rồi chọn nước cho AI. */
export function chooseMoveForLog(
  moveLog: string,
  ruleset: ImplementedRulesetId,
  boardSize: BoardSize,
  rng?: () => number,
): Position | null {
  const state = replayForSpec(moveLog, RULESETS[ruleset], boardSize)
  return chooseMove({ state, ruleset, ...(rng === undefined ? {} : { rng }) })
}
