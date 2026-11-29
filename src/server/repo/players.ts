/**
 * Repo `players` — I3: chỉ file trong `server/repo/` được chạy SQL.
 *
 * ── Lazy create (D5) ───────────────────────────────────────────────────────
 * Middleware KHÔNG gọi repo này: mỗi page view là một write DB, vừa chậm vừa
 * tốn. Row chỉ được tạo khi route cần ghi (tạo phòng, đặt nước...).
 *
 * ── Anonymize, không xoá cứng (D6) ────────────────────────────────────────
 * `games` và `leaderboard_weekly` phải giữ lại cho đối thủ. Chỉ đánh dấu
 * `deleted_at`, xoá `consents`, xoá `display_name`.
 */

import type { Db } from '../db/types'

export interface PlayerRow {
  readonly id: string
  readonly display_name: string | null
  readonly created_at: Date | string
  readonly last_seen_at: Date | string
  readonly deleted_at: Date | string | null
}

/** Tạo row nếu chưa có; nếu có thì chỉ cập nhật `last_seen_at`. */
export async function ensurePlayer(db: Db, playerId: string): Promise<void> {
  await db.query(
    `INSERT INTO players (id) VALUES ($1)
     ON CONFLICT (id) DO UPDATE SET last_seen_at = now()
     WHERE players.deleted_at IS NULL`,
    [playerId],
  )
}

/**
 * Tìm player còn active. Dùng cho `POST /api/session/restore` — hint từ
 * localStorage chỉ được tin nếu row tồn tại VÀ chưa bị anonymize.
 */
export async function findActivePlayer(db: Db, playerId: string): Promise<PlayerRow | null> {
  const result = await db.query<PlayerRow>(
    'SELECT id, display_name, created_at, last_seen_at, deleted_at FROM players WHERE id = $1 AND deleted_at IS NULL',
    [playerId],
  )
  return result.rows[0] ?? null
}

export interface AnonymizeResult {
  readonly gamesKept: number
  readonly consentsDeleted: boolean
}

/**
 * Xoá dữ liệu theo NFR-S6 (< 24h). Trả về số ván được GIỮ LẠI để endpoint
 * có thể khẳng hợp với client rằng lịch sử đối thủ không mất.
 */
export async function anonymizePlayer(db: Db, playerId: string): Promise<AnonymizeResult> {
  return db.transaction(async (tx) => {
    // Phải có RETURNING: PGlite (và pg) trả `rows: []` cho UPDATE không RETURNING.
    // Dùng rows.length để detect no-op ⇒ không RETURNING là luôn tưởng là no-op.
    const updated = await tx.query<{ id: string }>(
      `UPDATE players
          SET deleted_at = now(), display_name = NULL
        WHERE id = $1 AND deleted_at IS NULL
        RETURNING id`,
      [playerId],
    )
    if (updated.rows.length === 0) {
      return { gamesKept: 0, consentsDeleted: false }
    }
    await tx.query('DELETE FROM consents WHERE player_id = $1', [playerId])
    // P1: tiến độ/streak cũng là dữ liệu cá nhân — xoá cùng transaction.
    await tx.query('DELETE FROM daily_puzzle_progress WHERE player_id = $1', [playerId])
    await tx.query('DELETE FROM daily_streaks WHERE player_id = $1', [playerId])
    await tx.query('DELETE FROM suspicious_activity WHERE player_id = $1', [playerId])
    const games = await tx.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM games WHERE black_player = $1 OR white_player = $1',
      [playerId],
    )
    return { gamesKept: games.rows[0]?.count ?? 0, consentsDeleted: true }
  })
}
