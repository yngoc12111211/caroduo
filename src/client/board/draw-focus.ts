/**
 * Vẽ vòng focus quanh ô đang được focus bằng bàn phím.
 *
 * ── Vì sao cần lớp này khi đã có `:focus-visible` trong CSS ────────────────
 * Overlay DOM của story 2-3 có `opacity: 0` để ẩn đi — và ring `:focus-visible`
 * của nó cũng bị ẩn theo. Người dùng bàn phím cần thấy mình đang ở ô nào ngay
 * trên canvas, nên vẽ thêm một vòng ở đây.
 *
 * Dùng 4 `fillRect` 1px thay vì `strokeRect`: cùng lý do story 2-1 D5 —
 * cellSize thường lẻ (320/15 = 21,33), stroke cho nét 2px mờ.
 *
 * Màu `#d0402a` trùng nước cuối nhưng **độ dày 2px + bo góc khác** — thực ra
 * khác nhau ở chỗ: vòng nước cuối là `arc` tròn ở tâm, vòng focus là viền
 * vuông quanh ô. Không thể nhầm.
 */

import type { Position } from '../../shared/types'
import type { BoardCtx } from './draw'
import { cellRect } from './geometry'
import { BOARD_THEME } from './theme'

/** Độ dày viền focus, CSS px — dày hơn đường kẻ 1px của bàn. */
export const FOCUS_RING_WIDTH = 2

export interface FocusRingOptions {
  readonly side: number
  readonly boardSize: number
  readonly cell: Position
}

export function drawFocus(ctx: BoardCtx, options: FocusRingOptions): void {
  const { side, boardSize, cell } = options

  if (boardSize < 1 || !(side > 0)) return
  if (
    !Number.isInteger(cell.row) ||
    !Number.isInteger(cell.col) ||
    cell.row < 0 || cell.row >= boardSize ||
    cell.col < 0 || cell.col >= boardSize
  ) {
    return
  }

  const { x, y, size } = cellRect(side, boardSize, cell.row, cell.col)
  const w = FOCUS_RING_WIDTH

  ctx.fillStyle = BOARD_THEME.lastMove

  // Trên + dưới: nằm trọn trong ô.
  ctx.fillRect(x, y, size, w)
  ctx.fillRect(x, y + size - w, size, w)
  // Trái + phải: chỉ phần giữa để không chồng góc (vẫn đúng 4 lệnh).
  ctx.fillRect(x, y + w, w, size - 2 * w)
  ctx.fillRect(x + size - w, y + w, w, size - 2 * w)
}
