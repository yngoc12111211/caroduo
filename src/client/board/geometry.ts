/**
 * Hình học bàn cờ — toán thuần, không biết React, không biết DOM, không biết canvas.
 *
 * ── Vì sao tách riêng ──────────────────────────────────────────────────────
 * Mọi lỗi "chạm vào ô A lại ra ô B", "bàn lệch 1px khi xoay ngang", "quân cuối
 * cùng vẽ ra ngoài bàn" đều là lỗi số học. Số học test được trong 1ms nếu nó
 * không bị trộn với `ResizeObserver`, `getContext('2d')` và vòng đời React.
 *
 * ── Đơn vị ────────────────────────────────────────────────────────────────
 * Tất cả toạ độ ở đây là **CSS px**, gốc ở góc trên-trái của canvas. Việc nhân
 * `devicePixelRatio` nằm ở `syncCanvasSize` / `Board.tsx`, không ở đây.
 *
 * ── Ô, không phải giao điểm ───────────────────────────────────────────────
 * Caro Việt Nam chơi trên giấy ô ly: quân chiếm một **ô vuông**. Vì vậy ánh xạ
 * điểm → ô là chia lấy nguyên, không phải "tìm giao điểm gần nhất".
 */

import type { Position } from '../../shared/types'

/** Bán kính quân cờ theo tỉ lệ cạnh ô. Xem story 2-1 D7 để biết vì sao 0,42. */
export const STONE_RADIUS_RATIO = 0.42

function assertBoardSize(boardSize: number): void {
  if (!Number.isInteger(boardSize) || boardSize < 1) {
    throw new RangeError(`boardSize phải là số nguyên >= 1, nhận ${boardSize}`)
  }
}

/**
 * Cạnh bàn cờ (CSS px) vừa với container.
 *
 * Trả `0` khi container chưa có kích thước — `ResizeObserver` báo `0×0` ở lần
 * đầu trên một số trình duyệt. Trả 0 để tầng trên bỏ qua lần vẽ đó thay vì vẽ
 * bàn 0px (vô nghĩa nhưng không crash, nên khó phát hiện).
 *
 * Dùng `!(x > 0)` thay vì `x <= 0` để bắt cả `NaN`: `NaN <= 0` là `false`,
 * nên `x <= 0` sẽ để `NaN` lọt qua và `Math.min` trả `NaN` — bàn biến mất
 * không rõ lý do.
 */
export function fitSide(containerWidth: number, containerHeight: number): number {
  if (!(containerWidth > 0) || !(containerHeight > 0)) return 0
  return Math.min(containerWidth, containerHeight)
}

/** Cạnh một ô. Trả 0 khi `side <= 0` để tránh `Infinity` lan xuống tầng vẽ. */
export function cellSizeFor(side: number, boardSize: number): number {
  assertBoardSize(boardSize)
  if (!(side > 0)) return 0
  return side / boardSize
}

/** Hình chữ nhật của ô `(row, col)`, gốc trên-trái, đơn vị CSS px. */
export function cellRect(
  side: number,
  boardSize: number,
  row: number,
  col: number,
): { x: number; y: number; size: number } {
  const size = cellSizeFor(side, boardSize)
  return { x: col * size, y: row * size, size }
}

/**
 * Điểm `(x, y)` rơi vào ô nào.
 *
 * Trả `null` khi điểm nằm **ngoài** bàn — cố ý không kẹp về ô biên. Kẹp sẽ
 * khiến người dùng chạm ra ngoài bàn (viền trang, thanh cuộn) lại đặt được
 * quân ở ô biên gần nhất: một nước đi họ không hề muốn, và trên mobile ngón
 * tay che mất nên họ không thấy.
 */
export function cellAtPoint(
  side: number,
  boardSize: number,
  x: number,
  y: number,
): Position | null {
  assertBoardSize(boardSize)
  if (!(side > 0)) return null
  if (!(x >= 0) || !(y >= 0) || !(x < side) || !(y < side)) return null

  const size = side / boardSize
  // 0 <= x < side và size = side / boardSize > 0 ⇒ 0 <= x/size < boardSize,
  // nên `floor` luôn nằm trong [0, boardSize-1]. Không cần kẹp.
  return { row: Math.floor(y / size), col: Math.floor(x / size) }
}

/** Bán kính quân cờ. Nhỏ hơn nửa ô để còn thấy đường kẻ giữa hai quân. */
export function stoneRadius(cellSize: number): number {
  return cellSize * STONE_RADIUS_RATIO
}

/**
 * Toạ độ của `boardSize + 1` đường kẻ mỗi chiều.
 *
 * Tính `(i * side) / boardSize` chứ không phải `i * (side / boardSize)`:
 * với `side = 100, boardSize = 3`, cách sau cho đường cuối ở `100.00000000000001`
 * — lệch 1 phần triệu px, nhưng ở màn hình 3x thì thành lệch nửa pixel và
 * đường viền bị mờ.
 */
export function gridLines(side: number, boardSize: number): number[] {
  assertBoardSize(boardSize)

  const lines: number[] = []
  for (let i = 0; i <= boardSize; i += 1) {
    lines.push((i * side) / boardSize)
  }
  return lines
}

/**
 * Đặt backing store của canvas theo `devicePixelRatio`.
 *
 * Tách khỏi `Board.tsx` để test được không cần DOM: tham số chỉ cần hai thuộc
 * tính `width`/`height`. Trả về `dpr` đã dùng để tầng gọi biết cần
 * `setTransform` với giá trị nào.
 *
 * `Math.max(1, dpr)` vì `devicePixelRatio` có thể là `0` (một số môi trường
 * headless) hoặc `undefined`; cả hai sẽ làm canvas có kích thước 0 và không
 * bao giờ vẽ được.
 *
 * ── Chỉ gán khi kích thước ĐỔI (sửa 2026-12-31) ───────────────────────────
 * Gán `canvas.width`/`canvas.height` — kể cả khi gán đúng giá trị cũ — luôn
 * làm trình duyệt xoá sạch canvas và cấp phát lại backing store (vài trăm KB
 * tới vài MB trên màn Retina). Mỗi lần đổi state cha (đồng hồ lượt mỗi giây,
 * bong bóng chat…) lại gọi tầng vẽ ⇒ cấp phát lại liên tục dù bàn không đổi.
 * Giữ nguyên backing store khi kích thước đích không đổi; tầng vẽ (`drawBoard`)
 * luôn tự tô kín toàn bộ canvas nên không cần xoá thủ công.
 */
export function syncCanvasSize(
  canvas: { width: number; height: number },
  side: number,
  dpr: number,
): number {
  const effective = Math.max(1, Number.isFinite(dpr) ? dpr : 1)
  const pixels = Math.max(1, Math.round(side * effective))
  if (canvas.width !== pixels) canvas.width = pixels
  if (canvas.height !== pixels) canvas.height = pixels
  return effective
}
