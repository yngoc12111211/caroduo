/**
 * Điều hướng focus bằng bàn phím — hàm thuần, không DOM.
 *
 * WAI-ARIA grid pattern: chỉ một ô có tabindex=0, mũi tên di chuyển focus
 * trong grid. Dừng ở biên, **không wrap** — wrap làm người dùng mất phương
 * hướng (không biết mình đang ở đầu hay cuối bàn).
 */

import type { Position } from '../../shared/types'

/** Các phím được xử lý. Trả `null` cho phím khác (để browser xử lý tiếp). */
export type FocusKey =
  | 'ArrowLeft'
  | 'ArrowRight'
  | 'ArrowUp'
  | 'ArrowDown'
  | 'Home'
  | 'End'
  | 'PageUp'
  | 'PageDown'

export const FOCUS_KEYS: ReadonlyArray<FocusKey> = [
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]

export function isFocusKey(value: string): value is FocusKey {
  return (FOCUS_KEYS as ReadonlyArray<string>).includes(value)
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * Xử lý một phím: nếu là phím điều hướng, tính ô mới rồi gọi `onFocus`.
 * Trả `true` để tầng gọi `preventDefault()` (không cho trang cuộn).
 *
 * Nhận `key: string` thay vì `FocusKey` để gọi trực tiếp từ `KeyboardEvent`.
 */
export function focusKeyDown(
  key: string,
  current: Position,
  boardSize: number,
  onFocus: (next: Position) => void,
): boolean {
  if (!isFocusKey(key)) return false
  onFocus(moveFocus(current, key, boardSize))
  return true
}

/**
 * Toạ độ mới sau khi nhấn `key`. Trả `null` nếu phím không thuộc grid —
 * tầng React khi đó không gọi `preventDefault()`, để Tab/Enter/Space vẫn đi
 * qua handler riêng.
 */
export function moveFocus(
  current: Position,
  key: FocusKey,
  boardSize: number,
): Position {
  switch (key) {
    case 'ArrowLeft':
      return { ...current, col: clamp(current.col - 1, 0, boardSize - 1) }
    case 'ArrowRight':
      return { ...current, col: clamp(current.col + 1, 0, boardSize - 1) }
    case 'ArrowUp':
      return { ...current, row: clamp(current.row - 1, 0, boardSize - 1) }
    case 'ArrowDown':
      return { ...current, row: clamp(current.row + 1, 0, boardSize - 1) }
    case 'Home':
      return { ...current, col: 0 }
    case 'End':
      return { ...current, col: boardSize - 1 }
    case 'PageUp':
      return { ...current, row: 0 }
    case 'PageDown':
      return { ...current, row: boardSize - 1 }
  }
}
