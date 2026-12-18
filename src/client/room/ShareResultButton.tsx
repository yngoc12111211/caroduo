'use client'

/**
 * Nút "Chia sẻ kết quả" sau ván — Web Share API + fallback chép link.
 *
 * ── Vì sao fallback là chép link ─────────────────────────────────────────
 * `navigator.share` chỉ có trên mobile/HTTPS (desktop Firefox không có, một
 * số webview chặn). Không có fallback thì nút im lặng như hỏng. Chép lời nhắn
 * + link `/replay/<mã>` vào clipboard là hành vi quen thuộc và dùng được trên
 * mọi nền tảng; clipboard bị chặn thì hiện chính link để người chơi chép tay.
 *
 * Không bao giờ gửi UUID: caller chỉ truyền URL `/replay/<mã phòng>`.
 */

import { useState } from 'react'

import { tapButton } from '../ui/tap'

export interface ShareResultButtonProps {
  /** URL tuyệt đối của ván đã kết thúc (chỉ chứa mã phòng, không UUID). */
  readonly url: string
  /** Lời nhắn theo góc nhìn người xem. */
  readonly text: string
}

const buttonStyle: React.CSSProperties = {
  ...tapButton,
  minHeight: 48,
  padding: '12px 16px',
  borderRadius: 8,
  border: '1px solid #1f7a3d',
  background: '#1f7a3d',
  color: '#fff',
  font: '700 15px/1.2 system-ui, sans-serif',
  cursor: 'pointer',
  width: '100%',
  boxSizing: 'border-box',
}

const statusStyle: React.CSSProperties = {
  margin: 0,
  color: '#1f7a3d',
  font: '500 14px/1.5 system-ui, sans-serif',
  overflowWrap: 'anywhere',
}

export function ShareResultButton({ url, text }: ShareResultButtonProps) {
  const [status, setStatus] = useState('')

  async function share(): Promise<void> {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'CaroDuo', text, url })
        setStatus('Đã mở hộp thoại chia sẻ.')
        return
      } catch (err) {
        // Người dùng bấm hủy hộp thoại hệ thống — không phải lỗi.
        const name = typeof err === 'object' && err !== null && 'name' in err
          ? (err as { name?: unknown }).name
          : null
        if (name === 'AbortError') return
      }
    }
    try {
      if (typeof navigator.clipboard?.writeText !== 'function') {
        throw new Error('clipboard unavailable')
      }
      await navigator.clipboard.writeText(`${text} ${url}`)
      setStatus('Đã chép lời nhắn kèm link ván vào bộ nhớ tạm.')
    } catch {
      setStatus(`Không chép được tự động. Hãy chép link này: ${url}`)
    }
  }

  return (
    <section style={{ display: 'grid', gap: 8 }}>
      <button type="button" onClick={() => void share()} style={buttonStyle}>
        Chia sẻ kết quả
      </button>
      {status !== '' ? (
        <p role="status" style={statusStyle}>{status}</p>
      ) : null}
    </section>
  )
}
