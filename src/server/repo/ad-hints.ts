/**
 * Gợi ý nước đi đổi lấy reward — story 7-5. SQL CHỈ ở đây (I3).
 *
 * Hint CHỈ phát cho ván ĐÃ KẾT THÚC — lợi ích là "học lại nước nên đi",
 * không phải trợ giúp trong ván đang chơi (đối thủ không bị ảnh hưởng).
 * Không lộ UUID ra response: chỉ trả toạ độ A01..S19 dạng con người đọc được.
 */

import { chooseMoveForLog } from '../../core/ai/choose-move'
import type { ImplementedRulesetId } from '../../core/rules/rulesets'
import type { BoardSize, Position } from '../../shared/types'
import type { Db } from '../db/types'
import { currentRoomIdForCode } from './room-lookup'

export type HintErrorCode = 'not_found' | 'not_finished' | 'not_a_player' | 'no_move' | 'corrupt_log'

export interface HintResult {
  readonly ok: boolean
  readonly hint?: { readonly col: string; readonly row: number; readonly notation: string }
  readonly error?: HintErrorCode
}

interface FinishedGameRow {
  readonly id: string
  readonly rule_set: string
  readonly board_size: number
  readonly move_log: string
  readonly status: string
  readonly black_player: string | null
  readonly white_player: string | null
}

export async function hintForFinishedGame(
  db: Db,
  code: string,
  playerId?: string,
): Promise<{ readonly gameId: string; readonly result: HintResult } | null> {
  // Chọn ĐÚNG phòng đang mang mã này (mã có thể đã bị phòng mới dùng lại) —
  // xem `currentRoomIdForCode`. Join thẳng `r.code = $1` sẽ lấy ván của phòng
  // CŨ và gợi ý nước đi trên bàn của người khác.
  const roomId = await currentRoomIdForCode(db, code)
  if (roomId === null) return null
  const { rows } = await db.query<FinishedGameRow>(
    `SELECT g.id, g.rule_set, g.board_size, g.move_log, g.status,
            g.black_player, g.white_player
       FROM games g
      WHERE g.room_id = $1
      ORDER BY g.started_at DESC
      LIMIT 1`,
    [roomId],
  )
  const game = rows[0]
  if (game === undefined) return null
  if (
    playerId !== undefined &&
    game.black_player !== playerId &&
    game.white_player !== playerId
  ) {
    return { gameId: game.id, result: { ok: false, error: 'not_a_player' } }
  }
  if (game.status === 'playing' || game.status === 'abandoned') {
    return { gameId: game.id, result: { ok: false, error: 'not_finished' } }
  }

  // Replay từ move_log do SERVER lưu. Không tin bàn/phần log từ client.
  // Bỏ NƯỚC CUỐI: `chooseMove` trả null khi ván đã kết thúc. Gợi ý được tính
  // trên thế cờ NGAY TRƯỚC nước cuối — người chơi so sánh "nước mình đã đi"
  // với "nước nên đi", đúng mục đích học tập của F-16 AC1.
  const beforeLast = game.move_log.length >= 3 ? game.move_log.slice(0, -3) : ''
  let move: Position | null = null
  try {
    move = chooseMoveForLog(
      beforeLast,
      game.rule_set as ImplementedRulesetId,
      game.board_size as BoardSize,
    )
  } catch {
    return { gameId: game.id, result: { ok: false, error: 'corrupt_log' } }
  }
  if (move === null) return { gameId: game.id, result: { ok: false, error: 'no_move' } }

  const notation = `${String.fromCharCode(65 + move.col)}${String(move.row + 1).padStart(2, '0')}`
  return {
    gameId: game.id,
    result: { ok: true, hint: { col: String.fromCharCode(65 + move.col), row: move.row + 1, notation } },
  }
}
