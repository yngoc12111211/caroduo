/**
 * Nhãn toạ độ ô cho UI — tách từ `core/rules/notation.ts` để giữ invariant I1.
 *
 * ── Vì sao KHÔNG import `encodeMove` ──────────────────────────────────────
 * `client/` bị ESLint cấm import `core/rules` (I1). Nhưng screen reader cần đọc
 * tên ô "H8", và tên đó phải khớp với `move_log` (`H08`) — nếu hai nơi lệch
 * nhau, người chơi nghe "H8" trong khi log ghi "H08" và không đối chiếu được.
 *
 * Giải pháp: đặt formatter tối giản ở `shared/`, rồi có test **đối chiếu** với
 * `encodeMove` trên mọi ô của bàn 15 và 19. Nếu ai đổi một trong hai, test đỏ.
 * `core/rules` không bị sửa, coverage 100% của nó vẫn nguyên vẹn.
 *
 * ── Khác biệt duy nhất ────────────────────────────────────────────────────
 * `encodeMove`        → `H08` (hàng 2 chữ số, cố định 3 ký tự để detect cụt log)
 * `coordinateLabel`   → `H8`  (đọc tự nhiên cho con người)
 *
 * Cột A..S liên tục, GIỮ chữ I — cùng quy ước với `move_log`.
 */

/** Cột A..S, chỉ số = cột 0-based. Trùng với `COLUMN_LETTERS` trong engine. */
export const COLUMN_LETTERS = 'ABCDEFGHIJKLMNOPQRS'

/**
 * Tên ô dạng `H8` — cột chữ cái, hàng 1-based không đệm số 0.
 *
 * Trả `null` khi toạ độ ngoài bàn để tầng UI không bao giờ đọc nhầm ô lạ.
 */
export function coordinateLabel(
  row: number,
  col: number,
  boardSize: number,
): string | null {
  if (
    !Number.isInteger(row) ||
    !Number.isInteger(col) ||
    row < 0 || row >= boardSize ||
    col < 0 || col >= boardSize
  ) {
    return null
  }

  const letter = COLUMN_LETTERS[col]
  if (letter === undefined) return null
  return `${letter}${row + 1}`
}
