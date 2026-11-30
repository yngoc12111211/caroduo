/**
 * Leaderboard tuần — story 7-1. I3: SQL chỉ ở `server/repo/`.
 *
 * ── "Reset" thứ Hai UTC không cần xoá ────────────────────────────────────
 * Bảng `leaderboard_weekly` PK = (week_start, player_id). Tuần mới tự động
 * bắt đầu ở `week_start` khác ⇒ bảng cũ được GIỮ LẠI làm lịch sử (F-14 AC3).
 * Không có job DELETE — chỉ cần query đúng `weekStart(now)`.
 *
 * ── Ván AI bị loại ───────────────────────────────────────────────────────
 * `recordGameResult` chỉ được gọi từ gateway sau game_over PvP. Dùng chung
 * hằng `AI_EXCLUDED` từ 6-4 làm tài liệu/tài liệu tham chiếu; test khẳng định
 * ván AI không làm đổi bảng (AC4).
 */

import type { Db } from '../db/types'
import { AI_EXCLUDED } from './stats'
import type { Player } from '../../shared/types'

/** Thứ Hai 00:00 UTC của tuần chứa `now` — trả `YYYY-MM-DD`. */
export function weekStart(now: Date = new Date()): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const day = d.getUTCDay() // 0 = CN, 1 = T2, ..., 6 = T7
  const daysFromMonday = (day + 6) % 7
  d.setUTCDate(d.getUTCDate() - daysFromMonday)
  return d.toISOString().slice(0, 10)
}

export interface GameResultInput {
  readonly playerA: string
  readonly playerB: string
  /** 'black' | 'white' — ai là 'draw'. */
  readonly winner: Player | 'draw'
  readonly endedAt?: Date
}

/**
 * Ghi 1 ván PvP đã kết thúc vào bảng tuần. Idempotent theo transaction của
 * caller: mỗi ván được gọi đúng 1 lần từ gateway. `games` = số ván tham gia,
 * `wins` = số ván thắng — CHECK `wins <= games` trong schema.
 */
export async function recordGameResult(
  db: Db,
  input: GameResultInput,
): Promise<void> {
  const week = weekStart(input.endedAt ?? new Date())
  const winnerId = input.winner === 'draw'
    ? null
    : input.winner === 'black' ? input.playerA : input.playerB

  for (const playerId of [input.playerA, input.playerB]) {
    const wins = playerId === winnerId ? 1 : 0
    await db.query(
      `INSERT INTO leaderboard_weekly (week_start, player_id, wins, games)
       VALUES ($1, $2, $3, 1)
       ON CONFLICT (week_start, player_id)
       DO UPDATE SET wins = leaderboard_weekly.wins + EXCLUDED.wins,
                     games = leaderboard_weekly.games + 1`,
      [week, playerId, wins],
    )
  }
  // Invalidate cache để ván vừa xong hiện ngay; TTL 5 phút vẫn bảo vệ đọc burst.
  resetLeaderboardCache()
}

export interface LeaderboardEntry {
  readonly rank: number
  readonly playerId: string
  readonly displayName: string
  readonly wins: number
  readonly games: number
  readonly isYou: boolean
}

/** Tên mặc định — KHÔNG lộ UUID (kể cả 4 số cuối). */
export function displayNameOf(name: string | null): string {
  return name === null || name.trim() === '' ? 'Người chơi Ẩn danh' : name.trim()
}

const LEADERBOARD_CACHE_TTL_MS = 5 * 60 * 1000

interface LeaderboardCache {
  week: string
  atMs: number
  rows: Array<{ player_id: string; display_name: string | null; wins: number; games: number }>
}

let leaderboardCache: LeaderboardCache | null = null

/** Test helper — xóa cache giữa các case. */
export function resetLeaderboardCache(): void {
  leaderboardCache = null
}

export async function weeklyTop(
  db: Db,
  now: Date = new Date(),
  limit = 50,
  viewerId?: string,
): Promise<LeaderboardEntry[]> {
  const week = weekStart(now)
  const nowMs = now.getTime()
  if (
    leaderboardCache === null ||
    leaderboardCache.week !== week ||
    nowMs - leaderboardCache.atMs > LEADERBOARD_CACHE_TTL_MS
  ) {
    const { rows } = await db.query<{
      player_id: string
      display_name: string | null
      wins: number
      games: number
    }>(
      `SELECT l.player_id, p.display_name, l.wins, l.games
         FROM leaderboard_weekly l
         JOIN players p ON p.id = l.player_id
        WHERE l.week_start = $1
        ORDER BY l.wins DESC, l.games ASC, l.player_id ASC
        LIMIT 50`,
      [week],
    )
    leaderboardCache = { week, atMs: nowMs, rows }
  }

  return leaderboardCache.rows.slice(0, limit).map((row, idx) => ({
    rank: idx + 1,
    playerId: row.player_id,
    displayName: displayNameOf(row.display_name),
    wins: row.wins,
    games: row.games,
    isYou: row.player_id === viewerId,
  }))
}

export interface MyRank {
  readonly rank: number
  readonly wins: number
  readonly games: number
  readonly gapToTop: number
  readonly inTop: boolean
}

/**
 * Thứ hạng của người xem trong tuần hiện tại. Dùng CTE xếp hạng dengan cùng
 * tiêu chí `weeklyTop` để rank khớp chính xác (không đếm thủ công).
 */
export async function myRank(
  db: Db,
  playerId: string,
  now: Date = new Date(),
): Promise<MyRank | null> {
  const week = weekStart(now)
  const { rows } = await db.query<{
    rank: number
    wins: number
    games: number
    gap: number
  }>(
    `WITH ranked AS (
       SELECT player_id, wins, games,
              row_number() OVER (
                ORDER BY wins DESC, games ASC, player_id ASC
              ) AS rank
         FROM leaderboard_weekly
        WHERE week_start = $1
     ),
     top_row AS (
       SELECT wins FROM ranked WHERE rank = 50
     )
     SELECT r.rank, r.wins, r.games,
            COALESCE((SELECT wins FROM top_row), 0) - r.wins AS gap
       FROM ranked r
      WHERE r.player_id = $2`,
    [week, playerId],
  )
  const row = rows[0]
  if (row === undefined) return null
  return {
    rank: row.rank,
    wins: row.wins,
    games: row.games,
    gapToTop: Math.max(0, row.gap),
    inTop: row.rank <= 50,
  }
}

/**
 * Ghi leaderboard cho một ván ĐÃ kết thúc trong DB — dùng từ gateway sau
 * broadcast `game_over`. Tự đọc 2 player từ `games` và BỎ QUA ván AI
 * (`is_ai = true`, F-14 AC4 / F-11 AC2). Trả `false` khi bỏ qua.
 */
export async function recordLeaderboardForGame(
  db: Db,
  gameId: string,
  winner: 'black' | 'white' | 'draw',
  endedAt: Date = new Date(),
): Promise<boolean> {
  // Dùng AI_EXCLUDED làm điều kiện SQL — một vế bảo vệ dù caller nhầm.
  const { rows } = await db.query<{
    black_player: string | null
    white_player: string | null
  }>(
    `SELECT black_player, white_player
       FROM games
      WHERE id = $1 AND ${AI_EXCLUDED}
        AND status IN ('black_win', 'white_win', 'draw')`,
    [gameId],
  )
  const row = rows[0]
  if (row === undefined) return false
  if (row.black_player === null || row.white_player === null) return false

  await recordGameResult(db, {
    playerA: row.black_player,
    playerB: row.white_player,
    winner,
    endedAt,
  })
  return true
}

/**
 * Hằng được export để test khẳng định hợp đồng "ván AI KHÔNG tính leaderboard"
 * — không dùng trong query (vì gateway đã lọc trước khi gọi record).
 */
export const AI_NOT_COUNTED = AI_EXCLUDED
