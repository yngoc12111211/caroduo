'use client'

/**
 * Hộp kết quả ván cờ — F-18.
 *
 * ── Không tự đóng ─────────────────────────────────────────────────────────
 * Escape và click backdrop đều KHÔNG đóng dialog. PRD định nghĩa WCM là ván
 * "có kết quả và cả hai đã bấm xem" — để người chơi bấm nhầm làm mất kết quả
 * thì không tính được. Chỉ có 2 nút rõ ràng: Đấu lại / Về trang chủ.
 *
 * ── Focus trap tự viết ────────────────────────────────────────────────────
 * Chỉ 2 nút (+ slot ads tùy chọn). Cài focus-trap-react là overkill. Tab từ
 * nút cuối quay về nút đầu; Shift+Tab từ nút đầu tới nút cuối.
 *
 * ── onResultSeen chống StrictMode ─────────────────────────────────────────
 * React StrictMode chạy effect 2 lần ở dev. Guard bằng useRef theo resultId
 * để story 7-2 (đếm WCM) không đếm đôi.
 */

import { useEffect, useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

import type { ResultCopy } from '../../shared/result-copy'
import styles from './result-dialog.module.css'

export interface ResultDialogProps {
  readonly copy: ResultCopy
  /** Đổi id ⇒ coi như một kết quả mới, `onResultSeen` được gọi lại. */
  readonly resultId: string
  readonly onRematch: () => void
  readonly onHome: () => void
  readonly onResultSeen?: () => void
  /** Chỗ cho story 7-5 nhét nút rewarded ad — story này không render gì ở đây. */
  readonly beforeActions?: ReactNode
}

function focusable(node: HTMLElement): boolean {
  return !node.hasAttribute('disabled') && node.tabIndex >= 0
}

export function ResultDialog({
  copy,
  resultId,
  onRematch,
  onHome,
  onResultSeen,
  beforeActions,
}: ResultDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const seenRef = useRef<string | null>(null)

  // Focus nút đầu tiên khi mở. Không focus theo resultId đổi — kết quả mới
  // vẫn là cùng một dialog, giữ chỗ nút đang đứng nếu người dùng đang Tab.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const first = Array.from(dialog.querySelectorAll<HTMLElement>('button')).find(focusable)
    first?.focus()
  }, [])

  // Báo "đã xem" đúng một lần cho mỗi resultId, kể cả StrictMode double-effect.
  useEffect(() => {
    if (seenRef.current === resultId) return
    seenRef.current = resultId
    onResultSeen?.()
  }, [resultId, onResultSeen])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    // Escape cố ý KHÔNG đóng — xem ghi chú đầu file.
    if (event.key !== 'Tab') return

    const dialog = dialogRef.current
    if (!dialog) return

    const buttons = Array.from(dialog.querySelectorAll<HTMLElement>('button')).filter(focusable)
    if (buttons.length === 0) return

    const first = buttons[0]
    const last = buttons[buttons.length - 1]
    if (!first || !last) return

    const active = document.activeElement
    if (event.shiftKey && active === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && active === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <div className={styles.backdrop} data-testid="result-backdrop">
      <div
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-title"
        aria-describedby="result-reason"
        onKeyDown={handleKeyDown}
      >
        <h2 id="result-title" className={`${styles.title} ${styles[copy.tone]}`}>
          {copy.title}
        </h2>
        <p id="result-reason" className={styles.reason}>
          {copy.reason}
        </p>

        <div className={styles.actions}>
          {beforeActions}
          <button type="button" className={styles.primary} onClick={onRematch}>
            Đấu lại
          </button>
          <button type="button" className={styles.secondary} onClick={onHome}>
            Về trang chủ
          </button>
        </div>
      </div>
    </div>
  )
}
