/**
 * Vẽ các ô thắng khi xem lại ván — story 7-4 (F-15 AC3).
 *
 * ── Vì sao vẽ nền mờ + viền đậm, không phải đổi màu quân ──────────────────
 * Đổi màu quân sẽ làm người xem hiểu sai "quân này của bên khác". Nền vàng mờ
 * + viền đậm giữ nguyên màu quân (Đen vẫn là Đen) mà vẫn nổi bật trên cả quân
 * Đen lẫn quân Trắng — đỏ son của `lastMove` không đủ tương phản trên quân Đen.
 *
 * ── Vì sao vẽ SAU `drawBoard` ─────────────────────────────────────────────
 * Cần biết vị trí quân để vẽ nền dưới viền nhưng trên quân; `drawBoard` đã vẽ
 * quân nên helper này chỉ tô đè phần nền trong suốt. Gọi trước `drawBoard` thì
 * quân sẽ che mất nền.
 *
 * ── Không import luật ─────────────────────────────────────────────────────
 * Helper nhận danh sách ô đã được SERVER xác định (`winningCells`). Client
 * không tự quyết ô nào thắng — I1.
 */

import type { Position } from '../../shared/types'
import { cellRect, cellSizeFor } from './geometry'
import { BOARD_THEME } from './theme'
import type { BoardCtx } from './draw'

/** Độ dày viền ô thắng, theo tỉ lệ cạnh ô. */
export const HIGHLIGHT_BORDER_RATIO = 0.1

/** Độ thụt viền vào trong ô, để viền không chạm ô bên cạnh. */
export const HIGHLIGHT_INSET_RATIO = 0.06

export interface DrawHighlightOptions {
  /** Cạnh bàn, CSS px. */
  readonly side: number
  readonly boardSize: number
  /** Ô thắng do server xác định. Rỗng ⇒ không vẽ gì. */
  readonly cells: ReadonlyArray<Position>
}

/**
 * Vẽ nền + viền cho từng ô thắng.
 *
 * Ô nằm ngoài bàn bị bỏ qua thay vì throw: dữ liệu tới từ server, nhưng một
 * `boardSize` lệch cũng không đáng làm sập cả trang replay.
 */
export function drawHighlight(ctx: BoardCtx, options: DrawHighlightOptions): void {
  const { side, boardSize, cells } = options
  if (!(side > 0) || cells.length === 0) return

  const cellSize = cellSizeFor(side, boardSize)
  const inset = cellSize * HIGHLIGHT_INSET_RATIO
  const border = Math.max(2, cellSize * HIGHLIGHT_BORDER_RATIO)

  for (const cell of cells) {
    if (cell.row < 0 || cell.row >= boardSize || cell.col < 0 || cell.col >= boardSize) continue

    const rect = cellRect(side, boardSize, cell.row, cell.col)
    const x = rect.x + inset
    const y = rect.y + inset
    const size = rect.size - inset * 2
    if (!(size > 0)) continue

    // Nền vàng mờ — thấy được cả trên quân Đen lẫn Trắng.
    ctx.fillStyle = BOARD_THEME.winFill
    ctx.fillRect(x, y, size, size)

    // Viền: 4 hình chữ nhật, không dùng `strokeRect` — BoardCtx cố ý hẹp
    // (xem `draw.ts`) và thêm một phương thức chỉ để vẽ viền là không cần thiết.
    ctx.fillStyle = BOARD_THEME.winBorder
    ctx.fillRect(x, y, size, border)
    ctx.fillRect(x, y + size - border, size, border)
    ctx.fillRect(x, y, border, size)
    ctx.fillRect(x + size - border, y, border, size)
  }
}
