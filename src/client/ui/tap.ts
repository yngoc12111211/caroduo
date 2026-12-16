/**
 * NFR-A2 — vùng chạm ≥ 44px.
 *
 * ── Vì sao cần một chỗ chung ──────────────────────────────────────────────
 * Đo bằng trình duyệt thật (2026-12-15) thấy các "link chữ" trong trang chỉ cao
 * 18–21px: `← Trang chủ`, `Xem lại từng nước →`, `Tạo phòng →`, các nút replay
 * 40px. Trên điện thoại, ngón tay không chạm trúng được mục tiêu cao 20px —
 * người chơi bấm trượt rồi tưởng nút hỏng. Mỗi trang tự khai một style riêng
 * nên cùng một lỗi lặp lại ở 8 file; để một chỗ thì sửa một lần là xong.
 *
 * ── Vì sao `inline-flex` + `alignItems` ───────────────────────────────────
 * Chỉ thêm `minHeight` cho một `<a>` thì chữ vẫn nằm ở đỉnh hộp, trông như bị
 * lệch xuống. `inline-flex` + `alignItems: 'center'` giữ chữ ở giữa vùng chạm
 * và không phá luồng chữ xung quanh (`inline-flex` vẫn nằm trong dòng).
 *
 * ── Vì sao KHÔNG đặt `padding` dọc ────────────────────────────────────────
 * `minHeight` đủ để mở vùng chạm mà không làm khoảng cách giữa các dòng link
 * trong `nav` phình ra gấp đôi. Padding ngang do nơi dùng tự quyết.
 */

import type { CSSProperties } from 'react'

/** Ngưỡng của NFR-A2 (44px là mức tối thiểu, 48px là mức thoải mái). */
export const TAP_MIN_PX = 44

/** Cho link chữ trong `nav`/dưới nội dung. */
export const tapLink: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: TAP_MIN_PX,
}

/** Cho nút/link dạng khối (đã có padding ngang riêng). */
export const tapButton: CSSProperties = {
  ...tapLink,
  justifyContent: 'center',
}
