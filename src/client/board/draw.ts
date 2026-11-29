/**
 * Vẽ bàn cờ lên một `BoardCtx` — không biết React, không biết DOM.
 *
 * ── Vì sao tham số là interface HẸP, không phải `CanvasRenderingContext2D` ──
 * Test có thể truyền một **stub ghi lại lệnh vẽ** rồi khẳng định "vẽ đúng 38
 * đường, đúng 361 quân, quân Đen dùng màu này". Không cần `node-canvas` (build
 * native trên Windows là cả buổi chiều), không cần jsdom, không cần trình duyệt.
 *
 * Thứ stub **không** bắt được là "vẽ ra ngoài canvas". Bù lại bằng test hình
 * học: mọi `cellRect` nằm trong `[0, side]` — đó là nơi lỗi đó thực sự sinh ra.
 *
 * ── Vì sao viền ngoài vẽ bằng 2 hình chữ nhật, không phải 1 đường kẻ ───────
 * Kẻ đường ở `x = 0` với độ dày 1px cho ra nửa đường (nửa kia bị canvas cắt).
 * Thay vào đó: tô kín cả canvas bằng màu đường kẻ, rồi tô đè phần ruột (thụt
 * vào 1px) bằng màu giấy. Viền ngoài thành đúng 1px sắc nét ở cả bốn phía, và
 * số lệnh vẽ còn ít hơn.
 */

import type { Board, Position } from '../../shared/types'
import { BOARD_THEME } from './theme'
import { cellRect, cellSizeFor, gridLines, stoneRadius } from './geometry'

/** Độ dày đường kẻ, CSS px. */
export const GRID_LINE_WIDTH = 1

/** Bán kính vòng đánh dấu nước cuối, theo tỉ lệ bán kính quân. */
export const LAST_MOVE_RING_RATIO = 0.45

/**
 * Tập lệnh vẽ tối thiểu mà `drawBoard` cần.
 *
 * Cố ý không dùng `CanvasRenderingContext2D`: kiểu đó kéo theo ~60 thuộc tính
 * và phương thức, khiến stub trong test phải giả lập cả những thứ không dùng.
 */
export interface BoardCtx {
  /**
   * Kiểu đúng bằng `CanvasRenderingContext2D` để một ctx thật truyền vào được
   * mà không cần ép kiểu. Dùng `string` sẽ khiến `CanvasRenderingContext2D`
   * không gán được (thuộc tính của nó rộng hơn) — lỗi type này đã gặp thật.
   */
  fillStyle: string | CanvasGradient | CanvasPattern
  strokeStyle: string | CanvasGradient | CanvasPattern
  lineWidth: number
  fillRect(x: number, y: number, width: number, height: number): void
  beginPath(): void
  arc(x: number, y: number, radius: number, startAngle: number, endAngle: number): void
  fill(): void
  stroke(): void
}

export interface DrawBoardOptions {
  readonly board: Board
  /** Cạnh bàn, CSS px. */
  readonly side: number
  /** Nước vừa đi — vẽ vòng đánh dấu. Bỏ qua nếu nằm ngoài bàn. */
  readonly lastMove?: Position | null
}

/**
 * Vẽ toàn bộ bàn. Gọi lại từ đầu mỗi lần state đổi — không vẽ tăng dần.
 *
 * Vẽ lại từ đầu là quyết định có ý thức: bàn 19×19 đầy 361 quân đo được
 * **dưới 1ms** (test AC7), nên "tối ưu" bằng cách chỉ vẽ ô thay đổi sẽ thêm
 * state, thêm bug, và không ai đo được lợi ích.
 */
export function drawBoard(ctx: BoardCtx, options: DrawBoardOptions): void {
  const boardSize = options.board.length
  if (boardSize < 1) return

  const { side } = options
  // `!(side > 0)` bắt cả NaN — xem ghi chú ở `fitSide`.
  if (!(side > 0)) return

  const cellSize = cellSizeFor(side, boardSize)

  // 1) Toàn bộ canvas = màu đường kẻ. Đây sẽ thành viền ngoài 1px.
  ctx.fillStyle = BOARD_THEME.grid
  ctx.fillRect(0, 0, side, side)

  // 2) Ruột thụt vào 1px = màu giấy.
  ctx.fillStyle = BOARD_THEME.paper
  ctx.fillRect(GRID_LINE_WIDTH, GRID_LINE_WIDTH, side - 2 * GRID_LINE_WIDTH, side - 2 * GRID_LINE_WIDTH)

  // 3) Đường kẻ bên trong. Bỏ đường đầu (i=0) và cuối (i=n) vì viền đã vẽ ở (1).
  const lines = gridLines(side, boardSize)
  const half = GRID_LINE_WIDTH / 2

  ctx.fillStyle = BOARD_THEME.grid
  for (let i = 1; i < boardSize; i += 1) {
    const position = lines[i]
    if (position === undefined) continue

    // Dọc
    ctx.fillRect(position - half, 0, GRID_LINE_WIDTH, side)
    // Ngang
    ctx.fillRect(0, position - half, side, GRID_LINE_WIDTH)
  }

  // 4) Quân cờ.
  // NFR-A5 — phân biệt bằng HÌNH DẠNG, không chỉ màu: quân Đen có chấm trắng
  // ở tâm, quân Trắng trơn (chỉ có viền). Người mù màu / xem grayscale vẫn
  // đọc được bàn. Vẽ chấm bằng fillRect để không đổi số lệnh arc/stroke mà
  // các test AC3/AC4 đang khẳng định.
  const radius = stoneRadius(cellSize)
  const markSide = Math.max(2, radius * 0.5)

  for (let row = 0; row < boardSize; row += 1) {
    const line = options.board[row]
    if (line === undefined) continue

    for (let col = 0; col < boardSize; col += 1) {
      const cell = line[col]
      if (cell === null || cell === undefined) continue

      const rect = cellRect(side, boardSize, row, col)
      const cx = rect.x + rect.size / 2
      const cy = rect.y + rect.size / 2

      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, Math.PI * 2)
      ctx.fillStyle = cell === 'black' ? BOARD_THEME.black : BOARD_THEME.white
      ctx.fill()

      if (cell === 'black') {
        // Chấm ở tâm — khác hình dạng, không chỉ khác màu (NFR-A5).
        ctx.fillStyle = BOARD_THEME.blackMark
        ctx.fillRect(cx - markSide / 2, cy - markSide / 2, markSide, markSide)
      } else {
        // Quân Trắng cần viền, nếu không sẽ tan vào nền kem.
        ctx.strokeStyle = BOARD_THEME.whiteEdge
        ctx.lineWidth = Math.max(1, cellSize * 0.05)
        ctx.stroke()
      }
    }
  }

  // 5) Vòng đánh dấu nước cuối.
  const last = options.lastMove
  if (last === undefined || last === null) return
  if (last.row < 0 || last.row >= boardSize || last.col < 0 || last.col >= boardSize) return

  const rect = cellRect(side, boardSize, last.row, last.col)
  ctx.beginPath()
  ctx.arc(
    rect.x + rect.size / 2,
    rect.y + rect.size / 2,
    radius * LAST_MOVE_RING_RATIO,
    0,
    Math.PI * 2,
  )
  ctx.strokeStyle = BOARD_THEME.lastMove
  ctx.lineWidth = Math.max(1.5, cellSize * 0.07)
  ctx.stroke()
}
