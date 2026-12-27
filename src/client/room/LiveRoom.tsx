'use client'

/**
 * Phòng chơi trực tiếp — story 4-3 D3/D4, reconnect 5-1.
 *
 * ── SSR trước, WS sau ─────────────────────────────────────────────────────
 * Server component `/r/[code]` đã replay + render bàn. Component này hydrate
 * lên, mở WS same-origin (browser tự gửi cookie `caroduo_pid` httpOnly), join
 * phòng và lấy `snapshot` MỚI NHẤT từ server. Client KHÔNG replay (I1) — chỉ
 * dùng `GameState` server gửi xuống.
 *
 * ── Optimistic ────────────────────────────────────────────────────────────
 * Chạm ô ⇒ reducer `place` NGAY (quân mờ). `move` từ server ⇒ `confirm` thay
 * toàn bộ state. `error` ⇒ `reject` xóa mờ + notice tiếng Việt.
 *
 * ── Reconnect (5-1) ───────────────────────────────────────────────────────
 * Socket đóng ⇒ backoff 250ms→4s (jitter), tối đa 8 lần. Mỗi lần nối lại chỉ
 * gửi `join` — server hydrate từ DB nên state luôn là mới nhất, kèm thông báo
 * "đã đồng bộ lại N nước bị lỡ". `online`/`visibilitychange` bỏ qua chờ.
 */

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'

import type { GameState, Position } from '../../shared/types'
import type { SeriesInfo } from '../../shared/series'
import { seriesProgressLine } from '../../shared/series-copy'
import { Board } from '../board/Board'
import {
  createOptimisticBoard,
  optimisticReducer,
} from './optimistic-board'
import {
  MAX_RECONNECT_ATTEMPTS,
  backoffDelay,
  connectionReducer,
  createConnectionState,
} from './reconnect'
import { SfxToggle } from '../music/SfxToggle'
import { playSfx, RESULT_SFX_DELAY_MS, stopSfx } from '../music/sfx-player'
import { takeQuickPlaySocket } from './quick-play'
import { QuickChat, type IncomingChat } from './QuickChat'
import { ResignButton } from './ResignButton'
import { tapButton } from '../ui/tap'
/**
 * Chỉ các message client CẦN — định nghĩa lại ở đây để giữ I1 (client không
 * import server/). Cùng shape với `ServerMessage` trong `server/ws/protocol.ts`.
 */
type WireMessage =
  | {
      readonly type: 'snapshot'
      readonly view: {
        readonly kind: string
        readonly state?: GameState
        readonly isAi?: boolean
        /** Thời gian còn lại của lượt (ms) — `null`/vắng = không có đồng hồ. */
        readonly turnRemainingMs?: number | null
        /** Trạng thái đấu loạt — `null`/vắng = ván đơn. */
        readonly series?: SeriesInfo | null
      }
    }
  | { readonly type: 'move' }
  | {
      readonly type: 'game_over'
      readonly code?: string
      readonly winner?: 'black' | 'white' | 'draw'
      readonly reason?: string
    }
  | { readonly type: 'match_timeout' }
  | { readonly type: 'matched' }
  | { readonly type: 'ai_thinking' }
  | { readonly type: 'peer_disconnected'; readonly graceMs: number }
  | { readonly type: 'chat'; readonly code: string; readonly id: string; readonly player: 'black' | 'white' }
  | { readonly type: 'peer_joined' | 'peer_left'; readonly count: number }
  | { readonly type: 'error'; readonly code: string; readonly reason?: string }
  | { readonly type: 'pong' }

/** Bong bóng chat nhanh tự tắt sau 6 giây — đủ đọc, không che bàn lâu. */
const CHAT_BUBBLE_MS = 6_000

export interface LiveRoomProps {
  readonly code: string
  /** State đã replay ở server, dùng để render ngay trước khi WS snapshot tới. */
  readonly initialState: GameState
  /** Màu của người chơi hiện tại; `null` = khán giả. */
  readonly playerColor: 'black' | 'white' | null
  /** `true` khi vào từ "Chơi ngay" — nhận lại socket đã matched (P0). */
  readonly reuseQuickPlaySocket?: boolean
  /**
   * `RoomView.playing.isAi` từ SSR — server đọc `games.is_ai`.
   *
   * Không có giá trị này thì banner "Đang chơi với AI" chỉ hiện SAU khung
   * `snapshot` đầu tiên, và không bao giờ hiện nếu socket không mở được. Đúng
   * thông tin đã có sẵn lúc render thì không cần chờ mạng.
   */
  readonly initialIsAi?: boolean
  /**
   * `RoomView.playing.turnRemainingMs` từ SSR — `null`/vắng = phòng không
   * bật đồng hồ lượt. Client cộng vào `Date.now()` của CHÍNH NÓ rồi tự đếm
   * (không dùng mốc tuyệt đối để tránh lệch giờ máy).
   */
  readonly initialTurnRemainingMs?: number | null
  /**
   * `RoomView.playing.series` từ SSR — Bo3/Bo5. `null`/vắng = ván đơn.
   * Màu tính theo ván hiện tại nên `seriesProgressLine(series, myColor)` đúng
   * ngay khi SSR và cập nhật theo snapshot.
   */
  readonly initialSeries?: SeriesInfo | null
}

const bannerStyle: React.CSSProperties = {
  padding: '10px 12px',
  borderRadius: 8,
  background: '#fff8e6',
  color: '#5a430c',
  font: '500 14px/1.4 system-ui, sans-serif',
}

const offlineBannerStyle: React.CSSProperties = {
  ...bannerStyle,
  background: '#fdecea',
  color: '#7a1c12',
}

/** Đồng hồ lượt — chữ số + câu chữ, không dựa vào màu (NFR-A5). */
const turnClockStyle: React.CSSProperties = {
  padding: '8px 12px',
  borderRadius: 8,
  border: '1px solid #c7d2c9',
  background: '#eef4ef',
  color: '#1b2a22',
  font: '500 14px/1.4 system-ui, sans-serif',
}

const turnLowStyle: React.CSSProperties = {
  ...turnClockStyle,
  border: '1px solid #d7b36a',
  background: '#fff8e6',
  color: '#5a430c',
  fontWeight: 600,
}

const expiredBannerStyle: React.CSSProperties = {
  ...turnClockStyle,
  border: '1px solid #d7b36a',
  background: '#fff8e6',
  color: '#5a430c',
  fontWeight: 600,
}

/**
 * Nút TRONG banner (match_timeout / peerGone) — trước đây dùng chung
 * `bannerStyle` của div nên chỉ cao ~40px (14px chữ + 20px padding), dưới
 * ngưỡng chạm 44px (NFR-A2). Chỉ lộ khi có timeout hoặc đối thủ rớt mạng.
 */
const bannerButtonStyle: React.CSSProperties = {
  ...bannerStyle,
  ...tapButton,
}

function wsUrl(): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}/ws`
}

export function LiveRoom({
  code,
  initialState,
  playerColor,
  reuseQuickPlaySocket,
  initialIsAi,
  initialTurnRemainingMs,
  initialSeries,
}: LiveRoomProps) {
  const [state, dispatch] = useReducer(optimisticReducer, initialState, createOptimisticBoard)
  const [connection, dispatchConnection] = useReducer(
    connectionReducer,
    undefined,
    createConnectionState,
  )
  const [peerCount, setPeerCount] = useState(0)
  /** Giá trị `peerCount` mới nhất ngoài closure (để nhận biết nhảy 1 → 2). */
  const peerCountRef = useRef(0)
  const [timedOut, setTimedOut] = useState(false)
  const [isAi, setIsAi] = useState(initialIsAi === true)
  const [series, setSeries] = useState<SeriesInfo | null>(initialSeries ?? null)
  const [aiThinking, setAiThinking] = useState(false)
  /** 5-2: đối thủ đang rớt — chờ hết grace mới cho "Nhận thắng". */
  const [peerGone, setPeerGone] = useState(false)
  const [claimable, setClaimable] = useState(false)
  const [incomingChat, setIncomingChat] = useState<IncomingChat | null>(null)
  /**
   * Đồng hồ lượt: hạn CUỐI trên đồng hồ máy (epoch ms), tính lại mỗi khi
   * snapshot tới. Server gửi `turnRemainingMs` TƯƠNG ĐỐI ⇒ không phụ thuộc
   * lệch giờ máy người chơi. `null` = phòng không bật đồng hồ.
   */
  const [turnDeadlineMs, setTurnDeadlineMs] = useState<number | null>(() =>
    initialTurnRemainingMs === undefined || initialTurnRemainingMs === null
      ? null
      : Date.now() + initialTurnRemainingMs,
  )
  /** Số giây còn lại làm tròn LÊN để hiện — `0` = đã hết (chờ server xử). */
  const [turnLeftSec, setTurnLeftSec] = useState<number | null>(() =>
    initialTurnRemainingMs === undefined || initialTurnRemainingMs === null
      ? null
      : Math.max(0, Math.ceil(initialTurnRemainingMs / 1000)),
  )
  const graceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  /** Bong bóng chat tự tắt — hủy khi có câu mới / unmount. */
  const chatTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const chatSeqRef = useRef(0)
  const socketRef = useRef<WebSocket | null>(null)
  /**
   * Đã nhận `game_over` — chốt một lần, không reload lặp.
   *
   * Bug #4 (sửa 2026-12-03): trước đây nhánh `game_over` chỉ tắt banner mất kết
   * nối. Bàn vẫn NHẬN CHẠM (vì `interactive` chỉ phụ thuộc `myColor`/kết nối),
   * và KHÔNG có màn hình kết quả — người chơi phải tự F5 mới thấy mình thắng,
   * nên F-18 AC1/AC2 hỏng hoàn toàn ở đường realtime.
   *
   * Màn hình kết quả đúng nằm ở SSR `/r/[code]` (đọc `games.status` từ DB, tô ô
   * thắng bằng engine ở server, có nút "Đấu lại" và rewarded hint). Client
   * KHÔNG được tự dựng lại kết quả (I1: không import `core/`), nên cách đúng là
   * tải lại trang một lần để server render. `reloadedRef` chặn vòng lặp.
   */
  const finishedRef = useRef(false)
  /** Hiện banner "đang mở kết quả" trong lúc chờ `location.reload()`. */
  const [finished, setFinished] = useState(false)
  /** Timer backoff đang chờ — hủy khi unmount hoặc reconnect ngay. */
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  /** Hàm mở socket mới, gán bởi effect; `null` trước mount / sau unmount. */
  const connectRef = useRef<(() => void) | null>(null)
  /** Timer chuyển màn kết quả sau khi phát tiếng thắng/thua — hủy khi unmount. */
  const reloadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // expectedMoveCount lấy TỪ SERVER (state.moves.length), không đếm local.
  const expectedRef = useRef(initialState.moves.length)
  // Chỉ đọc lúc mount — cờ thay đổi sau đó không được mở lại socket quick-play.
  const reuseQuickPlaySocketRef = useRef(reuseQuickPlaySocket)
  const myColor = playerColor
  /** Cho handler WS đọc màu hiện tại mà không phải đưa `myColor` vào deps effect. */
  const myColorRef = useRef(myColor)
  myColorRef.current = myColor
  const connected = connection.phase === 'online'

  useEffect(() => {
    expectedRef.current = state.serverState.moves.length
  }, [state.serverState.moves.length])

  // Đếm ngược đồng hồ lượt: tính lại từ hạn tuyệt đối mỗi 250ms, chỉ setState
  // khi số giây HIỂN THỊ đổi (tránh re-render 4 lần/giây).
  useEffect(() => {
    if (turnDeadlineMs === null) {
      setTurnLeftSec((prev) => (prev === null ? prev : null))
      return
    }
    const tick = () => {
      const sec = Math.max(0, Math.ceil((turnDeadlineMs - Date.now()) / 1000))
      setTurnLeftSec((prev) => (prev === sec ? prev : sec))
    }
    tick()
    const timer = setInterval(tick, 250)
    return () => clearInterval(timer)
  }, [turnDeadlineMs])

  useEffect(() => {
    let disposed = false
    let attempt = 0
    // Chỉ nhận socket quick-play ở LẦN MỞ ĐẦU. Các lần reconnect sau phải mở
    // socket mới — socket cũ đã thuộc về ván trước đó sau khi rời phòng.
    let canReuse = reuseQuickPlaySocketRef.current === true

    const clearRetry = () => {
      if (retryTimerRef.current !== null) {
        clearTimeout(retryTimerRef.current)
        retryTimerRef.current = null
      }
    }

    const scheduleRetry = (open: () => void) => {
      if (attempt >= MAX_RECONNECT_ATTEMPTS) {
        dispatchConnection({ type: 'give_up' })
        return
      }
      const delay = backoffDelay(attempt)
      attempt += 1
      clearRetry()
      retryTimerRef.current = setTimeout(open, delay)
    }

    /**
     * Ván vừa kết thúc ⇒ tải lại trang MỘT lần để SSR render màn hình kết quả
     * (bàn cuối + ô thắng + "Đấu lại"). Không tự dựng ở client: `core/` không
     * được import ở đây (I1), và kết quả thật phải đọc từ `games.status` trong
     * DB chứ không suy từ bàn (ván thắng do đối thủ rớt chỉ có vài nước).
     * `delayMs` > 0: chờ hiệu ứng thắng/thua kêu xong mới tải lại. Trong lúc
     * chờ, `finishedRef` đã bật ⇒ bàn khoá ngay (không nhận thêm nước) và
     * banner "đang mở kết quả" hiện thay vì màn hình đứng im.
     */
    const reloadForResult = (delayMs = 0): void => {
      if (finishedRef.current) return
      finishedRef.current = true
      setPeerGone(false)
      setClaimable(false)
      setFinished(true)
      if (graceTimerRef.current !== null) {
        clearTimeout(graceTimerRef.current)
        graceTimerRef.current = null
      }
      if (delayMs > 0) {
        reloadTimerRef.current = setTimeout(() => {
          reloadTimerRef.current = null
          if (!disposed) window.location.reload()
        }, delayMs)
        return
      }
      window.location.reload()
    }

    const open = () => {
      if (disposed) return
      clearRetry()
      // Ưu tiên socket đã matched từ "Chơi ngay": cùng kết nối ⇒ registry.attach
      // thấy previous === socket ⇒ KHÔNG terminate, KHÔNG markDisconnected.
      const reused = canReuse ? takeQuickPlaySocket(code) : null
      canReuse = false
      const socket = reused ?? new WebSocket(wsUrl())
      socketRef.current = socket

      // Socket tái sử dụng đã OPEN từ trước ⇒ `onopen` sẽ KHÔNG bao giờ chạy.
      // Phải gửi `join` ngay trong trường hợp này.
      const sendJoin = () => {
        if (disposed) return
        socket.send(JSON.stringify({ type: 'join', code }))
      }

      socket.onopen = () => {
        if (disposed) return
        attempt = 0
        dispatchConnection({ type: 'open' })
        // Server hydrate TỪ DB mỗi lần join ⇒ snapshot này là resync (5-1 D6).
        sendJoin()
      }

      // Socket quick-play đã OPEN từ trước ⇒ event `open` không bao giờ tới.
      if (reused !== null && socket.readyState === WebSocket.OPEN) {
        dispatchConnection({ type: 'open' })
        sendJoin()
      }

      socket.onmessage = (event: MessageEvent<string>) => {
        if (disposed) return
        let message: WireMessage
        try {
          message = JSON.parse(event.data) as WireMessage
        } catch {
          return
        }
        if (message.type === 'match_timeout') {
          setTimedOut(true)
          return
        }
        if (message.type === 'matched') {
          setTimedOut(false)
          // KHÔNG set `isAi` ở đây: `matched` không mang thông tin đó. Cờ này
          // lấy từ `snapshot.view.isAi` (server đọc `games.is_ai`), vì đường
          // chính `quick-play` → `matched` → `join` không đi qua handler
          // `play_ai` — nơi duy nhất từng set cờ này trước 2026-12-09.
          return
        }
        if (message.type === 'snapshot') {
          const fresh = message.view.state
          if (message.view.isAi !== undefined) setIsAi(message.view.isAi)
          if (message.view.series !== undefined) setSeries(message.view.series)
          // Đồng hồ lượt: mỗi snapshot (join/sau nước đi) là mốc mới nhất từ
          // server — tính lại hạn theo đồng hồ máy. View `finished`/`waiting`
          // không có trường này ⇒ giữ nguyên (ván xong sẽ reload ngay dưới).
          if (message.view.turnRemainingMs !== undefined) {
            const remaining = message.view.turnRemainingMs
            if (remaining === null) {
              setTurnDeadlineMs(null)
              setTurnLeftSec(null)
            } else {
              setTurnDeadlineMs(Date.now() + remaining)
              setTurnLeftSec(Math.max(0, Math.ceil(remaining / 1000)))
            }
          }
          if (fresh !== undefined) {
            // Có nước mới so với state đang hiển thị ⇒ tiếng đặt quân. Cập nhật
            // mốc NGAY để snapshot lặp lại cùng độ dài không kêu lần hai.
            if (fresh.moves.length > expectedRef.current) playSfx('place')
            expectedRef.current = fresh.moves.length
            dispatch({ type: 'reset', serverState: fresh })
            dispatchConnection({ type: 'snapshot', moves: fresh.moves.length })
            // Nước quyết định: server đã ghi xong, snapshot về với status kết
            // thúc. Chuyển sang màn hình kết quả SSR (xem `finishedRef`).
            if (fresh.status !== 'playing') reloadForResult()
          }
          return
        }
        if (message.type === 'move') {
          setAiThinking(false)
          // Server đã validate + append. Reconcile từ payload tối giản bằng cách
          // yêu cầu snapshot mới (full state từ server) — KHÔNG tự dựng state ở client.
          socket.send(JSON.stringify({ type: 'join', code }))
          return
        }
        if (message.type === 'ai_thinking') {
          setAiThinking(true)
          return
        }
        if (message.type === 'game_over') {
          setPeerGone(false)
          setClaimable(false)
          // Kết quả (thắng 5 quân / hòa / đối thủ rớt) chỉ được render ở SSR.
          // Người chơi nhận tiếng thắng/thua TRƯỚC khi trang tải lại; đối thủ
          // bỏ (disconnect) vẫn tính là thắng như DB ghi. Hòa/khán giả ⇒ im.
          const color = myColorRef.current
          if (color !== null && (message.winner === 'black' || message.winner === 'white')) {
            playSfx(message.winner === color ? 'win' : 'lose')
            reloadForResult(RESULT_SFX_DELAY_MS)
            return
          }
          reloadForResult()
          return
        }
        if (message.type === 'chat') {
          // Chỉ chấp nhận id có trong danh mục dựng sẵn — server đã kiểm, nhưng
          // client cũng không hiển thị chuỗi lạ nào từ mạng.
          // Tiếng chuông chỉ khi câu đó do đối thủ gửi (không tự kêu với câu mình).
          if (message.player !== myColorRef.current) playSfx('chat')
          chatSeqRef.current += 1
          const seq = chatSeqRef.current
          setIncomingChat({ id: message.id, player: message.player, seq })
          if (chatTimerRef.current !== null) clearTimeout(chatTimerRef.current)
          chatTimerRef.current = setTimeout(() => {
            chatTimerRef.current = null
            setIncomingChat((current) => (current?.seq === seq ? null : current))
          }, CHAT_BUBBLE_MS)
          return
        }
        if (message.type === 'peer_disconnected') {
          setPeerGone(true)
          setClaimable(false)
          if (graceTimerRef.current !== null) clearTimeout(graceTimerRef.current)
          graceTimerRef.current = setTimeout(() => setClaimable(true), message.graceMs)
          return
        }
        if (message.type === 'peer_joined' || message.type === 'peer_left') {
          const wasBelowTwo = peerCountRef.current < 2
          peerCountRef.current = message.count
          setPeerCount(message.count)
          // Đối thủ quay lại ⇒ ẩn banner "mất kết nối" (F-08 AC3).
          if (message.type === 'peer_joined' && message.count >= 2) {
            setPeerGone(false)
            setClaimable(false)
            if (graceTimerRef.current !== null) {
              clearTimeout(graceTimerRef.current)
              graceTimerRef.current = null
            }
            // Phòng riêng vừa đủ 2 người (người thứ 2 nhận ghế qua REST) ⇒
            // xin snapshot mới để nhận `turnRemainingMs` (đồng hồ lượt chỉ
            // bắt đầu khi đủ ghế) + state mới nhất. Chỉ gửi khi vừa chuyển
            // từ <2 lên ≥2: `join` lại phát `peer_joined` cho cả phòng, gửi
            // mỗi lần nhận sẽ thành vòng lặp vô hạn.
            if (wasBelowTwo) socket.send(JSON.stringify({ type: 'join', code }))
          }
          return
        }
        if (message.type === 'error') {
          dispatch({ type: 'reject', code: message.code, reason: message.reason })
        }
      }

      socket.onclose = () => {
        if (disposed) return
        socketRef.current = null
        dispatchConnection({ type: 'closed' })
        scheduleRetry(open)
      }

      socket.onerror = () => {
        // `close` luôn theo sau `error` — không xử lý gì thêm để tránh double retry.
      }
    }

    connectRef.current = () => {
      if (disposed) return
      attempt = 0
      const stale = socketRef.current
      socketRef.current = null
      clearRetry()
      if (stale !== null) {
        stale.onclose = null
        stale.close()
      }
      open()
    }

    open()

    // Fast path (5-1 D3): mạng có lại hoặc tab hiện lại ⇒ nối ngay, bỏ chờ.
    const onOnline = () => connectRef.current?.()
    const onVisible = () => {
      if (document.visibilityState === 'visible') connectRef.current?.()
    }
    // T3 keepalive: ping mỗi 60s để server idle-timeout 5 phút không cắt.
    const pingInterval = setInterval(() => {
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify({ type: 'ping' }))
      }
    }, 60_000)
    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      disposed = true
      clearInterval(pingInterval)
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onVisible)
      connectRef.current = null
      clearRetry()
      if (graceTimerRef.current !== null) {
        clearTimeout(graceTimerRef.current)
        graceTimerRef.current = null
      }
      if (chatTimerRef.current !== null) {
        clearTimeout(chatTimerRef.current)
        chatTimerRef.current = null
      }
      if (reloadTimerRef.current !== null) {
        clearTimeout(reloadTimerRef.current)
        reloadTimerRef.current = null
      }
      // Nhả AudioContext hiệu ứng khi rời phòng (không giữ node sau unmount).
      stopSfx()
      const socket = socketRef.current
      socketRef.current = null
      if (socket !== null) {
        socket.onclose = null
        socket.close()
      }
    }
    // `initialState` chỉ dùng lúc mount — WS snapshot sẽ thay sau.
  }, [code])

  const onPlace = useCallback((cell: Position) => {
    if (myColor === null || finishedRef.current) return
    const socket = socketRef.current
    if (socket === null || socket.readyState !== WebSocket.OPEN) {
      dispatch({ type: 'reject', code: 'OFFLINE' })
      return
    }
    dispatch({ type: 'place', cell, player: myColor })
    socket.send(JSON.stringify({
      type: 'move',
      col: cell.col,
      row: cell.row,
      expectedMoveCount: expectedRef.current,
    }))
  }, [myColor])

  const playAi = useCallback(() => {
    const socket = socketRef.current
    if (socket === null || socket.readyState !== WebSocket.OPEN) return
    setTimedOut(false)
    /**
     * KHÔNG set `isAi` tại đây (sửa 2026-12-09).
     *
     * Server gửi `snapshot` ngay sau `play_ai` với `view.isAi` đọc từ
     * `games.is_ai` — đó là nguồn sự thật. Set sớm thì khi request bị từ chối
     * (rate limit, ghép lỗi) banner "Đang chơi với AI" vẫn hiện trong khi người
     * chơi đang ở ván cũ: màn hình nói dối.
     */
    socket.send(JSON.stringify({ type: 'play_ai', ruleSet: 'vn', boardSize: 15 }))
  }, [])

  const keepWaiting = useCallback(() => {
    const socket = socketRef.current
    if (socket === null || socket.readyState !== WebSocket.OPEN) return
    setTimedOut(false)
    socket.send(JSON.stringify({ type: 'match', ruleSet: 'vn', boardSize: 15 }))
  }, [])

  const claimWin = useCallback(() => {
    const socket = socketRef.current
    if (socket === null || socket.readyState !== WebSocket.OPEN) return
    socket.send(JSON.stringify({ type: 'claim_win' }))
  }, [])

  const waitPeer = useCallback(() => {
    setPeerGone(false)
    setClaimable(false)
    if (graceTimerRef.current !== null) {
      clearTimeout(graceTimerRef.current)
      graceTimerRef.current = null
    }
  }, [])

  const resign = useCallback(() => {
    if (finishedRef.current) return
    const socket = socketRef.current
    if (socket === null || socket.readyState !== WebSocket.OPEN) {
      dispatch({ type: 'reject', code: 'OFFLINE' })
      return
    }
    socket.send(JSON.stringify({ type: 'resign' }))
  }, [])

  const sendChat = useCallback((id: string) => {
    const socket = socketRef.current
    if (socket === null || socket.readyState !== WebSocket.OPEN) return
    socket.send(JSON.stringify({ type: 'chat', id }))
  }, [])

  const turnExpired = turnDeadlineMs !== null && turnLeftSec === 0

  const announcement = useMemo(() => {
    if (finished) return 'Ván đã kết thúc, đang mở kết quả…'
    if (turnExpired) return 'Hết giờ — đang chờ kết quả…'
    if (state.notice !== '') return state.notice
    if (state.pending !== null) return 'Đang gửi nước đi…'
    return undefined
  }, [finished, turnExpired, state.notice, state.pending])

  return (
    <>
      {series !== null ? (
        <p style={{ margin: 0, font: '500 13px/1.5 system-ui, sans-serif', color: '#3d4c42' }}>
          {seriesProgressLine(series, myColor)}
        </p>
      ) : null}
      {finished ? (
        <div style={bannerStyle} role="status">Ván đã kết thúc — đang mở kết quả…</div>
      ) : null}
      {connection.phase === 'connecting' ? (
        <div style={bannerStyle} role="status">Đang kết nối…</div>
      ) : null}
      {connection.phase === 'reconnecting' ? (
        <div style={bannerStyle} role="status">
          Mất kết nối — đang thử lại (lần {connection.attempt}/{MAX_RECONNECT_ATTEMPTS})…
        </div>
      ) : null}
      {connection.phase === 'offline' ? (
        <div style={offlineBannerStyle} role="alert">
          Không kết nối lại được. Bàn vẫn giữ trạng thái cuối — tải lại trang để thử tiếp.
        </div>
      ) : null}
      {connection.resyncNotice !== '' ? (
        <div style={bannerStyle} role="status">{connection.resyncNotice}</div>
      ) : null}
      {timedOut ? (
        <div style={{ display: 'grid', gap: 8 }}>
          <div style={bannerStyle} role="status">
            Không tìm thấy đối thủ trong 15 giây. Bạn muốn thế nào?
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={playAi} style={bannerButtonStyle}>Chơi với AI</button>
            <button type="button" onClick={keepWaiting} style={bannerButtonStyle}>Tiếp tục chờ</button>
          </div>
        </div>
      ) : null}
      {peerGone ? (
        <div style={{ display: 'grid', gap: 8 }}>
          <div style={bannerStyle} role="status">
            {claimable
              ? 'Đối thủ đã mất kết nối quá 60 giây. Bạn muốn nhận thắng hay chờ tiếp?'
              : 'Đối thủ mất kết nối. Đang chờ họ quay lại…'}
          </div>
          {claimable ? (
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={claimWin} style={bannerButtonStyle}>Nhận thắng</button>
              <button type="button" onClick={waitPeer} style={bannerButtonStyle}>Tiếp tục chờ</button>
            </div>
          ) : null}
        </div>
      ) : null}
      {isAi ? (
        <div style={bannerStyle} role="status">
          Đang chơi với AI{aiThinking ? ' — AI đang suy nghĩ…' : ''}
        </div>
      ) : null}
      {state.notice !== '' ? (
        <div style={bannerStyle} role="alert">{state.notice}</div>
      ) : null}
      {peerCount > 0 ? (
        <div style={{ font: '400 13px/1.4 system-ui, sans-serif', color: '#666' }}>
          {peerCount} người trong phòng
        </div>
      ) : null}
      {!isAi ? (
        <QuickChat
          myColor={myColor}
          incoming={incomingChat}
          onSend={sendChat}
          disabled={!connected || finished || state.serverState.status !== 'playing'}
        />
      ) : null}
      {myColor !== null && !finished && state.serverState.status === 'playing' ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <ResignButton onResign={resign} disabled={!connected || turnExpired} />
          <SfxToggle />
        </div>
      ) : null}
      {turnLeftSec !== null && turnDeadlineMs !== null && !finished && state.serverState.status === 'playing' ? (
        turnLeftSec === 0 ? (
          <div style={expiredBannerStyle} role="alert">
            Hết giờ — đang chờ kết quả…
          </div>
        ) : (
          <p style={turnLeftSec <= 5 ? turnLowStyle : turnClockStyle}>
            <span aria-hidden="true">⏱ </span>
            {turnLeftSec <= 5
              ? `Sắp hết giờ — còn ${turnLeftSec} giây`
              : `Lượt này còn ${turnLeftSec} giây`}
          </p>
        )
      ) : null}
      <Board
        state={state.serverState}
        pending={state.pending}
        pendingPlayer={state.pendingPlayer}
        // Ván đã xong ⇒ khoá bàn: server sẽ từ chối mọi nước đi (GAME_OVER), và
        // quân mờ không bao giờ được xác nhận nên bàn sẽ "treo" cảm giác.
        // Hết giờ lượt ⇒ cũng khoá ngay (không gửi nước đi trễ).
        interactive={myColor !== null && connected && !finished && !turnExpired && state.serverState.status === 'playing'}
        onPlace={onPlace}
        announcement={announcement}
        label={`Bàn phòng ${code}`}
      />
    </>
  )
}
