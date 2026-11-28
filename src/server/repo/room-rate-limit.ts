/**
 * Repo rate limit tạo phòng — I3: SQL chỉ ở `server/repo/`.
 * SELECT-only: request bị chặn KHÔNG tạo row `players` hay `rooms` (D4).
 */

import type { Db } from '../db/types'
import { ROOM_RATE_LIMIT, ROOM_RATE_WINDOW_MS } from '../../shared/rate-limit'

export interface RoomRateStatus {
  /** Số phòng ID này đã tạo trong cửa sổ 1 giờ. */
  readonly count: number
  /** Phòng cũ nhất trong cửa sổ — để tính `Retry-After` chính xác. */
  readonly oldestAt: Date | null
  /** count >= LIMIT ⇒ chặn phòng tiếp theo. */
  readonly limited: boolean
}

/**
 * Đếm phòng theo creator trong cửa sổ trượt 1 giờ.
 * Dùng `now()` của DB thay vì đồng hồ Node — mọi instance cùng một mốc thời gian.
 */
export async function roomRateStatus(db: Db, playerId: string): Promise<RoomRateStatus> {
  const { rows } = await db.query<{ count: number; oldest_at: Date | string | null }>(
    `SELECT count(*)::int AS count, min(created_at) AS oldest_at
       FROM rooms
      WHERE created_by = $1
        AND created_at >= now() - ($2 * interval '1 millisecond')`,
    [playerId, ROOM_RATE_WINDOW_MS],
  )
  const count = rows[0]?.count ?? 0
  const raw = rows[0]?.oldest_at ?? null
  const oldestAt = raw === null ? null : raw instanceof Date ? raw : new Date(raw)
  return { count, oldestAt, limited: count >= ROOM_RATE_LIMIT }
}
