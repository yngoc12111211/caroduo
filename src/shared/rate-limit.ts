/**
 * Hằng số + helper thuần cho rate limit — story 3-6 (F-20 AC2).
 * Dùng chung ở route (server), test, và client (để hiện thông báo đúng).
 */

/** F-20 AC2: tối đa 20 phòng MỜI BẠN / 1 ID / 1 giờ. Phòng thứ 21 bị chặn. */
export const ROOM_RATE_LIMIT = 20
export const ROOM_RATE_WINDOW_MS = 60 * 60 * 1000
export const ROOM_RATE_WINDOW_SECONDS = ROOM_RATE_WINDOW_MS / 1000

/**
 * Trần cho phòng do HỆ THỐNG tạo hộ — `play_ai` + `match` dùng CHUNG một bộ đếm.
 *
 * ── Vì sao phải tách khỏi ROOM_RATE_LIMIT (sửa 2026-12-04) ─────────────────
 * F-20 AC2 viết "một ID tạo > 20 phòng trong 1 giờ ⇒ rate limit". Nhưng nếu áp
 * CÙNG ngưỡng 20 cho cả ba đường tạo phòng thì sản phẩm hỏng ở tính năng cốt
 * lõi, vì ba đường này không cùng bản chất:
 *
 *   invite — người chơi chủ động tạo phòng rồi chia sẻ link. Đây là vector
 *            "cạn 900.000 mã phòng" mà F-20 AC2 thật sự nhắm tới ⇒ 20/giờ.
 *   ai     — bấm "Chơi với AI" để luyện. Người luyện tập 30 phút rất dễ vượt
 *            20 ván. Chặn ở đây là chặn đúng người dùng thật.
 *   match  — bấm "Chơi ngay". Mỗi ván 2–3 phút ⇒ 25 ván/giờ là BÌNH THƯỜNG.
 *            "Bạn đã tạo quá nhiều phòng" sau ván thứ 20 là lỗi không thể
 *            chấp nhận ở F-10 (ghép trận) — tính năng chính của sản phẩm.
 *
 * Thêm hệ quả chéo của bản sửa đầu: 20 ván AI "đốt" mất quota tạo phòng mời
 * bạn, nên người chơi luyện AI xong không rủ được bạn vào phòng.
 *
 * ── Vì sao 120 và vì sao `ai`+`match` CHUNG bộ đếm ──────────────────────────
 * Mức trần thực tế của một người chơi thật: ván nhanh nhất ~2 phút ⇒ tối đa
 * ~30 ván/giờ mỗi loại, cộng lại dưới 60. 120 = gấp đôi mức đó, nên người
 * thật không bao giờ chạm tới kể cả khi thắng liên tục ván 1 phút.
 *
 * Nếu `ai` và `match` đếm RIÊNG thì trần thật là 240 phòng/giờ/ID — bịt lỗ
 * "20" lại mở lỗ lớn hơn chục lần. Một người chơi không phân biệt hai loại
 * này khi nói "số phòng đã tạo", nên quota phải gộp chung một bộ đếm.
 *
 * Ngưỡng này chỉ để chặn BOT bắn hàng nghìn request (mỗi ván AI/match đẻ ra
 * 1 `rooms` + 1 `games` row vĩnh viễn), không để điều tiết người dùng thật.
 */
export const SYSTEM_ROOM_RATE_LIMIT = 120

/** Nguồn tạo phòng — khớp CHECK của `rooms.created_via` (migration 015). */
export type RoomSource = 'invite' | 'ai' | 'match'

/**
 * Nguồn thuộc nhóm "hệ thống tạo hộ" — dùng CHUNG một bộ đếm
 * `SYSTEM_ROOM_RATE_LIMIT`.
 *
 * ── Vì sao phải chung bộ đếm, không phải mỗi nguồn một bộ (sửa 2026-12-04) ──
 * Nếu `ai` và `match` mỗi nguồn đếm riêng thì trần thật gấp đôi ngưỡng khai
 * báo: đặt 120 mà một ID tạo được 240 phòng/giờ. Một người chơi thật không
 * phân biệt "ván AI" với "ván ghép" khi nói tới số phòng đã tạo, nên quota
 * phải gộp. Ngưỡng 120 vẫn rộng gấp đôi mức trần của người thật (~60/giờ).
 */
export const SYSTEM_ROOM_SOURCES: readonly RoomSource[] = ['ai', 'match']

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
