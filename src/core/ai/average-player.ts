/**
 * "Người chơi trung bình" mô phỏng — story 6-5 D2. Hàm thuần I2.
 *
 * ── Mô hình hành vi ────────────────────────────────────────────────────────
 * Người trung bình thấy nước thắng/chặn đơn giản nhưng không lúc nào cũng
 * chuẩn: thắng ngay ~95%, chặn ngay ~85%; còn lại xếp theo `evaluateMove`
 * (1-ply) rồi chọn top-3 với trọng số [0.65, 0.25, 0.10].
 *
 * KHÔNG tự đếm 5 — dùng engine để xác nhận thắng/chặn (tôn trọng luật VN:
 * 5 bị chặn 2 đầu không thắng). `rng` injectable ⇒ scrimmage tái lập được.
 *
 * ⚠️ Đây là đối thủ mô phỏng cho CI, KHÔNG phải người thật. Không thay thế
 * đo win rate sau launch — xem artifact 6-5.
 */

import { applyMoveForSpec } from '../rules/engine'
import { RULESETS, type ImplementedRulesetId } from '../rules/rulesets'
import { evaluateMove } from './evaluate'
import { otherPlayer, type GameState, type Player, type Position } from '../../shared/types'

export interface AveragePlayerOptions {
  readonly ruleset?: ImplementedRulesetId
  /** Xác suất lấy nước thắng ngay — mặc định 0.95. */
  readonly winAwareness?: number
  /** Xác suất chặn nước thắng của đối thủ — mặc định 0.85. */
  readonly blockAwareness?: number
}

function emptyCells(state: GameState): Position[] {
  const cells: Position[] = []
  for (let row = 0; row < state.boardSize; row += 1) {
    for (let col = 0; col < state.boardSize; col += 1) {
      if (state.board[row]?.[col] === null) cells.push({ row, col })
    }
  }
  return cells
}

function wouldWin(
  state: GameState,
  move: Position,
  player: Player,
  ruleset: ImplementedRulesetId,
): boolean {
  const simulated: GameState = { ...state, turn: player }
  const result = applyMoveForSpec(simulated, { ...move, player }, RULESETS[ruleset])
  return result.ok && result.outcome === 'win'
}

/** Trọng số top-3: nước tốt nhất vẫn hay bị chọn, nhưng không phải lúc nào. */
const TOP_WEIGHTS = [0.65, 0.25, 0.10] as const

export function averagePlayerMove(
  state: GameState,
  rng: () => number,
  options: AveragePlayerOptions = {},
): Position | null {
  if (state.status !== 'playing') return null
  const ruleset = options.ruleset ?? 'vn'
  const winAwareness = options.winAwareness ?? 0.95
  const blockAwareness = options.blockAwareness ?? 0.85
  const cells = emptyCells(state)
  if (cells.length === 0) return null

  const me = state.turn
  const opponent = otherPlayer(me)

  const winning = cells.filter((cell) => wouldWin(state, cell, me, ruleset))
  if (winning.length > 0 && rng() < winAwareness) {
    return winning[Math.floor(rng() * winning.length) % winning.length] ?? null
  }

  const blocking = cells.filter((cell) => wouldWin(state, cell, opponent, ruleset))
  if (blocking.length > 0 && rng() < blockAwareness) {
    return blocking[Math.floor(rng() * blocking.length) % blocking.length] ?? null
  }

  // 1-ply: điểm tấn mình + 0.6× điểm chặn đối thủ (người trung bình chặn yếu
  // hơn AI của ta — AI dùng 0.9 ở movePriority, xem evaluate.ts).
  const scored = cells.map((cell) => ({
    cell,
    score: evaluateMove(state.board, cell, me, state.boardSize)
      + 0.6 * evaluateMove(state.board, cell, opponent, state.boardSize)
      + rng() * 0.001,
  }))
  scored.sort((a, b) => b.score - a.score)
  const top = scored.slice(0, TOP_WEIGHTS.length)
  if (top.length === 0) return null

  const roll = rng()
  let cum = 0
  for (let i = 0; i < top.length; i += 1) {
    cum += TOP_WEIGHTS[i] ?? 0
    if (roll < cum) return top[i]?.cell ?? null
  }
  return top[top.length - 1]?.cell ?? null
}

/** Dùng với `playScrimmage` — tên để log rõ trong bảng kết quả. */
export function averagePolicy(
  seed: number,
  options: AveragePlayerOptions = {},
): { name: string; choose: (state: GameState) => Position | null } {
  // RNG PHẢI sống suốt ván — nếu tạo lại mỗi nước, dãy_random lặp lại từ đầu
  // và policy trở nên giả tạo (luôn chọn cùng 1 nước trong cùng thế giống hệt).
  const rng = seededRng(seed)
  return {
    name: 'avg',
    choose: (state) => averagePlayerMove(state, rng, options),
  }
}

/**
 * RNG tất định nhỏ (mulberry32) — trùng worker.ts nhưng copy sang core để giữ
 * I2 (core KHÔNG import server). Cùng seed ⇒ cùng dãy nước.
 */
export function seededRng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }
}
