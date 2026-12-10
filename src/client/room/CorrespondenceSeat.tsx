'use client'

/**
 * Nút "Vào chơi" cho phòng correspondence CHƯA có ván — story 5-4.
 *
 * SSR `/r/[code]` chỉ đọc DB (3-1 D5): room `waiting` chưa có `games` nên chưa
 * biết ai là Đen/Trắng. Component này gọi `POST /api/rooms/[code]/seat` — server
 * tạo game + gán 2 slot trong 1 transaction, rồi `router.refresh()` để SSR
 * render lại bàn với màu đã xác định. Không mở WebSocket.
 */

import { useState } from 'react'
import { useRouter } from 'next/navigation'

import { apiErrorMessage } from '../../shared/api-error-copy'

const buttonStyle: React.CSSProperties = {
  minHeight: 48,
  padding: '12px 18px',
  borderRadius: 10,
  border: 0,
  background: '#1f7a3d',
  color: '#fff',
  font: '700 16px/1.2 system-ui, sans-serif',
  cursor: 'pointer',
}

export function CorrespondenceSeat({ code }: { readonly code: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function takeSeat() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const response = await fetch(`/api/rooms/${code}/seat`, { method: 'POST' })
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as {
          message?: string
          error?: string
        }
        // Cùng lỗi với `RoomSeat`: 401 `missing_player_id` / 400 `invalid_code`
        // không có `message` ⇒ phải dịch mã, không khuyên "Thử lại".
        setError(
          body.message ??
            apiErrorMessage(body.error, 'Không vào được phòng. Thử lại.'),
        )
        return
      }
      router.refresh()
    } catch {
      setError('Mất kết nối. Thử lại.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button type="button" onClick={() => void takeSeat()} disabled={busy} style={buttonStyle}>
        {busy ? 'Đang vào phòng…' : 'Vào chơi'}
      </button>
      {error !== '' ? <p role="alert" style={{ color: '#7a1c12', font: '500 14px system-ui' }}>{error}</p> : null}
    </>
  )
}
