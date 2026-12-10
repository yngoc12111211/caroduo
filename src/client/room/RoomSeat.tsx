'use client'

/**
 * Nhận ghế vào phòng riêng — dùng cho CẢ HAI chế độ (3-4 realtime / 5-4
 * correspondence). Gọi `POST /api/rooms/[code]/seat` rồi `router.refresh()`.
 *
 * ── Tự nhận ghế khi vào link (F-04 AC1 "vào thẳng bàn") ───────────────────
 * Room `waiting` hoặc ván đã có 1 slot trống ⇒ tự nhận ghế NGAY khi mount.
 * Không cần nút trung gian; OG crawler không chạy JS nên không chiếm ghế.
 * `useRef` chặn double-call trong StrictMode (React gọi effect 2 lần).
 *
 * ── Vẫn giữ nút dự phòng ──────────────────────────────────────────────────
 * Nếu auto-seat lỗi (mạng, 409), hiện nút "Vào chơi" để người dùng thử lại.
 * Không render UUID hay trạng thái nội bộ.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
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

export interface RoomSeatProps {
  readonly code: string
  /** `true` ⇒ đang waiting HOẶC ván có slot trống ⇒ tự nhận ghế. */
  readonly active: boolean
  readonly label?: string
}

export function RoomSeat({
  code,
  active,
  label = 'Vào chơi',
}: RoomSeatProps) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const triedRef = useRef(false)
  const mountedRef = useRef(false)

  const takeSeat = useCallback(async (): Promise<boolean> => {
    if (busy) return false
    setBusy(true)
    setError('')
    try {
      const response = await fetch(`/api/rooms/${code}/seat`, { method: 'POST' })
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as {
          message?: string
          error?: string
        }
        // `room_unavailable` / `seat_failed` có `message` viết sẵn. Nhưng
        // `missing_player_id` (401) và `invalid_code` (400) KHÔNG có `message`
        // ⇒ bản cũ rơi vào "Thử lại." dù thử lại không bao giờ thành công
        // (cookie hết hạn thì phải tải lại trang). Dịch mã trước khi dùng câu
        // chung.
        setError(
          body.message ??
            apiErrorMessage(body.error, 'Không vào được phòng. Thử lại.'),
        )
        return false
      }
      router.refresh()
      return true
    } catch {
      setError('Mất kết nối. Thử lại.')
      return false
    } finally {
      setBusy(false)
    }
  }, [busy, code, router])

  useEffect(() => {
    if (!active || mountedRef.current) return
    mountedRef.current = true
    if (triedRef.current) return
    triedRef.current = true
    void takeSeat()
  }, [active, takeSeat])

  if (!active && error === '') return null

  return (
    <>
      <button
        type="button"
        onClick={() => void takeSeat()}
        disabled={busy}
        style={buttonStyle}
      >
        {busy ? 'Đang vào phòng…' : label}
      </button>
      {error !== '' ? (
        <p role="alert" style={{ color: '#7a1c12', font: '500 14px system-ui' }}>
          {error}
        </p>
      ) : null}
    </>
  )
}
