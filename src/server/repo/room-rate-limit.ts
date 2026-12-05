/**
 * Repo rate limit tạo phòng — I3: SQL chỉ ở `server/repo/`.
 * SELECT-only: request bị chặn KHÔNG tạo row `players` hay `rooms` (D4).
 *
 * ── Đếm theo NGUỒN, không đếm tổng (sửa 2026-12-04) ────────────────────────
 * Bản cũ đếm MỌI phòng của một ID và áp cùng ngưỡng 20 cho cả ba đường tạo
 * phòng. Hệ quả ngược chiều:
 *   (a) người chơi bấm "Chơi ngay"/"Chơi với AI" 25 lần/giờ bị chặn oan ở
 *       tính năng cốt lõi;
 *   (b) 20 ván AI đốt hết quota ⇒ không tạo được phòng mời bạn.
 * Nay `roomRateStatus(db, id, source)` đếm đúng một NHÓM nguồn, và `invite` có
 * ngưỡng 20 còn `ai`/`match` dùng chung `SYSTEM_ROOM_RATE_LIMIT` 120
 * (xem `shared/rate-limit.ts`).
 */

import type { Db } from '../db/types'
import {
  ROOM_RATE_LIMIT,
  ROOM_RATE_WINDOW_MS,
  SYSTEM_ROOM_RATE_LIMIT,
  SYSTEM_ROOM_SOURCES,
  type RoomSource,
} from '../../shared/rate-limit'

export interface RoomRateStatus {
  /** Số phòng của nguồn này ID đã tạo trong cửa sổ 1 giờ. */
  readonly count: number
  /** Phòng cũ nhất trong cửa sổ — để tính `Retry-After` chính xác. */
  readonly oldestAt: Date | null
  /** count >= ngưỡng của nguồn ⇒ chặn phòng tiếp theo. */
  readonly limited: boolean
  /** Ngưỡng đã áp — client cần biết để hiện đúng thông báo. */
  readonly limit: number
}

/** Ngưỡng theo nguồn: chỉ phòng mời bạn bị giới hạn 20/giờ. */
export function limitForSource(source: RoomSource): number {
  return source === 'invite' ? ROOM_RATE_LIMIT : SYSTEM_ROOM_RATE_LIMIT
}

/**
 * Đếm phòng theo (creator, NHÓM nguồn) trong cửa sổ trượt 1 giờ.
 *
 * `ai` + `match` dùng CHUNG một bộ đếm (xem `SYSTEM_ROOM_SOURCES`): nếu đếm
 * riêng, trần thật là 600 phòng/giờ/ID — bịt lỗ 20 lại mở lỗ 600.
 *
 * Dùng `now()` của DB thay vì đồng hồ Node — mọi instance cùng một mốc thời gian.
 */
export async function roomRateStatus(
  db: Db,
  playerId: string,
  source: RoomSource = 'invite',
): Promise<RoomRateStatus> {
  const limit = limitForSource(source)
  const sources = source === 'invite' ? [source] : [...SYSTEM_ROOM_SOURCES]
  const { rows } = await db.query<{ count: number; oldest_at: Date | string | null }>(
    `SELECT count(*)::int AS count, min(created_at) AS oldest_at
       FROM rooms
      WHERE created_by = $1
        AND created_via = ANY($3::text[])
        AND created_at >= now() - ($2 * interval '1 millisecond')`,
    [playerId, ROOM_RATE_WINDOW_MS, sources],
  )
  const count = rows[0]?.count ?? 0
  const raw = rows[0]?.oldest_at ?? null
  const oldestAt = raw === null ? null : raw instanceof Date ? raw : new Date(raw)
  return { count, oldestAt, limited: count >= limit, limit }
}
