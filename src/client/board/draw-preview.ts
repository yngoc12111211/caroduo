/**
 * Vẽ quân mờ ở ô đang chờ double-tap.
 *
 * ── Vì sao là hàm RIÊNG, không phải tham số của `drawBoard` ───────────────
 * `drawBoard` vẫn là hàm thuần "vẽ state đã xác nhận". Preview là state CHƯA
 * xác nhận — trộn nó vào sẽ khiến hai khái niệm dính vào nhau, test cũ của
 * story 2-1 phải sửa, và dễ có ngày quân mờ bị lưu nhầm vào bàn.
 *
 * Gọi sau `drawBoard` ⇒ quân mờ nằm trên cùng.
 *
 * Dùng chuỗi `rgba(...)` trong `fillStyle` thay vì `ctx.globalAlpha`: giữ
 * `BoardCtx` không đổi, stub test không phải sửa, và canvas nhận được ngay.
 */

import type { Player, Position } from '../../shared/types'
import type { BoardCtx } from './draw'
import { cellRect, cellSizeFor, stoneRadius } from './geometry'
import { BOARD_THEME } from './theme'

export interface PreviewOptions {
  readonly side: number
  readonly boardSize: number
  readonly cell: Position
  readonly player: Player
}

export function drawPreview(ctx: BoardCtx, options: PreviewOptions): void {
  const { side, boardSize, cell, player } = options

  if (boardSize < 1 || !(side > 0)) return
  if (
    !Number.isInteger(cell.row) ||
    !Number.isInteger(cell.col) ||
    cell.row < 0 ||
    cell.row >= boardSize ||
    cell.col < 0 ||
    cell.col >= boardSize
  ) {
    return
  }

  const rect = cellRect(side, boardSize, cell.row, cell.col)
  const radius = stoneRadius(cellSizeFor(side, boardSize))

  const cx = rect.x + rect.size / 2
  const cy = rect.y + rect.size / 2

  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.fillStyle = player === 'black' ? BOARD_THEME.previewBlack : BOARD_THEME.previewWhite
  ctx.fill()

  // NFR-A5 — preview cũng phải mang dấu hình dạng như quân thật, nếu không
  // người chơi thấy chấm "hiện ra" sau khi xác nhận nước ⇒ rối mắt.
  if (player === 'black') {
    const markSide = Math.max(2, radius * 0.5)
    ctx.fillStyle = BOARD_THEME.previewBlackMark
    ctx.fillRect(cx - markSide / 2, cy - markSide / 2, markSide, markSide)
  }
}
