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

import { memo, useRef } from 'react'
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

function cellLabel(
  board: Board,
  row: number,
  col: number,
  lastMove: Position | null | undefined,
  preview: Position | null | undefined,
  previewPlayer: Player,
): string {
  const name = coordinateLabel(row, col, board.length) ?? `ô ${row + 1},${col + 1}`
  const cell: Cell | undefined = board[row]?.[col]
  const contents =
    cell === 'black' ? 'quân đen' : cell === 'white' ? 'quân trắng' : 'trống'

  const parts = [`ô ${name}, ${contents}`]

  if (lastMove && lastMove.row === row && lastMove.col === col) {
    parts.push('nước vừa đi')
  }
  if (preview && preview.row === row && preview.col === col) {
    parts.push(
      `quân ${previewPlayer === 'black' ? 'đen' : 'trắng'} mờ, chạm lần nữa để đặt`,
    )
  }

  return parts.join(', ')
}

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
   */
  const handleKeyDown = (event: KeyboardEvent<HTMLTableCellElement>, row: number, col: number) => {
    const handled = focusKeyDown(event.key, { row, col }, size, (next) => {
      onFocusCell(next)
      requestAnimationFrame(() => {
        const cell = tableRef.current?.rows[next.row]?.cells[next.col]
        cell?.focus()
      })
    })
    if (handled) {
      event.preventDefault()
      return
    }

    if (!interactive) return

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      const cell: Cell | undefined = board[row]?.[col]
      if (cell === null || cell === undefined) onTap({ row, col })
    }
  }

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
        {board.map((line, row) => (
          <tr key={row} role="row">
            {line.map((_cell, col) => {
              const isFocused = focusedCell.row === row && focusedCell.col === col
              return (
                <td
                  key={col}
                  role="gridcell"
                  tabIndex={isFocused ? 0 : -1}
                  className={styles.cell}
                  aria-label={cellLabel(board, row, col, lastMove, preview, previewPlayer)}
                  onFocus={() => onFocusCell({ row, col })}
                  onKeyDown={(event) => handleKeyDown(event, row, col)}
                />
              )
            })}
          </tr>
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
 * `React.memo`: lưới có 225 `<td>` + 225 closure `onKeyDown` + 225 `aria-label`.
 * Trước đây mỗi lần `LiveRoom` re-render (đồng hồ lượt đổi mỗi giây, bong
 * bóng chat, banner…) React đối chiếu lại toàn bộ 225 ô dù bàn không đổi.
 * `Board` đã giữ callback + `lastMove` ổn định nên so sánh nông của `memo`
 * chặn được các lần render không liên quan tới bàn.
 */
export const AccessibleGrid = memo(AccessibleGridImpl)
AccessibleGrid.displayName = 'AccessibleGrid'

/** Hiện overlay (dùng để test/host trong Board). */
export const GRID_ROLE = 'grid'
