'use client'

/**
 * Nút "Đấu lại" trên màn hình kết quả thật — F-18 AC2.
 *
 * Khác với demo `/board`: ở đây KHÔNG tự đổi bên ở client (I1 — client không
 * replay luật). Gọi POST /api/rooms/[code]/rematch; server tạo ván mới TRONG
 * CÙNG PHÒNG và đổi bên. Sau đó reload để SSR hydrate ván mới.
 *
 * Hai người có thể bấm gần như cùng lúc ⇒ endpoint idempotent (trả ván đang
 * chơi thay vì tạo ván thứ hai). Poll GET mỗi 2s để người kia cũng tự chuyển.
 */

import { useEffect, useRef, useState } from 'react'

type Phase = 'idle' | 'busy' | 'done' | 'error'

export interface RematchButtonProps {
  readonly code: string
}

export function RematchButton({ code }: RematchButtonProps) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [message, setMessage] = useState('')
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Khi có ván mới (người kia bấm), tự tải lại — không bắt họ bấm cùng.
  useEffect(() => {
    const poll = async (): Promise<void> => {
      try {
        const response = await fetch(`/api/rooms/${code}/rematch`, { cache: 'no-store' })
        if (!response.ok) return
        const body = (await response.json()) as { status?: string }
        if (body.status === 'playing') {
          window.location.reload()
        }
      } catch {
        // Poll là tiện ích — lỗi mạng không làm hỏng màn hình kết quả.
      }
    }
    timerRef.current = setInterval(() => void poll(), 2000)
    return () => {
      if (timerRef.current !== null) clearInterval(timerRef.current)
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
