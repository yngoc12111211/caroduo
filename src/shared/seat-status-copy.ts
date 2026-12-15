/**
 * Câu trạng thái ghế ngồi ở đầu phòng — MỘT nguồn duy nhất.
 *
 * ── Vì sao tách ra (sửa 2026-12-14) ────────────────────────────────────────
 * `app/r/[code]/page.tsx` và `CorrespondenceRoom` từng mỗi bên tự viết câu
 * "Đánh theo lượt — bạn là Đen. Đi xong có thể đóng tab." Hệ quả đo được trong
 * trình duyệt: câu đó hiện HAI lần liền nhau, cả hai đều `role="status"` ⇒
 * trình đọc màn hình đọc hai lần, người nhìn thấy chữ lặp.
 *
 * Trang là nơi DUY NHẤT sở hữu câu này (nó đã sở hữu câu của chế độ realtime
 * và câu "đang chờ đối thủ"). Phòng theo lượt không được lặp lại.
 */

export type SeatColor = 'black' | 'white' | null

export interface SeatStatusInput {
  readonly isPlaying: boolean
  readonly isCorrespondence: boolean
  readonly playerColor: SeatColor
  /** Ván còn ghế trống và người xem sắp được tự nhận ghế. */
  readonly openSlot: boolean
}

function colorLabel(color: 'black' | 'white'): string {
  return color === 'black' ? 'Đen' : 'Trắng'
}

export function seatStatusLine(input: SeatStatusInput): string {
  if (!input.isPlaying) {
    return 'Đang chờ đối thủ… Chia sẻ mã hoặc link này để mời bạn bè.'
  }
  if (input.playerColor === null) {
    return input.openSlot
      ? 'Có một ghế trống — đang vào ván…'
      : 'Đang có ván — bạn xem với tư cách khán giả, không chen vào được.'
  }
  const color = colorLabel(input.playerColor)

  // ── Đang ngồi MỘT MÌNH trong ván (ghế kia trống) ──────────────────────────
  // Ván realtime được tạo ngay khi người tạo mở link, nên họ vào trạng thái
  // "playing" khi chưa có đối thủ. Câu cũ "Chạm để đi." ở đây là nói dối: đi
  // được nhưng không ai trả lời, và không có gợi ý mời ai. Đây cũng là lúc link
  // mời quan trọng nhất (2026-12-15).
  if (input.openSlot) {
    return input.isCorrespondence
      ? `Đánh theo lượt — bạn là ${color}. Đang chờ đối thủ; đi xong có thể đóng tab.`
      : `Bạn là ${color}. Đang chờ đối thủ — gửi link phòng cho bạn bè để bắt đầu.`
  }

  return input.isCorrespondence
    ? `Đánh theo lượt — bạn là ${color}. Đi xong có thể đóng tab.`
    : `Bạn là ${color} trong ván này. Chạm để đi.`
}
