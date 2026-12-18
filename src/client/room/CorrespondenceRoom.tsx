'use client'

/**
 * Phòng đánh theo lượt — story 5-4 (REST moves) + 5-5 (poll 15s / focus).
 * KHÔNG mở WebSocket.
 *
 * ── Khác `LiveRoom` ─────────────────────────────────────────────────────
 * Mỗi nước đi được POST ngay tới `/api/rooms/[code]/moves`. Server replay từ
 * move_log và trả `GameState` mới — client KHÔNG tự dựng state (I1/NFR-S1).
 * Đóng tab giữa chừng vẫn an toàn: mở lại link là SSR hydrate đúng trạng thái.
 * Không reconnect, không peer count, không "đối thủ mất kết nối" — những đó
 * chỉ có nghĩa với phòng realtime (5-1…5-3).
 *
 * ── Poll (5-5) ──────────────────────────────────────────────────────────
 * Mỗi 15s (và NGAY khi tab focus lại sau ≥500ms) GET `/state` để lấy nước của
 * đối thủ. `reset` thay toàn bộ serverState — KHÔNG tin state local. Dừng hẳn
 * khi ván kết thúc hoặc component unmount. AbortController hủy request cũ để
 * response trễ không ghi đè state mới.
 */

import { useCallback, useEffect, useReducer, useRef, useState } from 'react'

import type { GameState, Position } from '../../shared/types'
import { formatAbsoluteVi, moveTimeLabel } from '../../shared/relative-time'
import { Board } from '../board/Board'
import { createOptimisticBoard, optimisticReducer } from './optimistic-board'
import { ResignButton } from './ResignButton'
import {
  FOCUS_DEBOUNCE_MS,
  POLL_INTERVAL_MS,
  shouldRefetchOnFocus,
} from './correspondence-poll'

export interface CorrespondenceRoomProps {
  readonly code: string
  readonly initialState: GameState
  readonly playerColor: 'black' | 'white' | null
  /** Epoch ms của nước cuối — `null` nếu chưa ai đi. */
  readonly lastMoveAtMs: number | null
}

const bannerStyle: React.CSSProperties = {
  padding: '10px 12px',
  borderRadius: 8,
  background: '#eef4ef',
  color: '#1b2a22',
  font: '500 14px/1.4 system-ui, sans-serif',
}

const warnStyle: React.CSSProperties = {
  ...bannerStyle,
  background: '#fff8e6',
  color: '#5a430c',
}

interface MoveResponse {
  readonly state?: GameState
  readonly message?: string
  readonly error?: string
}

interface StateResponse {
  readonly state?: GameState
  readonly status?: string
  readonly lastMoveAtMs?: number | null
}

/** Dùng chung cho /moves và /state — trả state server mới hoặc null nếu lỗi. */
async function getServerState(
  url: string,
  init?: RequestInit,
): Promise<{ state: GameState; status: string; lastMoveAtMs: number | null } | null> {
  try {
    const response = await fetch(url, init)
    if (!response.ok) return null
    const body = (await response.json()) as MoveResponse & StateResponse
    if (body.state === undefined || body.state === null) return null
    return {
      state: body.state,
      status: typeof body.status === 'string' ? body.status : body.state.status,
      lastMoveAtMs: body.lastMoveAtMs ?? Date.now(),
    }
  } catch {
    return null
  }
}

export function CorrespondenceRoom({
  code,
  initialState,
  playerColor,
  lastMoveAtMs,
}: CorrespondenceRoomProps) {
  const [state, dispatch] = useReducer(optimisticReducer, initialState, createOptimisticBoard)
  const [savedNotice, setSavedNotice] = useState('')
  const [sending, setSending] = useState(false)
  const expectedRef = useRef(initialState.moves.length)
  const [lastMoveAt, setLastMoveAt] = useState(lastMoveAtMs)
  // 5-6 D2: tick mỗi phút để câu "X giờ trước" tự cập nhật dù không có nước
  // mới. KHÔNG fetch thêm — poll 15s đã lo phần dữ liệu.
  const [nowTick, setNowTick] = useState(() => Date.now())
  const gameOver = state.serverState.status !== 'playing'

  /**
   * Ván vừa kết thúc ⇒ tải lại MỘT lần để SSR render màn hình kết quả.
   *
   * Bug #4 nhánh 2 (sửa 2026-12-03): trước đây khi ván xong, `CorrespondenceRoom`
   * chỉ khoá bàn và dừng poll — người chơi KHÔNG thấy thắng/thua/hòa, không có
   * lý do, không có nút "Đấu lại" (F-18 AC1/AC2 hỏng). Màn hình kết quả đúng
   * nằm ở SSR `/r/[code]` (đọc `games.status` từ DB + tô ô thắng ở server), nên
   * cách đúng là reload một lần. Client không tự dựng kết quả (I1).
   */
  const reloadedRef = useRef(false)
  const [finishing, setFinishing] = useState(false)
  const reloadForResult = useCallback(() => {
    if (reloadedRef.current) return
    reloadedRef.current = true
    setFinishing(true)
    window.location.reload()
  }, [])

  // Poll (5-5) — refs để handler focus/interval không cần tạo lại effect mỗi render.
  const sendingRef = useRef(false)
  const hiddenAtRef = useRef<number | null>(null)
  const controllerRef = useRef<AbortController | null>(null)

  const poll = useCallback(async () => {
    if (sendingRef.current || gameOver) return
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    const result = await getServerState(`/api/rooms/${code}/state`, {
      signal: controller.signal,
    })
    if (result === null || controller.signal.aborted) return
    expectedRef.current = result.state.moves.length
    if (result.lastMoveAtMs !== null) setLastMoveAt(result.lastMoveAtMs)
    dispatch({ type: 'reset', serverState: result.state })
    // Đối thủ vừa đi nước quyết định — HOẶC ván kết thúc không qua nước đi
    // (đối thủ xin thua / bị sweep). Khi đó `state` replay vẫn mang
    // `status='playing'`; chỉ `body.status='finished'` của `/state` mới nói
    // ván đã xong ⇒ phải xét cả hai, không chỉ `state.status`.
    if (result.status !== 'playing' || result.state.status !== 'playing') reloadForResult()
  }, [code, gameOver, reloadForResult])

  useEffect(() => {
    if (gameOver) return
    const timer = setInterval(() => void poll(), POLL_INTERVAL_MS)

    function onVisibility() {
      if (document.hidden) {
        hiddenAtRef.current = Date.now()
        return
      }
      if (shouldRefetchOnFocus(Date.now(), hiddenAtRef.current, FOCUS_DEBOUNCE_MS)) {
        hiddenAtRef.current = null
        void poll()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      controllerRef.current?.abort()
    }
  }, [gameOver, poll])

  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 60_000)
    return () => clearInterval(timer)
  }, [])

  const onPlace = useCallback((cell: Position) => {
    if (playerColor === null || sendingRef.current) return
    dispatch({ type: 'place', cell, player: playerColor })
    sendingRef.current = true
    setSending(true)

    void (async () => {
      try {
        const response = await fetch(`/api/rooms/${code}/moves`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            col: cell.col,
            row: cell.row,
            expectedMoveCount: expectedRef.current,
          }),
        })
        const body = (await response.json()) as MoveResponse
        if (!response.ok || body.state === undefined) {
          dispatch({
            type: 'reject',
            code: typeof body.error === 'string' ? body.error : 'MOVE_REJECTED',
          })
          return
        }
        expectedRef.current = body.state.moves.length
        setLastMoveAt(Date.now())
        dispatch({ type: 'confirm', serverState: body.state })
        // Nước vừa đi làm ván KẾT THÚC ⇒ sang màn hình kết quả SSR, thay vì
        // để người chơi nhìn bàn đã khoá mà không biết mình thắng hay thua.
        if (body.state.status !== 'playing') {
          reloadForResult()
        } else {
          setSavedNotice('Đã lưu — đối thủ sẽ thấy nước này khi mở lại.')
        }
      } catch {
        dispatch({ type: 'reject', code: 'OFFLINE' })
      } finally {
        sendingRef.current = false
        setSending(false)
      }
    })()
  }, [code, playerColor, reloadForResult])

  const onResign = useCallback(async () => {
    if (playerColor === null || sendingRef.current || gameOver) return
    sendingRef.current = true
    setSending(true)
    try {
      const response = await fetch(`/api/rooms/${code}/resign`, { method: 'POST' })
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string }
        dispatch({
          type: 'reject',
          code: typeof body.error === 'string' ? body.error : 'INVALID_MESSAGE',
        })
        return
      }
      reloadForResult()
    } catch {
      dispatch({ type: 'reject', code: 'OFFLINE' })
    } finally {
      sendingRef.current = false
      setSending(false)
    }
  }, [code, gameOver, playerColor, reloadForResult])

  const lastMove = state.serverState.moves[state.serverState.moves.length - 1]
  const timeLine = moveTimeLabel(lastMove?.player, playerColor, lastMoveAt, nowTick)
  const absoluteTitle = lastMoveAt === null ? undefined : formatAbsoluteVi(lastMoveAt)

  return (
    <>
      <p
        title={absoluteTitle}
        style={{ margin: 0, color: '#5c6b61', font: '400 13px/1.5 system-ui, sans-serif' }}
      >
        {timeLine}
      </p>
      {savedNotice !== '' ? (
        <div style={bannerStyle} role="status">{savedNotice}</div>
      ) : null}
      {finishing ? (
        <div style={bannerStyle} role="status">Ván đã kết thúc — đang mở kết quả…</div>
      ) : null}
      {state.notice !== '' ? (
        <div style={warnStyle} role="alert">{state.notice}</div>
      ) : null}
      {playerColor !== null && !gameOver && !finishing ? (
        <ResignButton onResign={onResign} disabled={sending} />
      ) : null}
      <Board
        state={state.serverState}
        pending={state.pending}
        pendingPlayer={state.pendingPlayer}
        interactive={playerColor !== null && !sending && !gameOver}
        onPlace={onPlace}
        announcement={state.notice !== '' ? state.notice : undefined}
        placementPlayer={playerColor ?? 'black'}
        label={`Bàn phòng ${code} — đánh theo lượt`}
      />
    </>
  )
}
