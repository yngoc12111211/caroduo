/**
 * Hiệu chỉnh AI mức "vừa" — story 6-5 D3. Hàm thuần I2.
 *
 * ── Ý tưởng ───────────────────────────────────────────────────────────────
 * Minimax 6-2 chơi quá chắc (thắng >> 60% trước người mô phỏng). Để đưa win
 * rate vào dải 40–60% mà KHÔNG mất khả năng thắng/chặn ngay (F-12 AC3/AC4),
 * ta chỉ "blunder" có kiểm soát Ở NHỮNG NƯỚC KHÔNG PHẢI thắng/chặn ngay:
 * `minimaxMove` trả `nodes = 0` cho nước thắng/chặn ngay ⇒ giữ nguyên.
 * Với nước thường, lấy top-4 ứng viên theo `movePriority` rồi chọn nước kế
 * tiếp (index 1..3) theo xác suất `blunderRate`.
 *
 * `rng` injectable + seed ⇒ scrimmage tái lập được trong CI.
 *
 * ⚠️ Profile này hiệu chỉnh theo NGƯỜI MÔ PHỎNG, không phải người thật. Xem
 * artifact 6-5 — cần đo lại sau launch (7-x).
 */

import { applyMoveForSpec } from '../rules/engine'
import { RULESETS, type ImplementedRulesetId } from '../rules/rulesets'
import { seededRng } from './average-player'
import { candidateMoves, minimaxMove } from './minimax'
import { otherPlayer, type BoardSize, type GameState, type Position } from '../../shared/types'

export interface CalibrationProfile {
  readonly depth: number
  readonly candidateLimit: number
  readonly maxNodes: number
  /** Xác suất chọn nước KHÔNG phải nước tốt nhất (chỉ khi nodes > 0). */
  readonly blunderRate: number
}

/**
 * Profile đã tune qua scrimmage 6-5. `blunderRate` được chọn để win rate rơi
 * vào giữa dải [40%, 60%] — xem Dev Record artifact 6-5 cho số đo cụ thể.
 */
export const AI_CALIBRATION: CalibrationProfile = {
  depth: 2,
  candidateLimit: 10,
  maxNodes: 6_000,
  blunderRate: 0.32,
}

export interface CalibratedOptions {
  readonly ruleset?: ImplementedRulesetId
  readonly profile?: CalibrationProfile
  readonly rng?: () => number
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
  player: 'black' | 'white',
  ruleset: ImplementedRulesetId,
): boolean {
  const simulated: GameState = { ...state, turn: player }
  const result = applyMoveForSpec(simulated, { ...move, player }, RULESETS[ruleset])
  return result.ok && result.outcome === 'win'
}

export interface CalibratedResult {
  readonly move: Position | null
  readonly nodes: number
  /** true = đã cố tình chọn nước kém hơn nước minimax đề xuất. */
  readonly blundered: boolean
}

export function calibratedMove(
  state: GameState,
  options: CalibratedOptions = {},
): CalibratedResult {
  const ruleset = options.ruleset ?? 'vn'
  const profile = options.profile ?? AI_CALIBRATION
  const rng = options.rng ?? Math.random
  const base = minimaxMove(state, {
    ruleset,
    depth: profile.depth,
    candidateLimit: profile.candidateLimit,
    maxNodes: profile.maxNodes,
    rng,
  })

  if (base.move === null || base.nodes === 0) {
    // nodes=0 ⇒ nước thắng/chặn ngay (hoặc bàn trống) — KHÔNG blunder (AC4).
    return { move: base.move, nodes: base.nodes, blundered: false }
  }
  if (profile.blunderRate <= 0 || rng() >= profile.blunderRate) {
    return { move: base.move, nodes: base.nodes, blundered: false }
  }

  const me = state.turn
  const cells = emptyCells(state)
  const immediateWin = cells.some((cell) => wouldWin(state, cell, me, ruleset))
  const immediateBlock = cells.some((cell) =>
    wouldWin(state, cell, otherPlayer(me), ruleset))
  if (immediateWin || immediateBlock) {
    // Phòng vệ cuối: minimax trả nodes>0 nhưng vẫn có nước thắng/chặn ngay
    // (có thể do maxNodes cắt sớm) — không được blunder trong trường hợp này.
    return { move: base.move, nodes: base.nodes, blundered: false }
  }

  // Locate base.move trong top-4 để chọn nước kế tiếp. candidateMoves dùng
  // cùng orderedCandidates với minimax nên nước đầu tiên THƯỜNG là base.move.
  const candidates = candidateMoves(state.board, cells, me, state.boardSize, 4, rng)
  const alternatives = candidates.filter(
    (cell) => cell.row !== base.move?.row || cell.col !== base.move?.col,
  )
  if (alternatives.length === 0) {
    return { move: base.move, nodes: base.nodes, blundered: false }
  }
  const pick = alternatives[Math.floor(rng() * alternatives.length) % alternatives.length] ?? base.move
  return { move: pick, nodes: base.nodes, blundered: true }
}

/** Policy đưa vào `playScrimmage` — RNG sống suốt ván. */
export function aiPolicy(
  seed: number,
  options: Omit<CalibratedOptions, 'rng'> = {},
): { name: string; choose: (state: GameState) => Position | null } {
  const rng = seededRng(seed)
  return {
    name: 'ai',
    choose: (state) => calibratedMove(state, { ...options, rng }).move,
  }
}
