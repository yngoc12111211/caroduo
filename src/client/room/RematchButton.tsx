'use client'

/**
 * Nút "Đấu lại" trên màn hình kết quả thật — F-18 AC2.
 *
 * Khác với demo `/board`: ở đây KHÔNG tự đổi bên ở client (I1 — client không
 * replay luật). Gọi POST /api/rooms/[code]/rematch; server tạo ván mới TRONG
 * CÙNG PHÒNG và đổi bên. Sau đó reload để SSR hydrate ván mới.
 *
 * Hai người có thể bấm gần như cùng lúc ⇒ endpoint idempotent (trả ván đang
 * chơi thay vì tạo ván thứ hai).
 *
 * ── Vì sao không poll, mà mở SSE ──────────────────────────────────────────
 * Bản trước poll `GET .../rematch` mỗi 2 giây. Đo 2026-12-02: mỗi tab ở màn
 * hình kết quả phát sinh **30 request/phút** chỉ để chờ. Với 200 người chơi
 * trong một sự kiện (chung một IP), con số đó chạm trần rate limit ngay.
 *
 * Nay tab chờ mở MỘT kết nối `GET .../events` (SSE) và server đẩy sự kiện khi
 * có ván mới. Đang chờ tốn 0 request; chỉ 1 kết nối HTTP giữ mở.
 *
 * ── Có đường lùi khi SSE bị chặn ──────────────────────────────────────────
 * Đo 2026-12-02: một số proxy/CDN (Cloudflare Quick Tunnel, một số corporate
 * proxy) đệm hoặc cắt stream SSE. Khi đó tab chờ sẽ im lặng mãi và người dùng
 * tưởng nút hỏng. Vì vậy:
 *   - SSE im lặng > 60s (server ping mỗi 25s) ⇒ coi là chết
 *   - `EventSource` đóng hẳn (readyState CLOSED) ⇒ coi là chết
 *   - Chết ⇒ chuyển sang **poll chậm 30s** (2 request/phút, không phải 30)
 *
 * Như vậy hạ tầng tốt thì gần 0 request, hạ tầng xấu vẫn hoạt động — thay vì
 * đánh đổi một trong hai.
 */

import { useEffect, useRef, useState } from 'react'

import { apiErrorMessage } from '../../shared/api-error-copy'
import { tapButton } from '../ui/tap'
import { startSseWatchdog, type SseWatchdog } from './sse-watchdog'

type Phase = 'idle' | 'busy' | 'done' | 'error'

export interface RematchButtonProps {
  readonly code: string
  /**
   * `true` ⇒ ván solo (người với AI). Không có đối thủ để chờ nên KHÔNG mở
   * SSE/poll: bấm nút là tạo ván AI mới ngay trong cùng phòng. Nhãn cũng khác
   * vì không có gì để "đổi bên" (AI luôn Trắng, người luôn Đen).
   */
  readonly ai?: boolean
  /**
   * `true` ⇒ giữa loạt Bo3/Bo5 (loạt chưa ngã ngũ): nút tạo VÁN KẾ TIẾP trong
   * cùng loạt (cùng `series_no`), không phải "Đấu lại" mở loạt mới.
   */
  readonly nextGame?: boolean
}

/**
 * Chưa có BYTE NÀO trong ngưỡng này ⇒ proxy đệm cả response, lùi sang poll.
 *
 * Đo 2026-12-02 bằng `curl -N` qua Cloudflare Quick Tunnel: header `200` về sau
 * 475ms nhưng body rỗng suốt 40s (chỉ nhận được khi stream đóng ở TTL 180s).
 * Người dùng đang nhìn màn hình kết quả nên không thể chờ 60s.
 */
const SSE_FIRST_BYTE_MS = 8_000
/** Server ping mỗi 25s; im lặng quá ngưỡng này nghĩa là stream đã chết. */
const SSE_SILENCE_LIMIT_MS = 60_000
/** Poll chậm khi SSE không dùng được — 2 request/phút, không phải 30. */
const FALLBACK_POLL_MS = 30_000

export function RematchButton({ code, ai = false, nextGame = false }: RematchButtonProps) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [message, setMessage] = useState('')
  const mounted = useRef(true)
  const reloaded = useRef(false)

  // Đối thủ bấm "Đấu lại" ⇒ server phát sự kiện qua SSE ⇒ tab này tự tải lại.
  // Đang chờ = 0 request (khác hẳn 30 request/phút của bản poll cũ).
  //
  // Ván AI: KHÔNG có đối thủ thứ hai ⇒ không có gì để chờ. Mở SSE ở đây chỉ
  // chiếm một stream (trần 500 toàn hệ thống) cho một sự kiện không bao giờ tới.
  useEffect(() => {
    mounted.current = true
    reloaded.current = false
    if (ai) return

    const reloadOnce = (): void => {
      if (reloaded.current) return
      reloaded.current = true
      window.location.reload()
    }

    let source: EventSource | null = null
    let fallbackTimer: ReturnType<typeof setInterval> | null = null
    let watchdog: SseWatchdog | null = null
    let disposed = false

    /** Poll chậm — chỉ dùng khi SSE không khả dụng. Không bật lại SSE. */
    const startFallback = (): void => {
      if (disposed || fallbackTimer !== null) return
      watchdog?.stop()
      source?.close()
      source = null
      const poll = async (): Promise<void> => {
        try {
          const response = await fetch(`/api/rooms/${code}/rematch`, { cache: 'no-store' })
          if (!response.ok) return
          const body = (await response.json()) as { status?: string }
          if (body.status === 'playing') reloadOnce()
        } catch {
          // Poll là lưới an toàn — lỗi mạng không làm hỏng màn hình kết quả.
        }
      }
      fallbackTimer = setInterval(() => void poll(), FALLBACK_POLL_MS)
      /**
       * Poll NGAY lần đầu (sửa 2026-12-08): SSE có thể đã chết trước khi
       * watchdog phát hiện (proxy đệm 8s, hoặc `EventSource` CLOSED ngay).
       * Bản cũ chỉ đặt `setInterval` nên lần kiểm đầu tiên tới sau 30s — trong
       * khi đối thủ có thể đã bấm "Đấu lại" từ lâu. Một request thêm KHÔNG đáng
       * kể (vẫn 2/phút) so với 30s người chơi nhìn màn hình kết quả đứng yên.
       */
      void poll()
    }

    try {
      source = new EventSource(`/api/rooms/${code}/events`)
    } catch {
      // Trình duyệt cổ bịt chặn EventSource ⇒ dùng poll chậm ngay.
      startFallback()
      return () => {
        disposed = true
      }
    }

    /**
     * Hai ngưỡng, không phải một (xem `sse-watchdog.ts`):
     *  - chưa có byte nào trong 8s  ⇒ proxy đệm response, bỏ SSE ngay
     *  - đã có frame rồi mà im 60s ⇒ stream chết giữa chừng
     *
     * Ngưỡng đầu ngắn vì người dùng đang nhìn màn hình kết quả; đo được qua
     * Cloudflare Quick Tunnel là header về ngay nhưng body rỗng 40s.
     */
    watchdog = startSseWatchdog({
      firstByteMs: SSE_FIRST_BYTE_MS,
      silenceMs: SSE_SILENCE_LIMIT_MS,
      onFallback: startFallback,
    })

    const onRoomChanged = (): void => reloadOnce()

    /**
     * Mọi frame THẬT chứng minh stream còn sống. Server phát `event: ping` mỗi
     * 25s (không phải comment `: ping` — comment không dispatch tới JS, nên
     * bản trước không bao giờ thấy nhịp tim và tự lùi về poll oan).
     */
    const onAnyFrame = (): void => watchdog?.onFrame()

    /**
     * Server tự đóng stream sau TTL (3 phút) để trả suất — cần thiết vì một số
     * proxy không lan truyền abort. `EventSource` sẽ tự nối lại ngay, nên đây
     * KHÔNG phải lỗi; chỉ cần không để bộ đếm im lặng bắn nhầm sang poll.
     */
    const onRecycle = (): void => watchdog?.onFrame()

    source.addEventListener('ready', onAnyFrame)
    source.addEventListener('ping', onAnyFrame)
    source.addEventListener('room_changed', onRoomChanged)
    source.addEventListener('message', onAnyFrame)
    source.addEventListener('recycle', onRecycle)

    /**
     * KHÔNG đăng ký `open` cho watchdog.
     *
     * `open` bắn khi HEADER tới, không phải khi có byte body. Proxy đệm response
     * vẫn trả header ngay (đo được: 475ms) rồi treo body 30s+. Nếu tính `open`
     * là "có frame" thì watchdog chuyển ngay sang ngưỡng im lặng 60s và mất hẳn
     * tác dụng của ngưỡng firstByte 8s — đúng lỗi mình vừa sửa.
     */

    source.addEventListener('error', () => {
      // CLOSED = trình duyệt bỏ cuộc, không tự nối lại ⇒ sang poll chậm.
      if (source?.readyState === EventSource.CLOSED) startFallback()
    })

    return () => {
      disposed = true
      mounted.current = false
      watchdog?.stop()
      if (fallbackTimer !== null) clearInterval(fallbackTimer)
      source?.removeEventListener('ready', onAnyFrame)
      source?.removeEventListener('ping', onAnyFrame)
      source?.removeEventListener('room_changed', onRoomChanged)
      source?.removeEventListener('message', onAnyFrame)
      source?.removeEventListener('recycle', onRecycle)
      source?.close()
    }
  }, [code, ai])

  async function rematch(): Promise<void> {
    if (phase === 'busy' || phase === 'done') return
    setPhase('busy')
    setMessage('')
    try {
      const response = await fetch(`/api/rooms/${code}/rematch`, { method: 'POST' })
      const body = (await response.json()) as {
        created?: boolean
        error?: string
      }
      if (!response.ok) {
        setPhase('error')
        // Trước đây file này có bảng nhãn RIÊNG (5 mã), trùng nội dung với
        // `shared/api-error-copy`. Hai bảng cho cùng một thứ ⇒ thêm mã mới ở
        // route là một nơi quên. Giờ chỉ còn một nguồn.
        setMessage(
          apiErrorMessage(body.error, 'Không tạo được ván mới. Thử lại.'),
        )
        return
      }
      setPhase('done')
      setMessage(body.created === true
        ? (ai
            ? 'Ván mới đã tạo — bạn vẫn đi Đen.'
            : nextGame
              ? 'Ván tiếp theo đã tạo — đổi bên đi trước.'
              : 'Ván mới đã tạo — đổi bên đi trước.')
        : 'Đang vào ván mới…')
      window.location.reload()
    } catch {
      if (!mounted.current) return
      setPhase('error')
      setMessage('Không kết nối được máy chủ. Thử lại sau.')
    }
  }

  const label = phase === 'busy' ? 'Đang tạo ván…'
    : phase === 'done' ? 'Ván mới sẵn sàng'
    : ai ? 'Đấu lại với AI'
    : nextGame ? 'Ván tiếp theo (đổi bên)'
    : 'Đấu lại (đổi bên)'

  return (
    <span style={{ display: 'inline-grid', gap: 4 }}>
      <button
        type="button"
        onClick={() => void rematch()}
        disabled={phase === 'busy' || phase === 'done'}
        style={{
          // NFR-A2: nút "Đấu lại" là hành động chính sau khi ván kết thúc —
          // đo thật 2026-12-15 chỉ cao 41px, thấp hơn ngưỡng chạm 44px.
          ...tapButton,
          padding: '10px 14px',
          borderRadius: 8,
          border: 0,
          background: '#1f7a3d',
          color: '#fff',
          font: '600 15px/1.4 system-ui, sans-serif',
          cursor: phase === 'busy' || phase === 'done' ? 'default' : 'pointer',
        }}
      >
        {label}
      </button>
      {message !== '' && (
        <span role="status" style={{ color: '#5c6b61', font: '400 13px/1.4 system-ui, sans-serif' }}>
          {message}
        </span>
      )}
    </span>
  )
}
