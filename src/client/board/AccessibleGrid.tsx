'use client'

/**
 * Overlay accessibility cho bàn cờ — `<table role="grid">` ẩn nhưng focus được.
 *
 * ── Vì sao cần overlay ────────────────────────────────────────────────────
 * `<canvas>` không có child nodes, nên screen reader chỉ đọc được một câu
 * `aria-label` duy nhất — không biết ô H8 có quân gì. Overlay DOM tạo ra
 * accessibility tree thật: 15 row × 15 gridcell, mỗi ô một `aria-label`.
 *
 * ── Kỹ thuật "ẩn nhưng accessible" ───────────────────────────────────────
 * `opacity: 0` + kích thước đúng ⇒ element vẫn trong accessibility tree và
 * nhận focus. KHÔNG dùng `display:none` / `visibility:hidden` (loại khỏi tree)
 * và KHÔNG clip (một số screen reader bỏ qua element bị clip).
 *
 * `pointer-events: none` để chuột đi xuyên qua tới canvas — overlay chỉ lo
 * bàn phím và ngữ nghĩa.
 *
 * ── Roving tabindex ──────────────────────────────────────────────────────
 * Chỉ ô đang focus có `tabIndex=0`, còn lại `-1`. Tab vào grid một lần, rồi
 * mũi tên đi bên trong — không phải Tab 225 lần.
 */

import { memo, useCallback, useRef } from 'react'
import type { KeyboardEvent } from 'react'

import type { Board, Cell, Player, Position } from '../../shared/types'
import { coordinateLabel } from '../../shared/notation-lite'
import { focusKeyDown } from './focus-navigation'
import styles from './accessible-grid.module.css'

export interface AccessibleGridProps {
  readonly board: Board
  readonly lastMove?: Position | null
  readonly preview?: Position | null
  readonly previewPlayer?: Player
  readonly focusedCell: Position
  readonly onFocusCell: (cell: Position) => void
  readonly onTap: (cell: Position) => void
  readonly interactive: boolean
  readonly label: string
  readonly announcement?: string
  readonly onGridBlur?: () => void
}

/**
 * Mã hoá một hàng bàn cờ thành chuỗi 1 ký tự/ô: `b` đen, `w` trắng, `.` trống.
 *
 * ── Vì sao chuỗi thay vì mảng `Cell[]` ────────────────────────────────────
 * `GridRow` bọc `React.memo`; so sánh chuỗi theo giá trị nghĩa là hàng không
 * đổi nội dung sẽ bị bỏ qua dù state server trả mảng `board` mới toanh sau mỗi
 * nước đi. Nhờ vậy chỉ 1–2 hàng (hàng nước mới, hàng focus cũ/mới) render
 * lại thay vì cả 15 hàng × 15 `<td>`.
 */
function encodeRow(line: ReadonlyArray<Cell>): string {
  let out = ''
  for (let col = 0; col < line.length; col += 1) {
    const cell = line[col]
    out += cell === 'black' ? 'b' : cell === 'white' ? 'w' : '.'
  }
  return out
}

function cellContents(key: string, col: number): string {
  const ch = key[col]
  return ch === 'b' ? 'quân đen' : ch === 'w' ? 'quân trắng' : 'trống'
}

function cellLabelFromKey(
  cells: string,
  row: number,
  col: number,
  size: number,
  lastCol: number,
  previewCol: number,
  previewPlayer: Player,
): string {
  const name = coordinateLabel(row, col, size) ?? `ô ${row + 1},${col + 1}`
  const parts = [`ô ${name}, ${cellContents(cells, col)}`]

  if (lastCol === col) {
    parts.push('nước vừa đi')
  }
  if (previewCol === col) {
    parts.push(
      `quân ${previewPlayer === 'black' ? 'đen' : 'trắng'} mờ, chạm lần nữa để đặt`,
    )
  }

  return parts.join(', ')
}

interface GridRowProps {
  readonly rowIndex: number
  /** Chuỗi `b`/`w`/`.` của hàng này (so sánh theo giá trị). */
  readonly cells: string
  readonly size: number
  /** Cột nước vừa đi NẾU nằm ở hàng này, `-1` nếu không. */
  readonly lastCol: number
  /** Cột quân mờ NẾU nằm ở hàng này, `-1` nếu không. */
  readonly previewCol: number
  readonly previewPlayer: Player
  /** Cột đang focus nếu focus nằm ở hàng này, `-1` nếu không. */
  readonly focusedCol: number
  readonly interactive: boolean
  readonly focusCell: (cell: Position) => void
  readonly moveFocus: (cell: Position) => void
  readonly onTap: (cell: Position) => void
}

const GridRow = memo(function GridRow({
  rowIndex,
  cells,
  size,
  lastCol,
  previewCol,
  previewPlayer,
  focusedCol,
  interactive,
  focusCell,
  moveFocus,
  onTap,
}: GridRowProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLTableCellElement>, col: number): void => {
    const handled = focusKeyDown(event.key, { row: rowIndex, col }, size, moveFocus)
    if (handled) {
      event.preventDefault()
      return
    }

    if (!interactive) return

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (cells[col] !== 'b' && cells[col] !== 'w') onTap({ row: rowIndex, col })
    }
  }

  const tds = []
  for (let col = 0; col < cells.length; col += 1) {
    const isFocused = focusedCol === col
    tds.push(
      <td
        key={col}
        role="gridcell"
        tabIndex={isFocused ? 0 : -1}
        className={styles.cell}
        aria-label={cellLabelFromKey(
          cells,
          rowIndex,
          col,
          size,
          lastCol,
          previewCol,
          previewPlayer,
        )}
        onFocus={() => focusCell({ row: rowIndex, col })}
        onKeyDown={(event) => handleKeyDown(event, col)}
      />,
    )
  }

  return <tr role="row">{tds}</tr>
})

function AccessibleGridImpl({
  board,
  lastMove = null,
  preview = null,
  previewPlayer = 'black',
  focusedCell,
  onFocusCell,
  onTap,
  interactive,
  label,
  announcement = '',
  onGridBlur,
}: AccessibleGridProps) {
  const size = board.length
  const tableRef = useRef<HTMLTableElement>(null)

  /**
   * focusKeyDown chỉ cập nhật state. Phải focus lại td thật sau khi React render
   * với tabIndex=0 ở ô mới — nếu không, focus vẫn nằm ở ô cũ và lần mũi tên tiếp
   * theo lại tính từ ô cũ.
   *
   * Callback ổn định (chỉ phụ thuộc `tableRef` + `onFocusCell`) để row memo
   * không bị vỡ khi lưới cha render lại.
   */
  const moveFocus = useCallback(
    (next: Position): void => {
      onFocusCell(next)
      requestAnimationFrame(() => {
        const cell = tableRef.current?.rows[next.row]?.cells[next.col]
        cell?.focus()
      })
    },
    [onFocusCell],
  )

  const rowKeys: string[] = []
  for (let row = 0; row < board.length; row += 1) {
    rowKeys.push(encodeRow(board[row] ?? []))
  }
  const lastRow = lastMove?.row ?? -1
  const lastCol = lastMove?.col ?? -1
  const previewRow = preview?.row ?? -1
  const previewCol = preview?.col ?? -1

  return (
    <>
    <table
      ref={tableRef}
      className={styles.grid}
      role="grid"
      aria-label={label}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          onGridBlur?.()
        }
      }}
    >
      <tbody>
        {rowKeys.map((cells, row) => (
          <GridRow
            key={row}
            rowIndex={row}
            cells={cells}
            size={size}
            // Chỉ hàng chứa ô vừa đi / quân mờ nhận cột khác `-1`; 13–14 hàng
            // còn lại giữ nguyên props ⇒ `memo` bỏ qua khi có nước mới.
            lastCol={lastRow === row ? lastCol : -1}
            previewCol={previewRow === row ? previewCol : -1}
            previewPlayer={previewPlayer}
            focusedCol={focusedCell.row === row ? focusedCell.col : -1}
            interactive={interactive}
            focusCell={onFocusCell}
            moveFocus={moveFocus}
            onTap={onTap}
          />
        ))}
      </tbody>
    </table>
    <div className={styles.live} aria-live="polite" aria-atomic="true">
      {announcement}
    </div>
    </>
  )
}

/**
 * `React.memo`: lưới có 225 `<td>` + closure `onKeyDown` + 225 `aria-label`.
 * Trước đây mỗi lần `LiveRoom` re-render (đồng hồ lượt đổi mỗi giây, bong
 * bóng chat, banner…) React đối chiếu lại toàn bộ 225 ô dù bàn không đổi.
 * `Board` đã giữ callback + `lastMove` ổn định nên so sánh nông của `memo`
 * chặn được các lần render không liên quan tới bàn.
 */
export const AccessibleGrid = memo(AccessibleGridImpl)
AccessibleGrid.displayName = 'AccessibleGrid'

/** Hiện overlay (dùng để test/host trong Board). */
export const GRID_ROLE = 'grid'
