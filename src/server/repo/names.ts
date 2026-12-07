/**
 * Tên hiển thị — story 7-1 D2. I3: SQL chỉ ở repo.
 *
 * ── Không lộ UUID ───────────────────────────────────────────────────────
 * `players.display_name` đã có từ 001. Mặc định null ⇒ UI dùng
 * `displayNameOf` ("Người chơi Ẩn danh"). Không tự sinh tên từ UUID — kể cả
 * 4 số cuối cũng là một phần định danh, vi phạm NFR-S1 "không render UUID".
 */

import type { Db } from '../db/types'
import { ensurePlayer } from './players'

export const MAX_DISPLAY_NAME = 24

/** Trim + chặn ký tự điều khiển; trả null khi rỗng. */
export function normalizeDisplayName(raw: string): string | null {
  const cleaned = raw.replace(/[\u0000-\u001f\u007f]/g, '').trim()
  if (cleaned === '') return null
  return cleaned.slice(0, MAX_DISPLAY_NAME)
}

export async function setDisplayName(
  db: Db,
  playerId: string,
  raw: string,
): Promise<string | null> {
  const name = normalizeDisplayName(raw)
  // Middleware chỉ sinh UUID + cookie (lazy create) — người dùng có thể bấm
  // "đặt tên" NGAY khi vào trang, trước khi chơi ván nào. UPDATE không INSERT
  // ⇒ tên bị mất silently, rồi restore hint cũng 403 vì không có row players.
  await ensurePlayer(db, playerId)
  await db.query('UPDATE players SET display_name = $1 WHERE id = $2', [name, playerId])
  return name
}

export async function getDisplayName(db: Db, playerId: string): Promise<string | null> {
  // `deleted_at IS NULL` là bắt buộc: `anonymizePlayer` đã set `display_name`
  // = NULL, nhưng lọc ở đây giữ bất biến "row đã xoá không bao giờ trả dữ liệu"
  // kể cả khi ai đó ghi lại tên bằng đường khác (xem `ensurePlayer`).
  const { rows } = await db.query<{ display_name: string | null }>(
    'SELECT display_name FROM players WHERE id = $1 AND deleted_at IS NULL',
    [playerId],
  )
  return rows[0]?.display_name ?? null
}
