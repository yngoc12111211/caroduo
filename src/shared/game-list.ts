/**
 * Helpers thuần cho danh sách ván — dùng ở SSR trang chủ và test.
 * Không replay bàn, không DB (I1/I3).
 */

import type { Player } from './types'

export const STALE_AFTER_DAYS = 7
const DAY_MS = 24 * 60 * 60 * 1000

/** Ván có `move_count` nước ⇒ lượt tiếp theo. v1: opening='none', Đen đi trước. */
export function turnOf(moveCount: number): Player {
  return moveCount % 2 === 0 ? 'black' : 'white'
}

/** Ván cũ hơn 7 ngày ⇒ hiện badge "sắp hết hạn". */
export function isStale(startedAt: Date, now: Date): boolean {
  return now.getTime() - startedAt.getTime() >= STALE_AFTER_DAYS * DAY_MS
}
