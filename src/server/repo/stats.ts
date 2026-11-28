/**
 * Thống kê người chơi — story 6-4. NGUỒN SỰ THẬT DUY NHẤT cho số liệu tính điểm.
 *
 * ── Vì sao tách riêng file này ─────────────────────────────────────────────
 * Leaderboard tuần (7-1) và WCM (7-2) chưa tồn tại, nhưng F-11 AC2/AC3 yêu cầu
 * ván AI KHÔNG được tính vào cả hai. Nếu mỗi story tự viết `WHERE is_ai = false`
 * thì có ngày một chỗ quên. Ở đây gom hằng `AI_EXCLUDED` + 2 hàm đọc, và 7-1/7-2
 * BẮT BUỘC import từ đây.
 *
 * I3: SQL chỉ ở `server/repo/`. SELECT-only — không ghi DB.
 */

import type { Db } from '../db/types'
import type { Player } from '../../shared/types'

/** Mệnh đề WHERE loại ván AI — dùng CHUNG cho mọi truy vấn xếp hạng/WCM. */
export const AI_EXCLUDED = 'is_ai = false'

export interface PlayerRecord {
  readonly wins: number
  readonly losses: number
  readonly draws: number
}

/**
 * Thành tích của player, CHỈ ván người-với-người (F-11 AC2/AC3).
 * Ván AI bị loại hoàn toàn — thắng AI không bao giờ tăng `wins`.
 */
export async function playerRecord(db: Db, playerId: string): Promise<PlayerRecord> {
  const { rows } = await db.query<{ wins: number; losses: number; draws: number }>(
    `SELECT
       count(*) FILTER (
         WHERE (status = 'black_win' AND black_player = $1)
            OR (status = 'white_win' AND white_player = $1)
       )::int AS wins,
       count(*) FILTER (
         WHERE (status = 'black_win' AND white_player = $1)
            OR (status = 'white_win' AND black_player = $1)
       )::int AS losses,
       count(*) FILTER (WHERE status = 'draw')::int AS draws
     FROM games
     WHERE ${AI_EXCLUDED}
       AND (black_player = $1 OR white_player = $1)`,
    [playerId],
  )
  const row = rows[0]
  return { wins: row?.wins ?? 0, losses: row?.losses ?? 0, draws: row?.draws ?? 0 }
}

export type GameResult = 'win' | 'loss' | 'draw'

export interface FinishedGameView {
  readonly id: string
  readonly code: string
  readonly href: string
  readonly isAi: boolean
  readonly yourColor: Player
  readonly result: GameResult
  readonly ruleSet: string
  readonly boardSize: number
  readonly finishedAtMs: number | null
}

interface FinishedRow {
  id: string
  code: string
  black_player: string | null
  white_player: string | null
  is_ai: boolean
  status: string
  rule_set: string
  board_size: number
  ended_at: Date | string | null
}

function resultFor(status: string, yourColor: Player): GameResult {
  if (status === 'draw') return 'draw'
  if (status === 'black_win') return yourColor === 'black' ? 'win' : 'loss'
  if (status === 'white_win') return yourColor === 'white' ? 'win' : 'loss'
  return 'draw'
}

/**
 * Ván ĐÃ KẾT THÚC của player — dùng cho lịch sử (có nhãn "vs AI").
 * KHÁC `playerRecord`: ở đây BAO GỒM ván AI (người chơi cần thấy lịch sử đầy
 * đủ), nhưng mỗi dòng có `isAi` để UI gắn nhãn và người đọc biết ván nào
 * không tính xếp hạng.
 */
export async function finishedGames(
  db: Db,
  playerId: string,
  limit = 30,
): Promise<FinishedGameView[]> {
  const { rows } = await db.query<FinishedRow>(
    `SELECT g.id, r.code, g.black_player, g.white_player, g.is_ai, g.status,
            g.rule_set, g.board_size, g.ended_at
       FROM games g
       JOIN rooms r ON r.id = g.room_id
      WHERE g.status IN ('black_win', 'white_win', 'draw', 'abandoned')
        AND (g.black_player = $1 OR g.white_player = $1)
      ORDER BY g.ended_at DESC NULLS LAST, g.started_at DESC
      LIMIT $2`,
    [playerId, limit],
  )

  return rows.map((row): FinishedGameView => {
    const yourColor: Player = row.black_player === playerId ? 'black' : 'white'
    const endedAt = row.ended_at === null
      ? null
      : row.ended_at instanceof Date ? row.ended_at.getTime() : new Date(row.ended_at).getTime()
    return {
      id: row.id,
      code: row.code,
      href: `/r/${row.code}`,
      isAi: row.is_ai === true,
      yourColor,
      result: resultFor(row.status, yourColor),
      ruleSet: row.rule_set,
      boardSize: row.board_size,
      finishedAtMs: endedAt,
    }
  })
}
