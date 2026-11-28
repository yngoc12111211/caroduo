/**
 * Repo danh sách ván đang dở — I3: SQL chỉ ở `server/repo/`.
 * SELECT-only: trang chủ KHÔNG ghi DB, không ensurePlayer (3-1 D5).
 */

import type { Db } from '../db/types'
import { isStale, turnOf } from '../../shared/game-list'
import type { Player } from '../../shared/types'

export const MAX_DASHBOARD_GAMES = 20

interface OngoingRow {
  id: string
  code: string
  black_player: string | null
  white_player: string | null
  move_count: number
  started_at: Date | string
  rule_set: string
  board_size: number
  is_ai: boolean
}

export interface OngoingGameView {
  readonly id: string
  readonly code: string
  readonly href: string
  readonly yourColor: Player | null
  readonly opponentColor: Player | null
  readonly turn: Player
  readonly yourTurn: boolean
  readonly stale: boolean
  readonly ruleSet: string
  readonly boardSize: number
  /** Ván AI (6-4) — UI gắn nhãn "vs AI", không tính xếp hạng. */
  readonly isAi: boolean
}

/**
 * Tìm ván đang chơi của player. Chỉ lấy room còn active — Link `/r/<code>`
 * của 3-3 sẽ trả "expired" nếu room đã đóng, nên không hiện ở đây (D6).
 */
export async function findOngoingGames(
  db: Db,
  playerId: string,
  now: Date = new Date(),
): Promise<OngoingGameView[]> {
  const { rows } = await db.query<OngoingRow>(
    `SELECT g.id, r.code, g.black_player, g.white_player, g.move_count,
            g.started_at, g.rule_set, g.board_size, g.is_ai
       FROM games g
       JOIN rooms r ON r.id = g.room_id
      WHERE g.status = 'playing'
        AND r.status IN ('waiting', 'playing')
        AND (g.black_player = $1 OR g.white_player = $1)
      ORDER BY g.started_at DESC
      LIMIT $2`,
    [playerId, MAX_DASHBOARD_GAMES],
  )

  return rows.map((row): OngoingGameView => {
    const yourColor: Player | null =
      row.black_player === playerId ? 'black' : row.white_player === playerId ? 'white' : null
    const turn = turnOf(row.move_count)
    const startedAt = row.started_at instanceof Date ? row.started_at : new Date(row.started_at)
    return {
      id: row.id,
      code: row.code,
      href: `/r/${row.code}`,
      yourColor,
      opponentColor: yourColor === null ? null : yourColor === 'black' ? 'white' : 'black',
      turn,
      yourTurn: yourColor !== null && yourColor === turn,
      stale: isStale(startedAt, now),
      ruleSet: row.rule_set,
      boardSize: row.board_size,
      isAi: row.is_ai === true,
    }
  })
}
