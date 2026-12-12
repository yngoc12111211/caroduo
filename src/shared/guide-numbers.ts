/**
 * Các con số người chơi NHÌN THẤY + nhãn hiển thị của chúng.
 *
 * ── Vì sao tách khỏi `how-to-play.ts` ─────────────────────────────────────
 * `how-to-play.ts` chứa toàn bộ nội dung trang hướng dẫn (~7 KB chuỗi). Câu
 * nhắc ngắn dưới bàn cờ (component client — `DailyPuzzleCard`, trang phòng)
 * cũng cần đúng những con số này, nhưng KHÔNG cần kéo cả trang hướng dẫn vào
 * JS gửi xuống điện thoại. Tách riêng file nhỏ này để `import` từ client chỉ
 * mang theo vài con số.
 *
 * `how-to-play.ts` vẫn re-export để mọi chỗ đang dùng đường cũ không phải sửa.
 *
 * ── Số ở đây phải KHỚP hằng số thật trong code ────────────────────────────
 * `tests/unit/how-to-play.test.ts` đối chiếu từng số với
 * `client/board/placement.ts`, `server/ws/match-queue.ts`,
 * `server/repo/disconnects.ts`, `client/room/reconnect.ts` — lệch là đỏ.
 * `shared/` không được import `client/`/`server/`/`core/` (I1/I2) nên ở đây
 * khai literal rồi ràng buộc bằng test.
 */

/**
 * Đơn vị: `doubleTapMs` = ms, `matchTimeoutSec`/`disconnectGraceSec` = giây,
 * `abandonMin` = phút, `reconnectAttempts` = số lần.
 */
export const GUIDE_NUMBERS = {
  doubleTapMs: 1_500,
  matchTimeoutSec: 15,
  disconnectGraceSec: 60,
  abandonMin: 10,
  reconnectAttempts: 8,
} as const

/**
 * Định dạng giây theo tiếng Việt: dấu phẩy thập phân (`1,5 giây`, không phải
 * `1.5 giây`). Tách thành hàm để trang và test dùng CÙNG một chuỗi — không có
 * chỗ nào tự nối số với đơn vị rồi lệch nhau.
 */
export function secondsLabel(ms: number): string {
  const seconds = ms / 1000
  const text = Number.isInteger(seconds)
    ? String(seconds)
    : seconds.toFixed(1).replace('.', ',')
  return `${text} giây`
}

const DOUBLE_TAP_LABEL = secondsLabel(GUIDE_NUMBERS.doubleTapMs)

/**
 * Nhãn hiển thị của MỌI con số trong hướng dẫn. Trang và test cùng đọc từ đây
 * nên không thể lệch nhau kiểu "trang ghi 1.5 giây, test tìm 1,5 giây".
 */
export const GUIDE_LABELS = {
  doubleTap: DOUBLE_TAP_LABEL,
  matchTimeout: secondsLabel(GUIDE_NUMBERS.matchTimeoutSec * 1000),
  disconnectGrace: secondsLabel(GUIDE_NUMBERS.disconnectGraceSec * 1000),
  abandon: `${GUIDE_NUMBERS.abandonMin} phút`,
  reconnect: `${GUIDE_NUMBERS.reconnectAttempts} lần`,
} as const
