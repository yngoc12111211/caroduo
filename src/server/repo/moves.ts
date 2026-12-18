/**
 * Commit nước đi — story 4-2 D1. Nơi DUY NHẤT quyết định nước hợp lệ.
 *
 * ── Server authority (NFR-S1) ─────────────────────────────────────────────
 * Client chỉ gửi (col,row). Mọi thứ khác — lượt, ô trống, luật thắng, số nước,
 * định dạng log — do server suy từ DB + engine. Không tin state client.
 *
 * ── Concurrency (F-06 AC3) ────────────────────────────────────────────────
 * `UPDATE ... WHERE move_count = expected RETURNING` là atomic. Hai request cùng
 * lúc với cùng expected ⇒ chỉ một UPDATE thành công; bên kia trả MoveConflictError
 * và client reload snapshot. Không cần advisory lock.
 */

import type { Db } from '../db/types'
import {
  applyMoveForSpec,
  initialState,
  replayForSpec,
} from '../../core/rules/engine'
import { encodeMove, MoveLogCorruptError } from '../../core/rules/notation'
import { RULESETS, type ImplementedRulesetId } from '../../core/rules/rulesets'
import type { MoveRejection } from '../../core/rules/types'
import type { BoardSize, GameState, Outcome, Player } from '../../shared/types'
import { endReasonForStatus } from './end-reason'

export type MoveErrorCode =
  | 'MOVE_REJECTED'
  | 'MOVE_CONFLICT'
  | 'NOT_A_PLAYER'
  | 'GAME_NOT_STARTED'
  | 'GAME_OVER'
  | 'CORRUPT_LOG'

export interface MoveErrorInfo {
  readonly code: MoveErrorCode
  readonly reason?: MoveRejection
}

/** Lỗi đã được xử lý — gateway convert sang message `error`, KHÔNG 500. */
export class MoveError extends Error {
  readonly info: MoveErrorInfo
  constructor(info: MoveErrorInfo) {
    super(info.code)
    this.info = info
  }
}

export interface CommitMoveInput {
  readonly gameId: string
  readonly playerId: string
  readonly col: number
  readonly row: number
  /** Số nước client đang thấy — dùng để phát hiện concurrent move. */
  readonly expectedMoveCount: number
}

export interface CommitMoveResult {
  readonly moveNumber: number
  readonly player: Player
  readonly col: number
  readonly row: number
  readonly outcome: Outcome
  readonly status: string
  /**
   * State SAU nước đi (server đã replay + validate). Caller (gateway, REST
   * `/moves`) dùng lại thay vì gọi `buildRoomView` để replay toàn bộ `move_log`
   * lần thứ hai trên hot path (tối ưu 2026-12-18).
   */
  readonly state: GameState
}

interface GameRow {
  readonly id: string
  readonly room_id: string | null
  readonly rule_set: string
  readonly opening_rule: string
  readonly board_size: number
  readonly move_log: string
  readonly move_count: number
  readonly black_player: string | null
  readonly white_player: string | null
  readonly status: string
}

function statusForOutcome(outcome: Outcome, player: Player): string {
  if (outcome === 'draw') return 'draw'
  if (outcome === 'win') return player === 'black' ? 'black_win' : 'white_win'
  return 'playing'
}

export async function commitMove(db: Db, input: CommitMoveInput): Promise<CommitMoveResult> {
  const { rows } = await db.query<GameRow>(
    `SELECT id, room_id, rule_set, opening_rule, board_size, move_log, move_count,
            black_player, white_player, status
       FROM games WHERE id = $1 LIMIT 1`,
    [input.gameId],
  )
  const game = rows[0]
  if (game === undefined) throw new MoveError({ code: 'GAME_NOT_STARTED' })

  const yourColor: Player | null =
    game.black_player === input.playerId
      ? 'black'
      : game.white_player === input.playerId
        ? 'white'
        : null
  if (yourColor === null) throw new MoveError({ code: 'NOT_A_PLAYER' })
  if (game.status !== 'playing') throw new MoveError({ code: 'GAME_OVER' })

  const ruleset = game.rule_set as ImplementedRulesetId
  const spec = RULESETS[ruleset]
  if (spec === undefined) throw new MoveError({ code: 'MOVE_REJECTED', reason: 'game_over' })

  let state
  try {
    state = replayForSpec(game.move_log, spec, game.board_size as BoardSize)
  } catch (err) {
    if (err instanceof MoveLogCorruptError) throw new MoveError({ code: 'CORRUPT_LOG' })
    throw err
  }

  if (state.turn !== yourColor) {
    throw new MoveError({ code: 'MOVE_REJECTED', reason: 'not_your_turn' })
  }
  if (game.move_count !== input.expectedMoveCount || state.moves.length !== input.expectedMoveCount) {
    throw new MoveError({ code: 'MOVE_CONFLICT' })
  }

  const size = game.board_size as BoardSize
  const result = applyMoveForSpec(state, {
    col: input.col,
    row: input.row,
    player: yourColor,
  }, spec)
  if (!result.ok) throw new MoveError({ code: 'MOVE_REJECTED', reason: result.reason })

  const chunk = encodeMove({ col: input.col, row: input.row }, size)
  const status = statusForOutcome(result.outcome, yourColor)
  const moveNumber = input.expectedMoveCount + 1

  // `end_reason` PHẢI được ghi cùng `status`. Trước 2026-12-03 câu UPDATE này
  // chỉ set status ⇒ cột end_reason luôn NULL cho mọi ván thắng bằng 5 quân.
  // Hệ quả đo được: `flagSuspiciousWinStreak` lọc `end_reason = 'five'` nên
  // F-20 AC4 không bao giờ chạy (im lặng, vì cột cho phép NULL nên DB không chặn).
  const endReason = endReasonForStatus(status)
  const updated = await db.query<{ id: string }>(
    `UPDATE games
        SET move_log = move_log || $2,
            move_count = move_count + 1,
            status = $3,
            end_reason = CASE WHEN $5::text IS NULL THEN end_reason ELSE $5::text END,
            last_move_at = now(),
            ended_at = CASE WHEN $3 IN ('black_win','white_win','draw') THEN now() ELSE NULL END
      WHERE id = $1 AND status = 'playing' AND move_count = $4
      RETURNING id`,
    [input.gameId, chunk, status, input.expectedMoveCount, endReason],
  )
  if (updated.rows.length === 0) throw new MoveError({ code: 'MOVE_CONFLICT' })

  return {
    moveNumber,
    player: yourColor,
    col: input.col,
    row: input.row,
    outcome: result.outcome,
    status,
    state: result.state,
  }
}

/** Lấy game đang chơi của phòng — gateway cần gameId để commit move. */
export async function findPlayingGameForRoom(
  db: Db,
  roomId: string,
): Promise<string | null> {
  const { rows } = await db.query<{ id: string }>(
    `SELECT id FROM games
      WHERE room_id = $1 AND status = 'playing'
      ORDER BY started_at DESC LIMIT 1`,
    [roomId],
  )
  return rows[0]?.id ?? null
}

/** Re-export để gateway/type dùng chung (tránh import sâu core). */
export { initialState }
