'use client'

/**
 * Ô đặt tên hiển thị — F-14 AC5.
 *
 * ── Lỗi bắt được 2026-12-11 ────────────────────────────────────────────────
 * Story 7-1 ghi "AC5 — PASS" vì đã có `PATCH /api/player/name` + repo + 13 test
 * tích hợp. Nhưng KHÔNG client nào gọi route đó: `leaderboard/page.tsx` chỉ
 * hiện "Tên hiển thị: Người chơi Ẩn danh" như một dòng chữ chết, không nút,
 * không ô nhập. Người chơi không có cách nào đặt tên.
 *
 * Đây là bài học "export không có consumer là tính năng chưa nối dây" — test
 * tích hợp gọi thẳng route nên xanh, còn đường người dùng thì không tồn tại.
 *
 * ── Vì sao đặt ở `/leaderboard` ────────────────────────────────────────────
 * Đó là nơi duy nhất tên hiển thị có tác dụng nhìn thấy được. Đặt cạnh dòng
 * "Bạn: #…" nên người chơi hiểu ngay đổi tên để làm gì.
 */

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { apiErrorMessage } from '../../shared/api-error-copy'
import { tapButton } from '../ui/tap'

/** Phải khớp `MAX_DISPLAY_NAME` trong `server/repo/names.ts`. */
export const MAX_DISPLAY_NAME_UI = 24

export interface DisplayNameFormProps {
  /** Tên đang lưu (null = chưa đặt). KHÔNG phải chuỗi "Người chơi Ẩn danh". */
  readonly initialName: string | null
}

type Phase = 'idle' | 'saving' | 'error'

export function DisplayNameForm({ initialName }: DisplayNameFormProps) {
  const router = useRouter()
  const [name, setName] = useState(initialName ?? '')
  const [phase, setPhase] = useState<Phase>('idle')
  const [message, setMessage] = useState('')

  async function save(): Promise<void> {
    if (phase === 'saving') return
    setPhase('saving')
    setMessage('')
    try {
      const response = await fetch('/api/player/name', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      const body = (await response.json().catch(() => ({}))) as {
        name?: string | null
        displayName?: string
        error?: string
      }
      if (!response.ok) {
        setPhase('error')
        setMessage(apiErrorMessage(body.error, 'Không lưu được tên. Thử lại.'))
        return
      }
      setPhase('idle')
      /**
       * Tên nằm trong HTML SSR của trang (`weeklyTop` có cache 5 phút phía
       * server, `setDisplayName` đã xoá). `router.refresh()` lấy lại RSC để
       * dòng "Bạn: #…" hiện tên mới — không cần F5 và không mất vị trí cuộn.
       */
      router.refresh()
    } catch {
      setPhase('error')
      setMessage('Mất kết nối. Thử lại.')
    }
  }

  const label = phase === 'saving' ? 'Đang lưu…' : 'Lưu tên'

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
      style={{ display: 'grid', gap: 8 }}
    >
      <label
        htmlFor="display-name"
        style={{ font: '600 14px/1.4 system-ui, sans-serif', color: '#1b2a22' }}
      >
        Tên hiển thị trên bảng xếp hạng
      </label>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <input
          id="display-name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={MAX_DISPLAY_NAME_UI}
          placeholder="Người chơi Ẩn danh"
          autoComplete="nickname"
          style={{
            flex: '1 1 200px',
            minWidth: 0,
            // NFR-A2: ô nhập cao 43px (đo thật) — thêm 1px cho đủ ngưỡng chạm.
            minHeight: 44,
            padding: '10px 12px',
            borderRadius: 8,
            border: '1px solid #c7d2c9',
            background: '#fff',
            font: '500 15px/1.4 system-ui, sans-serif',
            color: '#1b2a22',
            boxSizing: 'border-box',
          }}
        />
        <button
          type="submit"
          disabled={phase === 'saving'}
          style={{
            ...tapButton,
            padding: '10px 18px',
            borderRadius: 8,
            border: 0,
            background: '#1f7a3d',
            color: '#fff',
            font: '600 15px/1.4 system-ui, sans-serif',
            cursor: phase === 'saving' ? 'default' : 'pointer',
          }}
        >
          {label}
        </button>
      </div>
      <span style={{ color: '#5c6b61', font: '400 12px/1.5 system-ui, sans-serif' }}>
        Tối đa {MAX_DISPLAY_NAME_UI} ký tự. Để trống nghĩa là ẩn danh.
        Tên chỉ là nhãn — không dùng để đăng nhập.
      </span>
      {message !== '' && (
        <span role="status" style={{ color: '#a4262c', font: '500 13px/1.4 system-ui, sans-serif' }}>
          {message}
        </span>
      )}
    </form>
  )
}
