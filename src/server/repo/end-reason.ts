/**
 * Ánh xạ `games.status` → `games.end_reason` khi ván kết thúc.
 *
 * ── Vì sao tách thành hàm thuần (sửa 2026-12-03) ───────────────────────────
 * Trước đây `commitMove` và `commitAiMove` chỉ UPDATE `status`, không đụng
 * `end_reason`. Cột đó cho phép NULL nên KHÔNG có lỗi nào nổi lên — nhưng
 * `flagSuspiciousWinStreak` lọc `end_reason = 'five'` nên F-20 AC4 im lặng
 * không bao giờ chạy, và mọi báo cáo "ván kết thúc vì lý do gì" đều rỗng.
 *
 * Đặt logic ở TS (không nhét CASE vào SQL) để test được cả 4 trạng thái bằng
 * một unit test, thay vì phải dựng một ván hòa 225 nước chỉ để chạm nhánh
 * `'draw'` trong câu UPDATE.
 *
 * ── Vì sao 'five' cho mọi trạng thái thắng ─────────────────────────────────
 * Ở v1 chỉ có một cách thắng bằng nước đi: đủ chuỗi (5 quân). Renju 'loss'
 * (v1.1) cũng là "ván kết thúc do nước đi", vẫn thuộc nhóm `'five'` cho tới khi
 * có lý do cụ thể hơn. `'timeout'`/`'disconnect'` KHÔNG đi qua hàm này — chúng
 * do `disconnects.ts` ghi trực tiếp.
 */

/** `null` = ván còn chơi ⇒ KHÔNG được đụng vào cột `end_reason`. */
export function endReasonForStatus(status: string): 'five' | 'draw' | null {
  if (status === 'draw') return 'draw'
  if (status === 'black_win' || status === 'white_win') return 'five'
  return null
}
