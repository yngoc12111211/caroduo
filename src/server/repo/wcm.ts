/**
 * WCM — Weekly Completed Matches, north-star metric (story 7-2).
 *
 * ── Chỉ ván PvP ──────────────────────────────────────────────────────────
 * Dùng chung `AI_EXCLUDED` từ 6-4 ⇒ ván AI không bao giờ tăng WCM (F-11 AC2).
 * `weekStart` import từ leaderboard 7-1 ⇒ cùng định nghĩa tuần UTC.
 */

import type { Db } from '../db/types'
import { AI_EXCLUDED } from './stats'
import { weekStart } from './leaderboard'

/** `YYYY-MM-DD` theo UTC — không dùng timezone local. */
export function utcDay(at: Date = new Date()): string {
  return at.toISOString().slice(0, 10)
}

/**
 * Tăng WCM cho 1 ván đã kết thúc. Gọi từ gateway cạnh leaderboard.
 * Trả `false` khi game không tồn tại / là ván AI / chưa kết thúc.
 */
export async function recordWcm(
  db: Db,
  gameId: string,
  endedAt: Date = new Date(),
): Promise<boolean> {
  const { rows } = await db.query<{ id: string }>(
    `SELECT id FROM games
      WHERE id = $1 AND ${AI_EXCLUDED}
        AND status IN ('black_win', 'white_win', 'draw')`,
    [gameId],
  )
  if (rows[0] === undefined) return false

  await db.query(
    `INSERT INTO wcm_daily (day, matches) VALUES ($1, 1)
     ON CONFLICT (day) DO UPDATE SET matches = wcm_daily.matches + 1`,
    [utcDay(endedAt)],
  )
  return true
}

export async function wcmForDay(db: Db, day: string): Promise<number> {
  const { rows } = await db.query<{ matches: number }>(
    'SELECT matches FROM wcm_daily WHERE day = $1',
    [day],
  )
  return rows[0]?.matches ?? 0
}

/** Tổng WCM từ thứ Hai 00:00 UTC của tuần chứa `now` đến hôm nay. */
export async function wcmForWeek(db: Db, now: Date = new Date()): Promise<number> {
  const start = weekStart(now)
  const { rows } = await db.query<{ total: number }>(
    `SELECT COALESCE(sum(matches), 0)::int AS total
       FROM wcm_daily
      WHERE day >= $1 AND day <= $2`,
    [start, utcDay(now)],
  )
  return rows[0]?.total ?? 0
}

/** Cộng số ván trong 7 ngày tính từ `now` (không tính tương lai). */
export async function wcmLast7Days(db: Db, now: Date = new Date()): Promise<number> {
  const from = new Date(now.getTime() - 6 * 86_400_000)
  const { rows } = await db.query<{ total: number }>(
    `SELECT COALESCE(sum(matches), 0)::int AS total
       FROM wcm_daily
      WHERE day >= $1 AND day <= $2`,
    [utcDay(from), utcDay(now)],
  )
  return rows[0]?.total ?? 0
}

/**
 * WCM 7 ngày TRƯỚC đó — để so sánh tuần này vs tuần trước (NFR-O5).
 * Khoảng [now-13, now-7] — không chồng lấn với cửa sổ `wcmLast7Days`.
 */
export async function wcmPrevious7Days(db: Db, now: Date = new Date()): Promise<number> {
  const from = new Date(now.getTime() - 13 * 86_400_000)
  const to = new Date(now.getTime() - 7 * 86_400_000)
  const { rows } = await db.query<{ total: number }>(
    `SELECT COALESCE(sum(matches), 0)::int AS total
       FROM wcm_daily
      WHERE day >= $1 AND day <= $2`,
    [utcDay(from), utcDay(to)],
  )
  return rows[0]?.total ?? 0
}
