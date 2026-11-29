/**
 * Palette bàn cờ — chốt ở story 2-1, dùng lại cho 2-2 → 2-4.
 *
 * ── Vì sao giấy vở ô ly, không phải gỗ ────────────────────────────────────
 * Cờ caro Việt Nam là trò chơi trên **giấy vở ô ly**: học sinh vẽ bàn bằng bút
 * bi, đi quân bằng bút chì. Đó là ký ức chung của gần như mọi người Việt —
 * mạnh hơn "bàn gỗ sang trọng" của các app gomoku Nhật/Hàn, và đúng định vị
 * "luật Việt Nam" (D2).
 *
 * Nền gỗ cũng đắt hơn về pixel: gradient + vân gỗ làm chậm lần vẽ đầu, đúng
 * thứ NFR-P1 quan tâm.
 *
 * ── Vì sao nền không phải trắng tinh ──────────────────────────────────────
 * Trắng tinh (#ffffff) chói trên OLED ở độ sáng cao và làm quân Trắng (cũng
 * trắng) mất viền. Nền kem (#fdf8ec) vừa dịu mắt vừa cho quân Trắng một nền
 * để tương phản.
 */
export const BOARD_THEME = {
  /** Giấy vở kem. */
  paper: '#fdf8ec',
  /** Đường kẻ ô ly — nâu nhạt, không phải xám (xám trông như bảng điện tử). */
  grid: '#d9cdb6',
  /** Quân Đen — không dùng #000 để khỏi "đục lỗ" trên nền kem. */
  black: '#1f1b16',
  /**
   * NFR-A5 — chấm trắng trên quân Đen. Không dùng màu làm tín hiệu duy nhất:
   * quân Đen có chấm, quân Trắng trơn (có viền) ⇒ phân biệt được dù mù màu
   * hoặc xem ở chế độ grayscale.
   */
  blackMark: '#f0e6d2',
  /** Quân Trắng. */
  white: '#ffffff',
  /** Viền quân Trắng, để không tan vào nền kem. */
  whiteEdge: '#b9ab92',
  /** Vòng đánh dấu nước vừa đi — đỏ son, tương phản với cả hai màu quân. */
  lastMove: '#d0402a',
  /** Quân mờ lúc chờ double-tap. Dùng rgba để giữ BoardCtx không đổi (D7). */
  previewBlack: 'rgba(31, 27, 22, 0.42)',
  previewWhite: 'rgba(255, 255, 255, 0.55)',
  /** Chấm mờ trên quân Đen lúc preview — cùng ý nghĩa NFR-A5. */
  previewBlackMark: 'rgba(253, 248, 236, 0.66)',
  /**
   * Nền ô thắng khi replay (7-4) — vàng mờ, đọc được trên cả quân Đen/Trắng.
   * `rgba` để giữ `BoardCtx.fillStyle` là `string` (không thêm kiểu mới).
   */
  winFill: 'rgba(240, 196, 60, 0.55)',
  /** Viền ô thắng — cam đậm, tương phản với nền kem và cả hai màu quân. */
  winBorder: '#c9761a',
} as const

export type BoardTheme = typeof BOARD_THEME
