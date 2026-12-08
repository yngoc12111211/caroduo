/**
 * Reward session cho SSV — SQL CHỈ ở đây (I3).
 *
 * Session ≠ token. Session do client xin TRƯỚC khi xem ad; chỉ khi callback
 * SSV hợp lệ tới thì `completeSsvSession` MỚI cấp reward.
 *
 * ── Token KHÔNG lưu plaintext (migration 010) ────────────────────────────────
 * `ad_rewards` chỉ lưu SHA-256 của token. Nếu session cũng lưu token plaintext
 * thì DB leak ⇒ đổi được token thành hint. Vì vậy token được DERIVE:
 *   token = base64url(HMAC-SHA256(secret, `reward:${sessionId}`))
 * Server tính lại khi client hỏi `/api/ads/reward`; DB chỉ lưu `reward_issued`.
 */

import { createHash, createHmac, randomBytes } from 'node:crypto'

import type { Db } from '../db/types'
import { AD_DAILY_CAP, AD_SESSION_TTL_MS, TFAT_TEEN } from '../../shared/ads'

export interface OpenSessionResult {
  readonly sessionId: string
  readonly tfat: number
  readonly remaining: number
}

export interface CompleteSessionResult {
  readonly ok: boolean
  readonly token?: string | null
  readonly error?: 'not_found' | 'expired' | 'cap' | 'minor' | 'already_done'
}

/**
 * Derive token từ session id — deterministic, không lưu plaintext.
 * Domain separation `reward:` để không trùng mục đích với HMAC cookie.
 */
export function deriveRewardToken(sessionId: string, secret: string): string {
  return createHmac('sha256', secret).update(`reward:${sessionId}`).digest('base64url')
}

export async function openRewardSession(
  db: Db,
  playerId: string,
  isMinor: boolean,
): Promise<OpenSessionResult> {
  const sessionId = randomBytes(32).toString('base64url')
  await db.query(
    `INSERT INTO ad_reward_sessions (player_id, session_id, tfat)
     VALUES ($1, $2, $3)`,
    [playerId, sessionId, isMinor ? TFAT_TEEN : 0],
  )
  // Dọn session rác của chính player (bỏ ad giữa chừng) — không đụng reward.
  await db.query(
    `DELETE FROM ad_reward_sessions
      WHERE player_id = $1 AND completed_at IS NULL AND created_at < now() - ($2::int * interval '1 millisecond')`,
    [playerId, AD_SESSION_TTL_MS],
  )
  const used = await db.query<{ count: number }>(
    `SELECT count(*)::int AS count FROM ad_rewards
      WHERE player_id = $1 AND day = (now() AT TIME ZONE 'UTC')::date`,
    [playerId],
  )
  return {
    sessionId,
    tfat: isMinor ? TFAT_TEEN : 0,
    remaining: Math.max(0, AD_DAILY_CAP - (used.rows[0]?.count ?? 0)),
  }
}

/**
 * Đánh dấu session hoàn thành + cấp reward — nguyên tử trong 1 transaction.
 * `SELECT ... FOR UPDATE` trên session VÀ player đảm bảo:
 *   - retry của Google không cấp reward thứ hai;
 *   - nhiều session của cùng player không cùng vượt cap.
 * Nếu vượt cap/bị minor, session vẫn đánh dấu done (`reward_issued = false`)
 * để callback retry không thử lại — client KHÔNG nhận hint, KHÔNG bị phạt.
 */
export async function completeSsvSession(
  db: Db,
  sessionId: string,
  secret: string,
): Promise<CompleteSessionResult> {
  return db.transaction(async (tx) => {
    const found = await tx.query<{
      id: string
      player_id: string
      created_at: Date | string
      completed_at: Date | string | null
      reward_issued: boolean
    }>(
      `SELECT id, player_id, created_at, completed_at, reward_issued
         FROM ad_reward_sessions WHERE session_id = $1 FOR UPDATE`,
      [sessionId],
    )
    const row = found.rows[0]
    if (row === undefined) return { ok: false, error: 'not_found' as const }
    if (row.completed_at !== null) {
      return {
        ok: false,
        error: 'already_done' as const,
        token: row.reward_issued ? deriveRewardToken(sessionId, secret) : null,
      }
    }

    const createdAt =
      row.created_at instanceof Date ? row.created_at.getTime() : new Date(row.created_at).getTime()
    if (Date.now() - createdAt > AD_SESSION_TTL_MS) {
      return { ok: false, error: 'expired' as const }
    }

    // Khoá row player: nếu 2 session KHÁC NHAU của cùng 1 người được SSV callback
    // cùng lúc, không được cả hai cùng thấy "dưới cap" rồi phát 2 reward.
    await tx.query('SELECT id FROM players WHERE id = $1 FOR UPDATE', [row.player_id])

    const consent = await tx.query<{ is_minor: boolean | null }>(
      'SELECT is_minor FROM consents WHERE player_id = $1',
      [row.player_id],
    )
    if (consent.rows[0]?.is_minor === true) {
      await tx.query(
        'UPDATE ad_reward_sessions SET completed_at = now(), reward_issued = false WHERE id = $1',
        [row.id],
      )
      return { ok: false, error: 'minor' as const }
    }

    const used = await tx.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM ad_rewards
        WHERE player_id = $1 AND day = (now() AT TIME ZONE 'UTC')::date`,
      [row.player_id],
    )
    if ((used.rows[0]?.count ?? 0) >= AD_DAILY_CAP) {
      await tx.query(
        'UPDATE ad_reward_sessions SET completed_at = now(), reward_issued = false WHERE id = $1',
        [row.id],
      )
      return { ok: false, error: 'cap' as const }
    }

    const token = deriveRewardToken(sessionId, secret)
    await tx.query(
      `INSERT INTO ad_rewards (player_id, token_hash) VALUES ($1, $2)`,
      [row.player_id, hashForToken(token)],
    )
    await tx.query(
      'UPDATE ad_reward_sessions SET completed_at = now(), reward_issued = true WHERE id = $1',
      [row.id],
    )
    return { ok: true, token }
  })
}

/**
 * Client chỉ nhận token khi session đã xong và reward ĐÃ CẤP — không tin browser.
 * Token tính lại từ session id, không đọc plaintext từ DB.
 */
export async function tokenForSession(
  db: Db,
  playerId: string,
  sessionId: string,
  secret: string,
): Promise<string | null> {
  const { rows } = await db.query<{ reward_issued: boolean }>(
    `SELECT reward_issued FROM ad_reward_sessions
      WHERE session_id = $1 AND player_id = $2 AND completed_at IS NOT NULL`,
    [sessionId, playerId],
  )
  return rows[0]?.reward_issued === true ? deriveRewardToken(sessionId, secret) : null
}

/**
 * Người chơi đã khai < 18 tuổi chưa (NFR-C2 / AQ3).
 *
 * `/api/ads/session` cần biết để gắn TFAT=TEEN vào phiên SSV, nhưng bản cũ đọc
 * thẳng bảng `consents` trong route handler — vi phạm I3. Đây là cùng câu
 * SELECT đã có trong `completeSsvSession` ở file này và `issueReward`.
 */
export async function isMinorPlayer(db: Db, playerId: string): Promise<boolean> {
  const { rows } = await db.query<{ is_minor: boolean | null }>(
    'SELECT is_minor FROM consents WHERE player_id = $1',
    [playerId],
  )
  return rows[0]?.is_minor === true
}

/** Dọn session hết hạn toàn cục (không chỉ của 1 player) — dùng cho cron/health. */
export async function purgeExpiredSessions(db: Db): Promise<number> {
  const { rows } = await db.query<{ count: number }>(
    `WITH purged AS (
       DELETE FROM ad_reward_sessions
        WHERE completed_at IS NULL
          AND created_at < now() - ($1::int * interval '1 millisecond')
       RETURNING 1
     )
     SELECT count(*)::int AS count FROM purged`,
    [AD_SESSION_TTL_MS],
  )
  return rows[0]?.count ?? 0
}

// Trùng hashToken() trong ad-rewards — tách để repo session không import repo khác.
function hashForToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex')
}
