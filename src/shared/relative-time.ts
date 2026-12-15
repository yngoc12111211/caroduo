/**
 * Thời gian tương đối bằng tiếng Việt — F-09 AC4, hoàn thiện ở story 5-6.
 *
 * ── Hàm thuần, KHÔNG biết DB / React ───────────────────────────────────────
 * Nhận epoch ms (UTC tuyệt đối) — KHÔNG tự cộng/trừ giờ nên không bao giờ lệch
 * do DST. `nowMs` và `timeZone` đều injectable để test chạy trên mọi máy.
 */

import type { Player } from './types'

const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

/** Chuyển mốc thời gian sang câu tiếng Việt ngắn, dùng cho banner trong phòng. */
export function relativeTimeVi(lastMoveAtMs: number, nowMs: number): string {
  if (!Number.isFinite(lastMoveAtMs) || !Number.isFinite(nowMs)) return ''
  const delta = Math.max(0, nowMs - lastMoveAtMs)
  if (delta < MINUTE_MS) return 'vừa xong'
  const minutes = Math.floor(delta / MINUTE_MS)
  if (minutes < 60) return `${minutes} phút trước`
  const hours = Math.floor(delta / HOUR_MS)
  if (hours < 24) return `${hours} giờ trước`
  const days = Math.floor(delta / DAY_MS)
  return `${days} ngày trước`
}

/** `null` (chưa có nước nào) ⇒ chuỗi rỗng — caller quyết có hiện hay không. */
export function relativeTimeOrEmpty(
  lastMoveAtMs: number | null,
  nowMs: number,
): string {
  return lastMoveAtMs === null ? '' : relativeTimeVi(lastMoveAtMs, nowMs)
}

// ---------------------------------------------------------------------------
// 5-6 — nhãn phân biệt người đi + mốc tuyệt đối theo timezone
// ---------------------------------------------------------------------------

/**
 * Câu mô tả nước cuối ở góc nhìn người xem — F-09 AC4 / Journey 3 step 2.
 *
 * `lastPlayer` là người đi nước cuối (lấy từ `state.moves[last]?.player`).
 * `viewer` là màu của người xem (`null` = khán giả). Khác nhau ⇒ "Đối thủ",
 * bằng nhau ⇒ "Bạn". Không nhận UUID, không lộ danh tính (NFR-S2).
 *
 * ── Khán giả đọc TÊN MÀU, không đọc "Đối thủ" (sửa 2026-12-15) ─────────────
 * Đo bằng trình duyệt trên phòng đánh theo lượt của người khác: khán giả thấy
 * "Đối thủ đã đi 4 giờ trước." — khán giả không có đối thủ nào, câu đó vô
 * nghĩa. Nay khán giả thấy "Đen đã đi 4 giờ trước.", khớp với câu "Đến lượt
 * Đen" ngay dưới. Vẫn chỉ là màu ⇒ không lộ danh tính.
 */
export function moveTimeLabel(
  lastPlayer: Player | undefined,
  viewer: Player | null,
  lastMoveAtMs: number | null,
  nowMs: number,
): string {
  if (lastMoveAtMs === null || lastPlayer === undefined) return 'Chưa có nước đi nào.'
  const relative = relativeTimeVi(lastMoveAtMs, nowMs)
  if (relative === '') return ''
  const who =
    viewer === null
      ? lastPlayer === 'black'
        ? 'Đen'
        : 'Trắng'
      : lastPlayer === viewer
        ? 'Bạn'
        : 'Đối thủ'
  return `${who} đã đi ${relative}.`
}

/**
 * Mốc tuyệt đối để đặt vào `title`/`aria-label` — cùng 1 epoch ms nhưng hiển
 * thị theo timezone của browser. `timeZone` injectable ⇒ test không phụ thuộc
 * máy chạy. Không truyền ⇒ dùng timezone hệ thống (client tự quyết).
 */
export function formatAbsoluteVi(
  lastMoveAtMs: number,
  timeZone?: string,
): string {
  if (!Number.isFinite(lastMoveAtMs)) return ''
  try {
    const options: Intl.DateTimeFormatOptions = {
      dateStyle: 'medium',
      timeStyle: 'short',
      ...(timeZone === undefined ? {} : { timeZone }),
    }
    return new Intl.DateTimeFormat('vi-VN', options).format(new Date(lastMoveAtMs))
  } catch {
    // timeZone không hợp lệ (vd 'Not/AZone') ⇒ rớt về timezone hệ thống,
    // không để cả trang crash vì một nhãn phụ.
    return new Intl.DateTimeFormat('vi-VN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(lastMoveAtMs))
  }
}
