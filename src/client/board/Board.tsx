'use client'

/**
 * Vỏ React của bàn cờ — nơi duy nhất trong `client/board` biết tới DOM.
 *
 * ── Trách nhiệm ───────────────────────────────────────────────────────────
 *   1. Đo kích thước thật của canvas (ResizeObserver).
 *   2. Đặt backing store theo devicePixelRatio (syncCanvasSize).
 *   3. Gọi drawBoard → drawPreview → drawFocus nếu có ô focus.
 *   4. Nhận pointerdown → map sang ô → đưa cho usePlacement.
 *   5. Render AccessibleGrid overlay (bàn phím + screen reader).
 *
 * Không có logic luật, không có logic hình học, không có logic double-tap —
 * cả ba đã ở tầng dưới và đã được test. File này chỉ nối dây.
 *
 * ── Vì sao đo bằng ResizeObserver, không phải window.innerWidth ───────────
 * `window.innerWidth` sai trong ba trường hợp có thật trên mobile:
 *   - xoay ngang: event `resize` đến trước khi layout xong ⇒ đo được số cũ;
 *   - bàn phím ảo mở: innerWidth không đổi nhưng vùng nhìn thấy đổi;
 *   - canvas nằm trong container có padding/sidebar: innerWidth lớn hơn.
 * ResizeObserver đo đúng phần tử cần đo.
 */

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type { Board as BoardState, Cell, GameState, Player, Position } from '../../shared/types'
import { AccessibleGrid } from './AccessibleGrid'
import { announcementOf, isFinished, lastMoveOf } from './board-view-state'
import { drawBoard } from './draw'
import { drawHighlight } from './draw-highlight'
import { drawFocus } from './draw-focus'
import { drawPreview } from './draw-preview'
import { cellAtPoint, fitSide, syncCanvasSize } from './geometry'
import { usePlacement } from './usePlacement'
import styles from './board.module.css'

/**
 * Bàn trống 15×15 — chỉ dùng khi caller vừa không truyền `state`, vừa không
 * truyền `board`. Đây là lỗi lập trình; bàn trống để component không crash,
 * nhưng không che giấu lỗi (caller đúng luôn truyền một trong hai).
 */
const EMPTY_BOARD: BoardState = Array.from({ length: 15 }, () =>
  Array.from({ length: 15 }, (): Cell => null),
)

export interface BoardProps {
  /**
   * Trạng thái bàn hiện tại. Không bị sửa tại đây.
   * Bắt buộc khi KHÔNG truyền `state`; khi có `state` thì bị bỏ qua.
   */
  readonly board?: BoardState
  /** Nước vừa đi, để vẽ vòng đánh dấu. */
  readonly lastMove?: Position | null
  /** Nhãn cho screen reader (NFR-A2). */
  readonly label?: string
  /** Được gọi khi người chơi xác nhận đặt quân. Không truyền ⇒ bàn chỉ xem. */
  readonly onPlace?: (cell: Position) => void
  /** Màu quân của người chơi, cho preview. Mặc định Đen. */
  readonly placementPlayer?: Player
  /** `false` ⇒ bỏ mọi tương tác và xóa preview (spectator, ván kết thúc). */
  readonly interactive?: boolean
  /** Thông báo cho screen reader qua `aria-live="polite"` (NFR-A2). */
  readonly announcement?: string
  /**
   * `true` ⇒ bàn bị khóa hoàn toàn (dialog kết quả đang mở): không nhận chuột,
   * bàn phím, và bị loại khỏi accessibility tree. Khác `interactive=false`
   * (spectator vẫn đọc được bàn).
   */
  readonly inactive?: boolean
  /**
   * Trạng thái do SERVER gửi xuống (đã dựng từ `move_log` bằng `replay()` ở core).
   * Khi có, `board`/`lastMove`/`announcement` prop bị bỏ qua — state là nguồn
   * sự thật duy nhất (NFR-S1). Client KHÔNG tự replay (I1).
   */
  readonly state?: GameState
  /**
   * Ô quân MỜ đang chờ server xác nhận (story 4-3). Vẽ SAU bàn, KHÔNG ghi vào
   * `state.board` — NFR-S1: state server vẫn là nguồn sự thật duy nhất.
   */
  readonly pending?: Position | null
  /** Màu của quân mờ. Mặc định theo `placementPlayer`. */
  readonly pendingPlayer?: Player
  /**
   * Ô thắng do SERVER xác định (story 7-4). Vẽ nền + viền đậm SAU khi vẽ bàn.
   * Không truyền ⇒ bàn bình thường. Board KHÔNG tự suy ô thắng (I1).
   */
  readonly highlight?: ReadonlyArray<Position>
}

function BoardImpl({
  board: boardProp,
  lastMove: lastMoveProp = null,
  label = 'Bàn cờ',
  onPlace,
  placementPlayer = 'black',
  interactive = true,
  announcement: announcementProp = '',
  inactive = false,
  state,
  pending = null,
  pendingPlayer: pendingPlayerProp,
  highlight,
}: BoardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [side, setSide] = useState(0)
  const [focusedCell, setFocusedCell] = useState<Position>({ row: 0, col: 0 })
  const [hasFocus, setHasFocus] = useState(false)

  // State server thắng prop-local. Path cũ (board/lastMove) vẫn nguyên cho các
  // story 2-1…2-4 dùng state local để test tương tác — additive, không breaking.
  const board = state?.board ?? boardProp ?? EMPTY_BOARD
  /**
   * `lastMoveOf` trả object MỚI mỗi lần gọi. Nếu tính thẳng trong thân render,
   * mỗi lần cha re-render (đồng hồ lượt mỗi giây, bong bóng chat…) `lastMove`
   * đổi identity ⇒ effect vẽ canvas chạy lại + `AccessibleGrid` (memo) bị vỡ
   * memo dù bàn không đổi. `useMemo` neo theo `state` (bất biến giữa 2
   * snapshot) để hai thứ đó đứng yên.
   */
  const lastMove = useMemo(
    () => (state !== undefined ? lastMoveOf(state) : lastMoveProp),
    [state, lastMoveProp],
  )
  const announcement = state !== undefined && announcementProp === ''
    ? announcementOf(state)
    : announcementProp

  const ended = state !== undefined && isFinished(state)
  const enabled =
    interactive && !inactive && !ended && pending === null && typeof onPlace === 'function'
  const { state: placement, handleTap } = usePlacement({
    enabled,
    onPlace: onPlace ?? (() => undefined),
  })

  // Đo kích thước. Chạy đúng một lần: observer tự báo lại mỗi khi đổi.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      setSide(fitSide(entry.contentRect.width, entry.contentRect.height))
    })

    observer.observe(canvas)
    return () => {
      observer.disconnect()
    }
  }, [])

  // Vẽ. Phụ thuộc board / lastMove / side / preview — KHÔNG phụ thuộc dpr
  // (xem story 2-1).
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || side <= 0) return

    const dpr = syncCanvasSize(canvas, side, window.devicePixelRatio)
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Sau setTransform, mọi toạ độ trong drawBoard là CSS px.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    drawBoard(ctx, { board, side, lastMove })

    // Ô thắng của replay (7-4) — vẽ ngay sau bàn, TRƯỚC preview để quân mờ
    // (nếu có) vẫn nằm trên cùng.
    if (highlight !== undefined && highlight.length > 0) {
      drawHighlight(ctx, { side, boardSize: board.length, cells: highlight })
    }

    // Preview là state CHƯA xác nhận ⇒ vẽ sau, nằm trên cùng (D6).
    if (placement.preview !== null) {
      drawPreview(ctx, {
        side,
        boardSize: board.length,
        cell: placement.preview,
        player: placementPlayer,
      })
    }

    // Quân mờ optimistic (4-3) vẽ sau cùng. Khác preview: đã qua double-tap,
    // đang chờ round-trip WS. Không ghi vào board state (NFR-S1).
    if (pending !== null) {
      drawPreview(ctx, {
        side,
        boardSize: board.length,
        cell: pending,
        player: pendingPlayerProp ?? placementPlayer,
      })
    }

    // Vòng focus của bàn phím — overlay DOM có opacity:0 nên ring CSS của nó
    // cũng vô hình; vẽ thêm vòng trên canvas để người nhìn thấy ô đang focus.
    if (hasFocus) {
      drawFocus(ctx, { side, boardSize: board.length, cell: focusedCell })
    }
  }, [
    board,
    board.length,
    side,
    lastMove,
    placement.preview,
    placementPlayer,
    pending,
    pendingPlayerProp,
    highlight,
    hasFocus,
    focusedCell,
  ])

  // Grid overlay: nhận focus từ bàn phím, cập nhật state để vẽ ring trên canvas.
  // Tab vào grid thì setHasFocus; mũi tên đổi ô ⇒ focus td mới. Dùng rAF để
  // chờ React render xong với tabIndex=0 ở ô mới (td cũ vừa mất tabIndex).
  // Callback giữ identity ổn định để `AccessibleGrid` (React.memo) bỏ qua các
  // lần cha re-render không liên quan tới bàn (đồng hồ lượt, thông báo…).
  const handleGridFocusCell = useCallback((cell: Position): void => {
    setHasFocus(true)
    setFocusedCell(cell)
  }, [])

  const handleGridBlur = useCallback((): void => {
    setHasFocus(false)
  }, [])

  /**
   * Giữ ref tới giá trị mới nhất để `handleGridTap` có identity bất biến. Nếu
   * đưa `board`/`enabled` vào deps, mỗi nước đi (board mới) callback đổi ⇒
   * `GridRow` memo vỡ hết dù phần lớn hàng không đổi.
   */
  const gridTapStateRef = useRef({ enabled, board, handleTap })
  gridTapStateRef.current = { enabled, board, handleTap }

  const handleGridTap = useCallback((cell: Position): void => {
    const current = gridTapStateRef.current
    if (!current.enabled) return
    const existing: Cell | undefined = current.board[cell.row]?.[cell.col]
    if (existing === null || existing === undefined) {
      current.handleTap(cell, 'mouse')
    }
  }, [])

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>): void => {
    if (inactive || !enabled) return

    const canvas = canvasRef.current
    if (!canvas || side <= 0) return

    const rect = canvas.getBoundingClientRect()
    const cell = cellAtPoint(
      side,
      board.length,
      event.clientX - rect.left,
      event.clientY - rect.top,
    )

    // Ô ngoài bàn hoặc đã có quân ⇒ bỏ qua hoàn toàn (D5). Kiểm ở đây chỉ để
    // không vẽ quân mờ chồng lên quân thật — server vẫn là nguồn quyết định (I4).
    if (cell === null) {
      handleTap(null, event.pointerType)
      return
    }
    const existing: Cell | undefined = board[cell.row]?.[cell.col]
    handleTap(existing === null || existing === undefined ? cell : null, event.pointerType)
  }

  return (
    <div className={styles.wrapper} inert={inactive} aria-hidden={inactive || undefined}>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        aria-hidden="true"
        data-testid="board-canvas"
        onPointerDown={handlePointerDown}
      />
      <AccessibleGrid
        board={board}
        lastMove={lastMove}
        preview={placement.preview}
        previewPlayer={placementPlayer}
        focusedCell={focusedCell}
        onFocusCell={handleGridFocusCell}
        onTap={handleGridTap}
        interactive={enabled}
        label={label}
        announcement={announcement}
        onGridBlur={handleGridBlur}
      />
    </div>
  )
}

/**
 * `React.memo`: cha (`LiveRoom`) re-render mỗi giây khi đồng hồ lượt chạy,
 * còn props của bàn (state server, pending, onPlace…) không đổi giữa hai mốc
 * giờ. So sánh nông chặn cả nhánh render của `Board` lẫn `AccessibleGrid`.
 */
export const Board = memo(BoardImpl)
Board.displayName = 'Board'
