/**
 * Chat nhanh trong phòng realtime — MỘT nguồn cho cả client lẫn gateway.
 *
 * ── Vì sao CHỈ câu dựng sẵn, không ô nhập tự do ────────────────────────────
 *   • Sản phẩm không có đăng ký, người chơi ẩn danh (kể cả trẻ vị thành niên):
 *     chat tự do biến phòng thành nơi gửi link rác / lăng mạ mà không ai trông.
 *     Câu dựng sẵn thì không có gì để kiểm duyệt và không thể chèn quảng cáo.
 *   • WS chỉ truyền `id` (ví dụ `'nice_move'`), KHÔNG truyền chữ. Client tự
 *     tra câu tiếng Việt từ bảng này ⇒ không có đường chèn HTML/thư viện lạ.
 *   • Không lưu DB (chat là tức thời, không phải lịch sử ván). Gateway từ chối
 *     mọi `id` không nằm trong danh sách — không tin client (D2).
 *
 * Giao thức: `{type:'chat', id}` → server broadcast `{type:'chat', code, id, player}`.
 * `player` là MÀU quân (`'black' | 'white'`), không phải playerId (bất biến UUID).
 */

export interface QuickChatMessage {
  readonly id: string
  readonly text: string
}

/**
 * 8 câu ngắn, trung tính — đủ để chào, khen, cà khịa nhẹ và xin đánh lại.
 * Ngắn để vừa một dòng trên màn 320px.
 */
export const QUICK_CHAT_MESSAGES: readonly QuickChatMessage[] = [
  { id: 'hello', text: 'Chào bạn!' },
  { id: 'good_luck', text: 'Chúc may mắn!' },
  { id: 'nice_move', text: 'Nước hay!' },
  { id: 'oops', text: 'Úi, nhầm rồi!' },
  { id: 'thinking', text: 'Đang suy nghĩ…' },
  { id: 'almost', text: 'Suýt nữa thì thắng!' },
  { id: 'good_game', text: 'Ván hay!' },
  { id: 'rematch', text: 'Đánh lại nhé?' },
]

/** Tập id hợp lệ — server kiểm bằng cái này, không đọc `text` từ client. */
export const QUICK_CHAT_IDS: readonly string[] = QUICK_CHAT_MESSAGES.map((m) => m.id)

export function isQuickChatId(value: unknown): value is string {
  return typeof value === 'string' && QUICK_CHAT_IDS.includes(value)
}

/** Tra câu hiển thị từ id. `null` khi id lạ (dữ liệu cũ / giả mạo). */
export function quickChatText(id: string): string | null {
  return QUICK_CHAT_MESSAGES.find((m) => m.id === id)?.text ?? null
}

/**
 * Nhãn người gửi theo góc nhìn người xem:
 *   • người xem là nhân vật đó ⇒ "Bạn"
 *   • còn lại ⇒ "Đối thủ" (kể cả khán giả — họ không có "bạn" trong ván)
 * Trả `null` khi người xem là khán giả (`viewerColor === null`) để caller
 * dùng nhãn màu ("Đen"/"Trắng") thay vì nói "Đối thủ" với cả hai bên.
 */
export function quickChatSenderLabel(
  sender: 'black' | 'white',
  viewerColor: 'black' | 'white' | null,
): string {
  if (viewerColor === null) return sender === 'black' ? 'Đen' : 'Trắng'
  return sender === viewerColor ? 'Bạn' : 'Đối thủ'
}

/** Câu hoàn chỉnh hiển thị trong bong bóng chat; `null` khi id lạ. */
export function quickChatLine(
  id: string,
  sender: 'black' | 'white',
  viewerColor: 'black' | 'white' | null,
): string | null {
  const text = quickChatText(id)
  if (text === null) return null
  return `${quickChatSenderLabel(sender, viewerColor)}: ${text}`
}
