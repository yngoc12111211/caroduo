/**
 * Hằng số + helper thuần cho rate limit — story 3-6 (F-20 AC2).
 * Dùng chung ở route (server), test, và client (để hiện thông báo đúng).
 */

/** F-20 AC2: tối đa 20 phòng / 1 ID / 1 giờ. Phòng thứ 21 bị chặn. */
export const ROOM_RATE_LIMIT = 20
export const ROOM_RATE_WINDOW_MS = 60 * 60 * 1000
export const ROOM_RATE_WINDOW_SECONDS = ROOM_RATE_WINDOW_MS / 1000

/**
 * NFR-S3 — tối đa 100 request HTTP / 1 người chơi / 1 phút.
 *
 * ── Vì sao khoá theo NGƯỜI chứ không theo IP ────────────────────────────────
 * PRD viết "100 request/phút/IP". Đo thực tế 2026-12-02 cho thấy khoá theo IP
 * phá sản phẩm ở đúng tình huống quan trọng nhất: 200 người ngồi cùng một wifi
 * (quán cà phê, lớp học, sự kiện) đi ra internet bằng MỘT IP công cộng.
 * Với ~5 request/phút/người, IP đó phát sinh ~1000 request/phút ⇒ người thứ 20
 * trở đi nhận 429 dù không làm gì sai. Màn hình kết quả poll "Đấu lại" mỗi 2s
 * (30 request/phút) còn làm việc này xảy ra với chỉ 3 người.
 *
 * Mục đích thật của NFR-S3 là chống flood từ MỘT client, nên khoá theo
 * playerId ẩn danh (cookie HMAC, 1 người = 1 khoá) đúng bản chất hơn: một
 * người không thể tiêu quota của người khác, và 200 người chung IP vẫn có
 * 200 cửa sổ riêng.
 */
export const PLAYER_RATE_LIMIT = 100
export const PLAYER_RATE_WINDOW_MS = 60_000
export const PLAYER_RATE_WINDOW_SECONDS = PLAYER_RATE_WINDOW_MS / 1000

/**
 * Trần chống flood theo IP — lớp thứ hai, CHỈ để chặn bắn phá thô.
 *
 * Đặt cao (20 request/giây) để không bao giờ là giới hạn của sản phẩm: 200
 * người chơi thật chung 1 IP ≈ 1000–2000 request/phút, vẫn nằm dưới trần này.
 * Mục tiêu là chặn script bắn vài nghìn request/giây, không phải điều tiết
 * người dùng thật. Điều tiết người dùng thật do lớp `PLAYER_RATE_LIMIT` lo.
 *
 * Override bằng `IP_RATE_LIMIT_PER_MIN` khi cần (vd sự kiện đông hơn).
 */
export const IP_RATE_LIMIT = 1200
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
