'use client'

/**
 * Nút "Xóa dữ liệu của tôi" — F-13 AC5 / NFR-S6.
 *
 * Gọi POST /api/session/delete: server anonymize player trong DB rồi xoá cookie.
 * Cần xác nhận vì hành động không đảo ngược được từ phía người dùng (mã cũ mất,
 * lịch sử cũ không hiện nữa). Không tự gửi khi render — chỉ khi bấm.
 */

import { useState } from 'react'

import { apiErrorMessage } from '../../shared/api-error-copy'
import { tapLink } from '../ui/tap'

type Phase = 'idle' | 'busy' | 'done' | 'error'

export function DeleteDataButton() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [message, setMessage] = useState('')

  async function remove(): Promise<void> {
    if (phase === 'busy') return
    if (!window.confirm('Xóa dữ liệu của bạn? Mã ẩn danh hiện tại sẽ mất và không khôi phục được.')) {
      return
    }
    setPhase('busy')
    setMessage('')
    try {
      const response = await fetch('/api/session/delete', { method: 'POST' })
      const body = (await response.json()) as {
        ok?: boolean
        deletedAt?: string | null
        deadline?: string
        error?: string
      }
      if (!response.ok || body.ok !== true) {
        setPhase('error')
        // Bản cũ là `String(body.error ?? ...)` ⇒ cookie hết hạn thì người
        // chơi đọc đúng chữ "missing_player_id" trên nút xoá dữ liệu.
        setMessage(apiErrorMessage(body.error, 'Không xóa được. Thử lại sau.'))
        return
      }
      setPhase('done')
      setMessage('Đã xóa. Trang sẽ tải lại với mã mới.')
      window.setTimeout(() => window.location.assign('/'), 800)
    } catch {
      setPhase('error')
      setMessage('Không kết nối được máy chủ. Thử lại sau.')
    }
  }

  const label = phase === 'busy' ? 'Đang xóa…'
    : phase === 'done' ? 'Đã xóa'
    : 'Xóa dữ liệu của tôi'

  return (
    <span style={{ display: 'inline-grid', gap: 4 }}>
      <button
        type="button"
        onClick={() => void remove()}
        disabled={phase === 'busy' || phase === 'done'}
        style={{
          // NFR-A2: nút xoá dữ liệu là hành động không đảo ngược — người chơi
          // phải chạm trúng nó, không phải chạm trượt rồi tưởng không có nút.
          ...tapLink,
          padding: 0,
          border: 0,
          background: 'none',
          color: '#7a1c12',
          font: '600 14px/1.4 system-ui, sans-serif',
          textDecoration: 'underline',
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
