/**
 * Hằng số + helper thuần cho rate limit — story 3-6 (F-20 AC2).
 * Dùng chung ở route (server), test, và client (để hiện thông báo đúng).
 */

/** F-20 AC2: tối đa 20 phòng / 1 ID / 1 giờ. Phòng thứ 21 bị chặn. */
export const ROOM_RATE_LIMIT = 20
export const ROOM_RATE_WINDOW_MS = 60 * 60 * 1000
export const ROOM_RATE_WINDOW_SECONDS = ROOM_RATE_WINDOW_MS / 1000

/** NFR-S3: tối đa 100 request HTTP / 1 IP / 1 phút. */
export const IP_RATE_LIMIT = 100
export const IP_RATE_WINDOW_MS = 60_000
export const IP_RATE_WINDOW_SECONDS = IP_RATE_WINDOW_MS / 1000

/**
 * Số giây phải đợi cho đến khi phòng cũ nhất rơi ra khỏi cửa sổ.
 * Làm tròn LÊN (Math.ceil) để client không retry sớm rồi lại dính 429.
 * Tối thiểu 1 giây — `Retry-After: 0` vô nghĩa với HTTP client.
 */
export function retryAfterSeconds(oldestAt: Date, now: Date = new Date()): number {
  const remainingMs = ROOM_RATE_WINDOW_MS - (now.getTime() - oldestAt.getTime())
  if (remainingMs <= 0) return 1
  // oldestAt trong tương lai (clock skew) ⇒ coi như vừa tạo, đợi đủ cửa sổ.
  if (remainingMs > ROOM_RATE_WINDOW_MS) return ROOM_RATE_WINDOW_SECONDS
  return Math.max(1, Math.ceil(remainingMs / 1000))
}
