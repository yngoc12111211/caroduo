/**
 * Scrimmage — story 6-5 D1. Chạy một ván giữa 2 policy qua ENGINE, thuần I2.
 *
 * ── Vì sao không tự apply quân ──────────────────────────────────────────────
 * Engine là nguồn sự thật luật (NFR-S1). Nếu benchmark tự đặt quân và tự đếm
 * 5, nó có thể báo AI thắng ở thế bị chặn 2 đầu (luật VN) ⇒ sai cả dải 40–60%.
 * Ở đây mọi nước đều qua `applyMoveForSpec`, outcome cũng lấy từ engine.
 *
 * Policy là hàm thuần `choose(state)` nhận state ĐÃ đúng turn. Không mutate
 * state — scrimmage tạo state mới mỗi nước.
 */

import { applyMoveForSpec, initialState } from '../rules/engine'
import { RULESETS, type ImplementedRulesetId } from '../rules/rulesets'
import type { BoardSize, GameState, Player, Position } from '../../shared/types'

export type ScrimmageWinner = Player | 'draw' | 'unfinished'

export interface Policy {
  readonly name: string
  readonly choose: (state: GameState) => Position | null
}

export interface ScrimmageResult {
  readonly winner: ScrimmageWinner
  readonly plies: number
  readonly finalState: GameState
}

export interface ScrimmageOptions {
  readonly ruleset?: ImplementedRulesetId
  readonly boardSize?: BoardSize
  readonly maxPlies?: number
  /** Ai đi trước (mặc định 'black' — R7). */
  readonly firstPlayer?: Player
}

/** Chạy 1 ván. `unfinished` khi hết `maxPlies` mà chưa có bên thắng. */
export function playScrimmage(
  black: Policy,
  white: Policy,
  options: ScrimmageOptions = {},
): ScrimmageResult {
  const ruleset = options.ruleset ?? 'vn'
  const boardSize = options.boardSize ?? 15
  const maxPlies = options.maxPlies ?? boardSize * boardSize
  const spec = RULESETS[ruleset]

  let state: GameState = initialState(boardSize)
  if (options.firstPlayer === 'white') state = { ...state, turn: 'white' }

  let plies = 0
  while (state.status === 'playing' && plies < maxPlies) {
    const player = state.turn === 'black' ? black : white
    const move = player.choose(state)
    if (move === null) break
    const result = applyMoveForSpec(state, { ...move, player: state.turn }, spec)
    if (!result.ok) break // policy trả nước không hợp lệ ⇒ coi như bỏ cuộc
    state = result.state
    plies += 1
  }

  const winner: ScrimmageWinner =
    state.status === 'black_win' ? 'black'
      : state.status === 'white_win' ? 'white'
        : state.status === 'draw' ? 'draw'
          : 'unfinished'

  return { winner, plies, finalState: state }
}
