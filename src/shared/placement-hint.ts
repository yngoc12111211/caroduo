/**
 * Một câu duy nhất nhắc cách đặt quân — dùng ở MỌI chỗ có bàn chơi được.
 *
 * ── Lỗi bắt được 2026-12-12 (kiểm bằng trình duyệt thật) ──────────────────
 * `DailyPuzzleCard` ghi "Chạm vào ô bạn muốn đi". Trên điện thoại câu đó SAI:
 * `placementReducer` coi `pointerType === 'touch'` là hai bước (chạm 1 = xem
 * trước, chạm 2 trong 1,5 giây = đặt), nên một lần chạm KHÔNG gửi nước đi.
 * Người chơi chạm một lần, thấy quân mờ hiện ra, không thấy gì xảy ra nữa và
 * tưởng bàn bị treo — đúng lúc họ đang giữ chuỗi ngày.
 *
 * Trang phòng đã có câu nhắc đúng nhưng viết tay tại chỗ. Câu đó và câu của
 * card là hai bản sao của cùng một luật ⇒ đổi `DOUBLE_TAP_MS` là một bên nói
 * số cũ (bài học "cùng thao tác hai đường vào thì chỉ một đường được sửa").
 *
 * Nay chỉ có MỘT hằng, số giây lấy từ `GUIDE_LABELS.doubleTap` —
 * `tests/unit/how-to-play.test.ts` đã khoá số đó với `DOUBLE_TAP_MS` thật.
 */

import { GUIDE_LABELS } from './guide-numbers'

/**
 * Câu nhắc ngắn, hiển thị ngay dưới bàn. Nói rõ "trên điện thoại" vì trên máy
 * tính/ bút cảm ứng một lần chạm là đủ — nếu không ghi, người dùng desktop sẽ
 * tưởng phải click hai lần.
 */
export const PLACEMENT_HINT =
  `Trên điện thoại: chạm 2 lần vào một ô — lần đầu xem trước, lần hai trong ${GUIDE_LABELS.doubleTap} để đặt quân.`
