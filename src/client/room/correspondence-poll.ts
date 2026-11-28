/**
 * Lịch poll cho phòng đánh theo lượt — story 5-5 D2. HÀM THUẦN, không React/DOM.
 *
 * ── Vì sao tách khỏi component ────────────────────────────────────────────
 * Timer trong React dễ lỗi: focus liên tục ⇒ spam request; tab ẩn lâu → khi
 * focus lại phải fetch NGAY thay vì đợi tới hạn. Dùng hàm thuần nhận `nowMs`
 * injectable ⇒ test trong 1ms, không cần jsdom (pattern `reconnect.ts`).
 */

/** Chu kỳ poll mặc định — F-09 "cập nhật trong 15s". */
export const POLL_INTERVAL_MS = 15_000
/** Debounce focus: tab ẩn < 500ms rồi focus lại ⇒ KHÔNG fetch (tránh spam). */
export const FOCUS_DEBOUNCE_MS = 500

/**
 * Bao lâu nữa thì fetch tiếp. `0` khi đã quá hạn; KHÔNG âm.
 * `lastFetchMs = null` (chưa fetch lần nào) ⇒ fetch ngay (0).
 */
export function nextPollDelay(
  nowMs: number,
  lastFetchMs: number | null,
  intervalMs: number = POLL_INTERVAL_MS,
): number {
  if (lastFetchMs === null) return 0
  return Math.max(0, lastFetchMs + intervalMs - nowMs)
}

/**
 * Có nên refetch khi tab focus lại không? Chỉ khi tab ĐÃ ẨN đủ lâu —
 * focus liên tục (click vào tab đang mở) không tiêu request.
 */
export function shouldRefetchOnFocus(
  nowMs: number,
  hiddenAtMs: number | null,
  debounceMs: number = FOCUS_DEBOUNCE_MS,
): boolean {
  if (hiddenAtMs === null) return false
  return nowMs - hiddenAtMs >= debounceMs
}
