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

type Phase = 'idle' | 'busy' | 'done' | 'error'

export interface RematchButtonProps {
  readonly code: string
}

/** Server ping mỗi 25s; im lặng quá ngưỡng này nghĩa là stream đã chết. */
const SSE_SILENCE_LIMIT_MS = 60_000
/** Poll chậm khi SSE không dùng được — 2 request/phút, không phải 30. */
const FALLBACK_POLL_MS = 30_000

export function RematchButton({ code }: RematchButtonProps) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [message, setMessage] = useState('')
  const mounted = useRef(true)
  const reloaded = useRef(false)

  // Đối thủ bấm "Đấu lại" ⇒ server phát sự kiện qua SSE ⇒ tab này tự tải lại.
  // Đang chờ = 0 request (khác hẳn 30 request/phút của bản poll cũ).
  useEffect(() => {
    mounted.current = true
    reloaded.current = false

    const reloadOnce = (): void => {
      if (reloaded.current) return
      reloaded.current = true
      window.location.reload()
    }

    let source: EventSource | null = null
    let silenceTimer: ReturnType<typeof setTimeout> | null = null
    let fallbackTimer: ReturnType<typeof setInterval> | null = null
    let disposed = false

    /** Poll chậm — chỉ dùng khi SSE không khả dụng. Không bật lại SSE. */
    const startFallback = (): void => {
      if (disposed || fallbackTimer !== null) return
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
    }

    const armSilenceTimer = (): void => {
      if (silenceTimer !== null) clearTimeout(silenceTimer)
      silenceTimer = setTimeout(startFallback, SSE_SILENCE_LIMIT_MS)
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

    const onRoomChanged = (): void => reloadOnce()

    // Mọi frame (kể cả `: ping` heartbeat) chứng minh stream còn sống.
    const onAnyMessage = (): void => armSilenceTimer()

    source.addEventListener('room_changed', onRoomChanged)
    source.addEventListener('message', onAnyMessage)
    source.addEventListener('open', () => armSilenceTimer())

    source.addEventListener('error', () => {
      // CLOSED = trình duyệt bỏ cuộc, không tự nối lại ⇒ sang poll chậm.
      if (source?.readyState === EventSource.CLOSED) startFallback()
    })

    armSilenceTimer()

    return () => {
      disposed = true
      mounted.current = false
      if (silenceTimer !== null) clearTimeout(silenceTimer)
      if (fallbackTimer !== null) clearInterval(fallbackTimer)
      source?.removeEventListener('room_changed', onRoomChanged)
      source?.removeEventListener('message', onAnyMessage)
      source?.close()
    }
  }, [code])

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
        setMessage({
          room_not_found: 'Phòng không còn tồn tại.',
          not_a_player: 'Bạn không tham gia ván này.',
          no_finished_game: 'Chưa có ván nào kết thúc trong phòng này.',
          unsupported_opening: 'Luật này chưa hỗ trợ đấu lại ở v1.',
          bad_mode: 'Phòng này không hỗ trợ đấu lại.',
        }[body.error ?? ''] ?? 'Không tạo được ván mới. Thử lại.')
        return
      }
      setPhase('done')
      setMessage(body.created === true ? 'Ván mới đã tạo — đổi bên đi trước.' : 'Đang vào ván mới…')
      window.location.reload()
    } catch {
      if (!mounted.current) return
      setPhase('error')
      setMessage('Không kết nối được máy chủ. Thử lại sau.')
    }
  }

  const label = phase === 'busy' ? 'Đang tạo ván…'
    : phase === 'done' ? 'Ván mới sẵn sàng'
    : 'Đấu lại (đổi bên)'

  return (
    <span style={{ display: 'inline-grid', gap: 4 }}>
      <button
        type="button"
        onClick={() => void rematch()}
        disabled={phase === 'busy' || phase === 'done'}
        style={{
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
