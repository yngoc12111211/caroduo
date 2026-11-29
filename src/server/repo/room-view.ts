/**
 * Chuyển row DB sang các dạng nhìn thấy được của phòng — thuần, không SQL.
 * Tách khỏi `room-lookup.ts` để test unit không cần PGlite (I3: repo vẫn là
 * nơi duy nhất chạy SQL; file này KHÔNG chạy SQL).
 */

import { replay } from '../../core/rules/engine'
import { isImplementedRuleset } from '../../core/rules/rulesets'
import type { RulesetId } from '../../core/rules/types'
import type { BoardSize, GameState } from '../../shared/types'
import { MoveLogCorruptError } from '../../core/rules/notation'

export interface RoomInfo {
  readonly id: string
  readonly code: string
  readonly mode: string
  readonly ruleSet: string
  readonly openingRule: string
  readonly boardSize: BoardSize
  readonly status: string
}

export interface GameInfo {
  readonly id: string
  readonly roomId: string | null
  readonly ruleSet: string
  readonly openingRule: string
  readonly boardSize: BoardSize
  readonly moveLog: string
  readonly status: string
}

export type RoomView =
  | { readonly kind: 'waiting'; readonly room: RoomInfo }
  | { readonly kind: 'playing'; readonly room: RoomInfo; readonly state: GameState }
  | {
      readonly kind: 'finished'
      readonly room: RoomInfo
      readonly state?: GameState
      /** Status TỪ DB (`games.status`) — nguồn sự thật cho kết quả. */
      readonly gameStatus?: string
    }
  | { readonly kind: 'not_found' }
  | { readonly kind: 'expired' }
  | { readonly kind: 'unsupported_rule'; readonly room: RoomInfo }
  | { readonly kind: 'corrupt_log'; readonly room: RoomInfo }

/**
 * Dựng `GameState` từ row. Gọi `replay` ở SERVER (I1) — client chỉ nhận state.
 * Trả `null` cho 2 trường hợp đặc biệt thay vì ném: rule chưa implement hoặc
 * log hỏng. Route sẽ biến thành banner tiếng Việt (F-04 AC3), không 500 trần.
 */
export function toGameState(game: GameInfo): GameState | 'unsupported_rule' | 'corrupt_log' {
  if (!isImplementedRuleset(game.ruleSet as RulesetId)) return 'unsupported_rule'
  if (game.openingRule !== 'none') return 'unsupported_rule'
  try {
    return replay(game.moveLog, game.ruleSet as Parameters<typeof replay>[1], game.boardSize)
  } catch (err) {
    if (err instanceof MoveLogCorruptError) return 'corrupt_log'
    throw err
  }
}

/** Quyết định view cuối cùng từ room + game đang chơi. Không đụng DB. */
export function viewFor(room: RoomInfo | null, game: GameInfo | null): RoomView {
  if (room === null) return { kind: 'not_found' }
  if (room.status === 'expired' || room.status === 'finished') return { kind: 'expired' }

  if (game !== null) {
    if (game.status === 'playing') {
      const state = toGameState(game)
      if (state === 'unsupported_rule') return { kind: 'unsupported_rule', room }
      if (state === 'corrupt_log') return { kind: 'corrupt_log', room }
      return { kind: 'playing', room, state }
    }
    // Ván đã kết thúc: vẫn dựng state để client hiện bàn cuối + kết quả.
    // Không có state ⇒ người đi nước quyết định không bao giờ thấy mình thắng.
    const finalState = toGameState(game)
    return typeof finalState === 'string'
      ? { kind: 'finished', room, gameStatus: game.status }
      : { kind: 'finished', room, state: finalState, gameStatus: game.status }
  }

  return { kind: 'waiting', room }
}
