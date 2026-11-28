/**
 * Helper dựng thế cờ từ chuỗi ký tự — dùng cho test engine luật.
 *
 * ── Vì sao không dựng `Board` bằng tay ────────────────────────────────────
 * Một bàn 15×15 viết bằng mảng lồng nhau thì không ai đọc được, và không ai
 * kiểm tra được thế cờ có đúng ý hay không. Với ký tự:
 *
 *   const { board, move } = parseBoard([
 *     '. . . . . .',
 *     '. X X X X X',   ← 5 quân Đen
 *     '. . . . . .',
 *   ], 'X')
 *
 * thì test **đọc như hình vẽ**, và sai một ô là thấy ngay.
 *
 * Quy ước ký tự:
 *   `.`  ô trống
 *   `X`  quân Đen (black)
 *   `O`  quân Trắng (white)
 *   `x`  quân Đen — NHƯNG là nước đi vừa rồi (dùng để chỉ `move`)
 *   `o`  quân Trắng — NHƯNG là nước đi vừa rồi
 *
 * Chữ thường đánh dấu nước đi cuối cùng, nhờ đó test không phải tự đếm toạ độ.
 */

import type { Board, Cell, Player, Position } from '../../src/shared/types'

const BLACK_CHARS = 'Xx'
const WHITE_CHARS = 'Oo'
const EMPTY_CHARS = '.'

export interface ParsedBoard {
  readonly board: Board
  readonly move: Position
  readonly player: Player
  readonly size: number
}

/**
 * Dựng bàn cờ từ các hàng ký tự.
 *
 * Mỗi hàng là một chuỗi, các ô cách nhau bởi khoảng trắng (hoặc viết liền).
 * Phải có **đúng một** ký tự chữ thường — đó là nước đi vừa rồi.
 */
export function parseBoard(rows: ReadonlyArray<string>): ParsedBoard {
  // Cho phép viết "X X X" hoặc "XXX".
  const grid = rows.map((row) => row.replace(/\s+/g, ''))
  const size = grid[0]?.length ?? 0

  if (size === 0) throw new Error('Bàn rỗng.')

  for (const [index, row] of grid.entries()) {
    if (row.length !== size) {
      throw new Error(`Hàng ${index} dài ${row.length}, cần ${size}. Các hàng phải bằng nhau.`)
    }
  }

  // Ghi chú: bàn thật luôn vuông (15×15 hoặc 19×19). Test được phép vẽ hình
  // chữ nhật để ngắn gọn — engine không giả định bàn vuông, nó chỉ đọc toạ độ.

  let move: Position | null = null
  let player: Player | null = null

  const board: Cell[][] = grid.map((row, rowIndex) => {
    const line: Cell[] = []

    for (let colIndex = 0; colIndex < row.length; colIndex += 1) {
      const ch = row[colIndex] as string

      if (EMPTY_CHARS.includes(ch)) {
        line.push(null)
        continue
      }

      const isBlack = BLACK_CHARS.includes(ch)
      const isWhite = WHITE_CHARS.includes(ch)

      if (!isBlack && !isWhite) {
        throw new Error(`Ký tự không hiểu "${ch}" tại (${rowIndex},${colIndex})`)
      }

      line.push(isBlack ? 'black' : 'white')

      // Chữ thường = nước đi vừa rồi.
      if (ch === ch.toLowerCase() && ch !== ch.toUpperCase()) {
        if (move !== null) throw new Error('Có nhiều hơn một nước đi vừa rồi (chữ thường).')
        move = { row: rowIndex, col: colIndex }
        player = isBlack ? 'black' : 'white'
      }
    }

    return line
  })

  if (move === null || player === null) {
    throw new Error('Thiếu nước đi vừa rồi — cần đúng một ký tự chữ thường (x hoặc o).')
  }

  return { board, move, player, size }
}

/** Bàn trống `size × size` — dùng cho test dựng thế cờ bằng code. */
export function emptyBoard(size: number): Cell[][] {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => null as Cell))
}

/**
 * Đặt quân lên bàn (mutate). Chỉ dùng trong test — production dùng `Board`
 * bất biến.
 */
export function place(board: Cell[][], row: number, col: number, player: Player): Position {
  const line = board[row]
  if (line === undefined) throw new Error(`row ${row} ngoài bàn`)
  line[col] = player
  return { row, col }
}

/**
 * Sinh một ván dài **không bao giờ có 5 quân liền** — dùng cho test cần đi
 * nhiều nước (ván đầy, replay 225/361 nước).
 *
 * ── Vì sao cần helper này ─────────────────────────────────────────────────
 * Cách "điền bàn theo thứ tự hàng" (row-major) trông vô hại nhưng **sai**:
 * Đen nhận các ô có chỉ số chẵn, và đường chéo `(0,4),(1,3),(2,2),(3,1),(4,0)`
 * toàn chỉ số chẵn ⇒ Đen thắng ở nước 76. Đã dính lỗi này một lần ở story 1-6.
 *
 * ── Mẫu an toàn: `((row + 2*col) % 4) < 2` ────────────────────────────────
 * Kiểm cả 4 hướng, mỗi bước đi làm giá trị đổi một lượng khác nhau:
 *
 *   ngang  (col+1):  +2 mod 4  ⇒ ĐỔI MÀU mỗi ô        ⇒ tối đa 1 liền
 *   dọc    (row+1):  +1 mod 4  ⇒ đen,đen,trắng,trắng   ⇒ tối đa 2 liền
 *   chéo ↘ (+1,+1):  +3 mod 4  ⇒ đen,trắng,trắng,đen   ⇒ tối đa 2 liền
 *   chéo ↙ (+1,-1):  -1 mod 4  ⇒ như trên              ⇒ tối đa 2 liền
 *
 * Không hướng nào đạt 5 ⇒ không ai thắng, đi được tới khi bàn đầy.
 *
 * ── Số quân mỗi bên khớp luật ─────────────────────────────────────────────
 * Bàn 15×15 (225 ô lẻ): Đen 113, Trắng 112. Bàn 19×19 (361 ô lẻ): Đen 181,
 * Trắng 180. Nhờ vậy thứ tự nước đi xen kẽ Đen-Trắng hợp lệ từ đầu đến cuối.
 */
export function safeGameOrder(size: number): Array<readonly [number, number]> {
  const blackCells: Array<readonly [number, number]> = []
  const whiteCells: Array<readonly [number, number]> = []

  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      const cell: readonly [number, number] = [row, col]
      if ((row + 2 * col) % 4 < 2) blackCells.push(cell)
      else whiteCells.push(cell)
    }
  }

  if (blackCells.length !== whiteCells.length + 1) {
    throw new Error(
      `Mẫu sai: ${blackCells.length} Đen / ${whiteCells.length} Trắng — cần chênh đúng 1`,
    )
  }

  // Xen kẽ Đen-Trắng: b0, w0, b1, w1, ... , bN.
  const order: Array<readonly [number, number]> = []
  for (let i = 0; i < whiteCells.length; i += 1) {
    order.push(blackCells[i] as readonly [number, number])
    order.push(whiteCells[i] as readonly [number, number])
  }
  order.push(blackCells[blackCells.length - 1] as readonly [number, number])

  return order
}

/**
 * Đặt một chuỗi quân theo hướng, trả về vị trí **nước đi cuối**.
 *
 * Dùng để dựng "5 quân liền" mà không phải viết 5 dòng.
 */
export function placeRun(
  board: Cell[][],
  start: Position,
  dRow: number,
  dCol: number,
  length: number,
  player: Player,
): Position {
  let last: Position = start
  for (let i = 0; i < length; i += 1) {
    last = place(board, start.row + dRow * i, start.col + dCol * i, player)
  }
  return last
}
