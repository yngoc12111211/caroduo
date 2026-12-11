/**
 * Câu tiếng Việt cho mã lỗi REST — dùng ở mọi form gọi `/api/*`.
 *
 * ── Lỗi bắt được 2026-12-11 (cùng lớp với `noticeFor`) ─────────────────────
 * `new-room-form` hiện `body.note ?? body.error`. `note` chỉ có cho
 * `not_implemented` và `room_rate_limited`; các mã còn lại rơi vào id thô:
 *
 *   - `invalid_settings`   → người chơi đọc "invalid_settings"
 *   - `room_code_exhausted`→ đọc "room_code_exhausted"
 *   - `missing_player_id`  → đọc "missing_player_id"
 *
 * `DeleteDataButton` tệ hơn: `setMessage(String(body.error ?? ...))` nên
 * cookie hết hạn ⇒ nút "Xóa dữ liệu của tôi" báo đúng chữ
 * "missing_player_id" cho người dùng.
 *
 * ── Vì sao bảng này KHÔNG gộp vào `noticeFor` ──────────────────────────────
 * `noticeFor` là câu cho BÀN CỜ (ngữ cảnh "nước đi của bạn"). File này là câu
 * cho FORM (ngữ cảnh "thao tác bạn vừa bấm"). Gộp lại thì một câu phải phục
 * vụ hai ngữ cảnh khác nhau, và `noticeFor` sẽ phải biết cả mã REST lẫn mã
 * WebSocket — đúng thứ vừa gây ra lỗi.
 *
 * Mã KHÔNG có trong bảng ⇒ trả `fallback` của caller. Không bao giờ trả id thô.
 */

/**
 * Nhãn cho các mã lỗi REST client thật sự nhận được.
 *
 * Chỉ khai mã CÓ câu riêng; mã không có ở đây dùng `fallback`. Thêm mã mới vào
 * route thì test `tests/unit/api-error-copy.test.ts` sẽ đỏ nếu quên.
 */
const REST_ERROR_LABELS: Record<string, string> = {
  // ── Phiên chơi ────────────────────────────────────────────────────────────
  missing_player_id: 'Phiên chơi đã hết. Tải lại trang để tiếp tục.',
  not_a_player: 'Bạn không tham gia phòng này.',
  invalid_json: 'Yêu cầu không hợp lệ. Tải lại trang rồi thử lại.',
  invalid_hint: 'Dữ liệu khôi phục không hợp lệ.',
  hint_not_found: 'Không tìm thấy dữ liệu khôi phục.',
  invalid_name: 'Tên không hợp lệ. Chọn tên khác.',
  too_long: 'Tên quá dài. Rút ngắn lại giúp mình.',

  // ── Mã phòng ──────────────────────────────────────────────────────────────
  invalid_code: 'Mã phòng không hợp lệ.',
  room_not_found: 'Không tìm thấy phòng này — mã có thể đã hết hạn.',
  room_unavailable: 'Phòng không còn sẵn. Hãy tải lại trang.',
  seat_failed: 'Không vào được phòng. Thử lại.',

  // ── Tạo phòng ─────────────────────────────────────────────────────────────
  invalid_settings: 'Lựa chọn không hợp lệ. Chọn lại rồi bấm tạo phòng.',
  room_code_exhausted: 'Máy chủ tạm hết mã phòng. Thử lại sau vài giây.',
  not_implemented: 'Tính năng này sẽ có ở phiên bản sau.',

  // ── Giới hạn tần suất ─────────────────────────────────────────────────────
  room_rate_limited: 'Bạn tạo quá nhiều phòng trong một giờ. Thử lại sau.',

  // ── Quảng cáo / gợi ý ─────────────────────────────────────────────────────
  ads_disabled: 'Quảng cáo chưa được bật trên máy chủ này.',
  cap: 'Hôm nay bạn đã dùng hết lượt xem quảng cáo. Mai quay lại nhé.',
  missing_session: 'Phiên quảng cáo không hợp lệ. Thử lại.',
  ad_not_verified: 'Chưa xác nhận được quảng cáo. Bạn không bị mất lượt.',
  invalid_ssv: 'Chưa xác nhận được quảng cáo. Bạn không bị mất lượt.',
  already_done: 'Phiên quảng cáo này đã dùng rồi.',
  expired: 'Phiên quảng cáo đã hết hạn. Thử lại.',
  minor: 'Tài khoản của bạn không dùng tính năng quảng cáo.',
  invalid_token: 'Mã nhận thưởng không hợp lệ.',
  token_invalid_or_used: 'Mã nhận thưởng đã dùng hoặc không hợp lệ.',
  not_found: 'Không tìm thấy dữ liệu này.',
  wrong_move: 'Chưa đúng. Thử ô khác.',
  player_missing: 'Phiên chơi đã hết. Tải lại trang để tiếp tục.',
  player_deleted: 'Mã ẩn danh đã được xoá. Tải lại trang để nhận mã mới.',

  // ── SSV (xác nhận quảng cáo thưởng từ Google) ─────────────────────────────
  // Người chơi không bao giờ thấy mã này (SSV là server-to-server), nhưng giữ
  // câu ở đây để nếu một ngày nó lọt ra UI thì là tiếng Việt, không phải id.
  bad_timestamp: 'Mốc thời gian xác nhận không hợp lệ.',
  stale: 'Xác nhận quảng cáo quá cũ. Thử lại.',
  bad_amount: 'Số thưởng không hợp lệ.',
  missing_sig: 'Thiếu chữ ký xác nhận.',
  disabled: 'Tính năng này đang tắt.',
  not_finished: 'Ván chưa kết thúc nên chưa có gợi ý.',
  no_move: 'Ván này chưa có nước nào để gợi ý.',

  // ── Đấu lại ───────────────────────────────────────────────────────────────
  no_finished_game: 'Chưa có ván nào kết thúc trong phòng này.',
  unsupported_opening: 'Luật này chưa hỗ trợ đấu lại ở v1.',
  bad_mode: 'Phòng này không hỗ trợ đấu lại.',
  rematch_failed: 'Không tạo được ván mới. Thử lại.',

  // ── Nước đi (đánh theo lượt) ──────────────────────────────────────────────
  wrong_mode: 'Phòng này dùng chế độ chơi khác. Tải lại trang để vào đúng bàn.',
  game_not_playing: 'Ván này chưa bắt đầu hoặc đã kết thúc. Tải lại trang.',
  invalid_move: 'Nước đi không hợp lệ.',
  view_unavailable: 'Phòng đã hết hạn hoặc dữ liệu ván bị lỗi. Tạo phòng mới.',

  // ── MoveErrorCode viết thường (REST `/moves` trả `error: err.info.code`) ───
  // Server trả mã HOA, nhưng `toLowerCase()` chỉ để tra cứu ở đây là sai: route
  // gửi nguyên `MOVE_REJECTED`. Client lowercases? KHÔNG. Vì vậy khai cả hai
  // dạng để không phụ thuộc vào một phép biến đổi ngầm ở đâu đó.
  move_rejected: 'Nước đi bị từ chối.',
  move_conflict: 'Có nước đi khác vừa được ghi. Bàn sẽ được làm mới.',
  game_not_started: 'Ván này chưa bắt đầu.',
  game_over: 'Ván đã kết thúc.',
  corrupt_log: 'Dữ liệu ván bị lỗi, tạm thời không ghi được nước.',
}

/**
 * Câu tiếng Việt cho một mã lỗi REST.
 *
 * ── Vì sao tra cứu KHÔNG phân biệt hoa/thường ──────────────────────────────
 * Server gửi mã ở hai kiểu: `/moves` trả `err.info.code` là `MOVE_REJECTED`
 * (hoa, từ union `MoveErrorCode`), còn `/rematch` trả `not_a_player` (thường).
 * Nếu tra cứu phân biệt kiểu, phải khai mỗi mã hai lần và dễ quên một dạng.
 * Chuẩn hoá về chữ thường ⇒ một khoá phục vụ cả hai.
 *
 * @param code  `body.error` từ server — có thể `undefined` nếu response lạ.
 * @param fallback câu dùng khi mã không xác định. BẮT BUỘC: không có nó thì
 *                 caller sẽ phải tự bịa, và bản bịa thường là id thô.
 */
export function apiErrorMessage(code: unknown, fallback: string): string {
  if (typeof code !== 'string') return fallback
  const key = code.trim().toLowerCase()
  if (key === '') return fallback
  return REST_ERROR_LABELS[key] ?? fallback
}

/** Chỉ để test đối chiếu phủ mã. */
export const KNOWN_REST_ERROR_CODES: ReadonlyArray<string> = Object.keys(REST_ERROR_LABELS)
