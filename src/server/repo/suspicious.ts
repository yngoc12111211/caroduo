/**
 * F-20 AC4 — phát hiện pattern bất thường, CHỈ đánh dấu để review thủ công.
 * I3: SQL chỉ ở `server/repo/`. Không có hàm "ban" / không đụng leaderboard.
 *
 * Pattern: ≥20 ván thắng PvP liên tiếp (không thua/hòa) trong < 5 phút.
 *   - Bỏ ván AI (`AI_EXCLUDED`).
 *   - KHÔNG lọc theo `end_reason nữa (sửa 2026-12-16): trước đây chỉ nhận
 *     `end_reason = 'five'`, nên chuỗi thắng do đối thủ rời ván (claim sau
 *     60s / sweep 10 phút) hoàn toàn không bị soi. Kịch bản farm 2 cookie:
 *     mở nhiều phòng cùng lúc (trần 20 phòng/giờ/ID), cookie kia vào rồi đóng
 *     tab, sau 60s bấm "Nhận thắng" — 20 thắng trong ~2 phút, ván nào cũng
 *     `move_count = 0`. Hướng xử lý đã chọn: VẪN tính leaderboard (F-08 AC2,
 *     F-18 AC4) nhưng gắn cờ để operator review. 20 ván thắng trong 5 phút
 *     không có đường chơi thật nào tạo ra được.
 *   - Đếm trên `games` thật, không đếm streak RAM (restart mất).
 *   - Unique `(player_id, game_id)` ⇒ broadcast lại cũng chỉ có 1 cờ.
 */

import type { Db } from '../db/types'
import { AI_EXCLUDED } from './stats'

export const RAPID_WIN_STREAK_THRESHOLD = 20
export const RAPID_WIN_STREAK_WINDOW_MS = 300_000

export interface SuspiciousFlag {
  readonly gameId: string
  readonly playerId: string
  readonly winStreak: number
  readonly windowMs: number
}

/**
 * Kiểm VÀ ghi cờ cho ván vừa thắng. Gọi cạnh `recordLeaderboardForGame`.
 * Không tự ban — chỉ insert vào bảng `suspicious_activity` cho operator review.
 */
export async function flagSuspiciousWinStreak(
  db: Db,
  gameId: string,
  endedAt: Date = new Date(),
): Promise<readonly SuspiciousFlag[]> {
  const threshold = RAPID_WIN_STREAK_THRESHOLD
  const windowMs = RAPID_WIN_STREAK_WINDOW_MS
  const { rows } = await db.query<{
    black_player: string | null
    white_player: string | null
    status: string
  }>(
    `SELECT black_player, white_player, status
       FROM games WHERE id = $1 AND ${AI_EXCLUDED}`,
    [gameId],
  )
  const game = rows[0]
  if (game === undefined) return []
  const winnerId = game.status === 'black_win'
    ? game.black_player
    : game.status === 'white_win' ? game.white_player : null
  if (winnerId === null) return []

  // Chuỗi thắng LIÊN TIẾP: mọi ván gần đây trong khung phải là thắng. Nếu có
  // một ván thua/hòa nằm giữa thì streak = 0 (CTE `broken`).
  const since = new Date(endedAt.getTime() - windowMs)
  const streaks = await db.query<{ streak: number }>(
    `WITH recent AS (
       SELECT CASE WHEN (status = 'black_win' AND black_player = $1)
                     OR (status = 'white_win' AND white_player = $1)
                   THEN 1 ELSE 0 END AS won
         FROM games
        WHERE ${AI_EXCLUDED}
          AND (black_player = $1 OR white_player = $1)
          AND ended_at IS NOT NULL
          AND ended_at >= $2
          AND ended_at <= $3
        ORDER BY ended_at DESC, started_at DESC
     ),
     broken AS (SELECT count(*)::int AS n FROM recent WHERE won = 0)
     SELECT CASE WHEN (SELECT n FROM broken) > 0
                 THEN 0
                 ELSE (SELECT count(*)::int FROM recent)
            END AS streak`,
    [winnerId, since.toISOString(), endedAt.toISOString()],
  )
  const streak = streaks.rows[0]?.streak ?? 0
  if (streak < threshold) return []

  const inserted = await db.query<{ player_id: string }>(
    `INSERT INTO suspicious_activity (player_id, kind, game_id, win_streak, window_ms)
     VALUES ($1, 'rapid_win_streak', $2, $3, $4)
     ON CONFLICT (player_id, game_id) WHERE game_id IS NOT NULL DO NOTHING
     RETURNING player_id`,
    [winnerId, gameId, streak, windowMs],
  )
  if (inserted.rows.length === 0) return []
  return [{ gameId, playerId: winnerId, winStreak: streak, windowMs }]
}

/** Đọc cờ cho operator — KHÔNG render UUID ra API công khai. */
export async function recentSuspiciousFlags(
  db: Db,
  limit = 50,
): Promise<readonly SuspiciousFlag[]> {
  const { rows } = await db.query<{
    game_id: string | null
    player_id: string
    win_streak: number
    window_ms: number
  }>(
    `SELECT game_id, player_id, win_streak, window_ms
       FROM suspicious_activity ORDER BY created_at DESC LIMIT $1`,
    [limit],
  )
  return rows.flatMap((r): SuspiciousFlag[] =>
    r.game_id === null ? [] : [{
      gameId: r.game_id,
      playerId: r.player_id,
      winStreak: r.win_streak,
      windowMs: r.window_ms,
    }],
  )
}
