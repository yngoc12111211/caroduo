/**
 * Hook nối máy_state `placement` vào timer và React.
 *
 * ── Hai bước dễ sai nhất ──────────────────────────────────────────────────
 *  1. `useState` cập nhật bất đồng bộ. Hai chạm liên tiếp có thể rơi cùng một
 *     tick, và handler chạm thứ hai đọc `state` từ render trước (vẫn thấy
 *     `pending = null`) ⇒ double-tap không bao giờ thành công. Dùng `ref` làm
 *     nguồn đọc trong handler, rồi `setState` để render lại.
 *  2. Timer cũ phải bị hủy mỗi khi re-arm, nếu không chạm A rồi chạm B sẽ có
 *     hai timer: timer A expire sau 1,5s và xóa cả preview của B.
 */

import { useCallback, useEffect, useRef, useState } from 'react'

import type { Position } from '../../shared/types'
import {
  DOUBLE_TAP_MS,
  INITIAL_PLACEMENT,
  placementReducer,
} from './placement'
import type { PlacementEvent, PlacementState } from './placement'

export interface UsePlacementOptions {
  readonly enabled: boolean
  readonly onPlace: (cell: Position) => void
}

export interface UsePlacementResult {
  readonly state: PlacementState
  readonly handleTap: (cell: Position | null, pointerType: 'mouse' | 'pen' | 'touch') => void
}

/**
 * `onPlace` được giữ trong ref để handler không phải tạo lại mỗi khi prop đổi
 * — nếu không, `handleTap` đổi identity, và effect vẽ của Board chạy lại vô
 * ích ở mỗi render của cha.
 */
export function usePlacement({ enabled, onPlace }: UsePlacementOptions): UsePlacementResult {
  const [state, setState] = useState<PlacementState>(INITIAL_PLACEMENT)
  const stateRef = useRef<PlacementState>(INITIAL_PLACEMENT)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const onPlaceRef = useRef(onPlace)
  // Timer gọi lại chính `dispatch`. Dùng ref trung gian để tránh tự tham
  // chiếu `dispatch` bên trong định nghĩa của nó (useCallback khó giải thích
  // với lint hơn là một ref rõ ràng).
  const dispatchRef = useRef<(event: PlacementEvent) => void>(() => undefined)

  useEffect(() => {
    onPlaceRef.current = onPlace
  }, [onPlace])

  const dispatch = useCallback((event: PlacementEvent) => {
    // Đọc ref, KHÔNG đọc `state` từ closure — xem ghi chú đầu file.
    const transition = placementReducer(stateRef.current, event)
    stateRef.current = transition.state
    setState(transition.state)

    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }

    if (transition.state.pending !== null) {
      timerRef.current = setTimeout(() => {
        timerRef.current = null
        dispatchRef.current({ type: 'expire', now: performance.now() })
      }, DOUBLE_TAP_MS)
    }

    // Gọi SAU khi đã cập nhật state — nếu onPlace lại dispatch event khác,
    // nó đọc được state đã reset.
    if (transition.place !== null) onPlaceRef.current(transition.place)
  }, [])

  dispatchRef.current = dispatch

  const handleTap = useCallback(
    (cell: Position | null, pointerType: 'mouse' | 'pen' | 'touch') => {
      if (!enabled) return
      dispatch({
        type: 'tap',
        cell,
        pointerType,
        now: performance.now(),
      })
    },
    [dispatch, enabled],
  )

  // enabled chuyển false (ván xong, spectator, reconnect…) ⇒ reset sạch.
  useEffect(() => {
    if (enabled) return

    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    stateRef.current = INITIAL_PLACEMENT
    setState(INITIAL_PLACEMENT)
  }, [enabled])

  // Dọn khi unmount — nếu không, timer có thể gọi onPlace sau khi component
  // đã biến mất.
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [])

  return { state, handleTap }
}
