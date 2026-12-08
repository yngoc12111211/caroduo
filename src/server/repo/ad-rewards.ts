/**
 * Reward token — story 7-5. SQL CHỈ ở đây (I3).
 *
 * ── Server là nguồn sự thật ────────────────────────────────────────────────
 * Client gửi `token` (random 32 byte do chính server sinh ở route reward),
 * repo chỉ lưu SHA-256 của nó. Token KHÔNG được lưu plain trong DB — nếu DB
 * leak, kẻ tấn công không đổi được token thành hint.
 *
 * ── Frequency cap chống race ───────────────────────────────────────────────
 * `issueReward` đếm SỐ TOKEN ĐÃ CẤP trong ngày rồi INSERT trong CÙNG transaction.
 * Hai request cùng lúc không cả hai vượt qua cap (không đếm rồi mới insert ở
 * hai connection rời nhau).
 */

import { createHash, randomBytes } from 'node:crypto'

import type { Db } from '../db/types'
import { AD_DAILY_CAP } from '../../shared/ads'

export type IssueRewardErrorCode = 'minor' | 'cap' | 'player_missing' | 'disabled'

export interface IssueRewardResult {
  readonly ok: boolean
  readonly token?: string
  readonly remaining?: number
  readonly error?: IssueRewardErrorCode
}

export interface RewardStatus {
  readonly remaining: number
  readonly cap: number
  readonly minor: boolean
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex')
}

/**
 * Cấp token mới. `enabled=false` (provider=none) ⇒ không cấp — production
 * mặc định như vậy cho tới khi AQ3 resolved. Không tạo row players ở đây:
 * caller đã `ensurePlayer` (lazy-create giống mọi write path khác).
 *
 * ── `disabled` ≠ `cap` (sửa 2026-12-08) ────────────────────────────────────
 * Bản cũ trả `error: 'cap'` khi provider tắt. Hai chuyện khác hẳn nhau: `cap`
 * là "hôm nay hết lượt, mai quay lại", `disabled` là "tính năng chưa bật".
 * Gộp làm một khiến caller không phân biệt được nên hiện thông báo nào, và
 * log trông như người chơi đã dùng hết quota trong khi thực tế chưa xem ad nào.
 */
export async function issueReward(
  db: Db,
  playerId: string,
  options: { readonly enabled: boolean; readonly token?: string },
): Promise<IssueRewardResult> {
  if (!options.enabled) return { ok: false, error: 'disabled' }

  return db.transaction(async (tx) => {
    // Khoá row player để mọi write reward của cùng 1 người đi TUẦN TỰ.
    // Nếu không, 2 transaction cùng đếm `used` rồi cùng INSERT ⇒ vượt cap 3.
    const player = await tx.query<{ deleted_at: Date | string | null }>(
      'SELECT deleted_at FROM players WHERE id = $1 FOR UPDATE',
      [playerId],
    )
    if (player.rows.length === 0 || player.rows[0]?.deleted_at !== null) {
      return { ok: false, error: 'player_missing' as const }
    }

    // NFR-C2: người khai báo < 18 chỉ dùng network tuân thủ chính sách trẻ em;
    // network chưa chọn ⇒ KHÔNG phát reward cho nhóm này.
    const consent = await tx.query<{ is_minor: boolean | null }>(
      'SELECT is_minor FROM consents WHERE player_id = $1',
      [playerId],
    )
    if (consent.rows[0]?.is_minor === true) {
      return { ok: false, error: 'minor' as const }
    }

    const used = await tx.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM ad_rewards
        WHERE player_id = $1 AND day = (now() AT TIME ZONE 'UTC')::date`,
      [playerId],
    )
    const issued = used.rows[0]?.count ?? 0
    if (issued >= AD_DAILY_CAP) {
      return { ok: false, error: 'cap' as const, remaining: 0 }
    }

    const token = options.token ?? randomToken()
    await tx.query(
      `INSERT INTO ad_rewards (player_id, token_hash) VALUES ($1, $2)`,
      [playerId, hashToken(token)],
    )
    return { ok: true, token, remaining: AD_DAILY_CAP - issued - 1 }
  })
}

/** Đổi token lấy quyền tạo hint cho một ván. Một token chỉ dùng được MỘT lần. */
export async function consumeReward(
  db: Db,
  playerId: string,
  token: string,
  gameId: string,
): Promise<boolean> {
  const { rows } = await db.query<{ id: string }>(
    `UPDATE ad_rewards
        SET consumed_at = now(), hint_for_game = $3
      WHERE token_hash = $1
        AND player_id = $2
        AND consumed_at IS NULL
        AND day = (now() AT TIME ZONE 'UTC')::date
      RETURNING id`,
    [hashToken(token), playerId, gameId],
  )
  return rows.length > 0
}

/** Số reward còn lại trong ngày — UI dùng để ẩn nút khi hết hạn (AC4). */
export async function rewardStatus(db: Db, playerId: string): Promise<RewardStatus> {
  const [used, consent] = await Promise.all([
    db.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM ad_rewards
        WHERE player_id = $1 AND day = (now() AT TIME ZONE 'UTC')::date`,
      [playerId],
    ),
    db.query<{ is_minor: boolean | null }>(
      'SELECT is_minor FROM consents WHERE player_id = $1',
      [playerId],
    ),
  ])
  const issued = used.rows[0]?.count ?? 0
  return {
    remaining: Math.max(0, AD_DAILY_CAP - issued),
    cap: AD_DAILY_CAP,
    minor: consent.rows[0]?.is_minor === true,
  }
}

/**
 * Số reward còn lại trong ngày — CHỈ phần đếm (sửa 2026-12-08).
 *
 * ── Vì sao tách khỏi `rewardStatus` ────────────────────────────────────────
 * `/api/ads/reward` (nhánh GAM) chỉ cần con số này để trả `remaining` cho
 * client, nhưng bản cũ tự viết `SELECT count(*) … FROM ad_rewards` ngay
 * trong route handler — vi phạm I3 ("SQL chỉ ở `server/repo/`"). Cùng câu
 * SQL đã tồn tại ở 3 nơi trong repo; thêm bản sao thứ tư ở route là chỗ dễ
 * trôi nhất (đổi cách tính `day` là quên một chỗ).
 */
export async function rewardRemaining(db: Db, playerId: string): Promise<number> {
  const { rows } = await db.query<{ count: number }>(
    `SELECT count(*)::int AS count FROM ad_rewards
      WHERE player_id = $1 AND day = (now() AT TIME ZONE 'UTC')::date`,
    [playerId],
  )
  return Math.max(0, AD_DAILY_CAP - (rows[0]?.count ?? 0))
}

function randomToken(): string {
  return randomBytes(32).toString('base64url')
}
