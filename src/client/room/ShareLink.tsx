'use client'

/**
 * Link mời phòng + nút chép — dùng ở CẢ trang tạo phòng và trang phòng.
 *
 * ── Vì sao có component này (sửa 2026-12-15) ───────────────────────────────
 * Link mời là cơ chế phân phối DUY NHẤT của sản phẩm (không cài app, không
 * đăng ký). Trước đây chỉ trang `/new-room` có nút chép link, còn trang phòng
 * chỉ render ô link khi `!isPlaying` — nhưng ván realtime được tạo NGAY khi
 * người tạo mở link, nên ô link biến mất đúng lúc người chơi đang ngồi một
 * mình chờ đối thủ. Cách duy nhất còn lại là chép thanh địa chỉ.
 *
 * Ô link `readOnly` + `select()` khi focus: trên điện thoại, chạm một lần là
 * bôi đen toàn bộ link để chép tay nếu trình duyệt chặn Clipboard API.
 */

import { useState } from 'react'

export interface ShareLinkProps {
  readonly url: string
  /** Câu hướng dẫn phía trên ô link. */
  readonly hint?: string
}

const inputStyle: React.CSSProperties = {
  // NFR-A2: ô link đọc-only cao 41px (đo thật) — người chơi phải chạm vào để
  // bôi đen/chép tay khi clipboard bị chặn; nới lên 44px.
  minHeight: 44,
  padding: '10px 12px',
  borderRadius: 8,
  border: '1px solid #c7d2c9',
  background: '#fff',
  font: '400 14px/1.4 system-ui, sans-serif',
  color: '#1b2a22',
  width: '100%',
  boxSizing: 'border-box',
}

export function ShareLink({
  url,
  hint = 'Gửi link này cho bạn bè — họ mở là vào chơi ngay:',
}: ShareLinkProps) {
  const [message, setMessage] = useState('')

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(url)
      setMessage('Đã chép link — gửi cho bạn bè nhé.')
    } catch {
      // Trình duyệt chặn clipboard (không phải HTTPS, thiếu quyền) ⇒ vẫn có
      // đường chép tay: ô link đã bôi đen sẵn khi chạm.
      setMessage('Chọn link ở ô trên rồi chép thủ công.')
    }
  }

  return (
    <section style={{ display: 'grid', gap: 8 }}>
      <p style={{ margin: 0, color: '#5c6b61', font: '400 14px/1.5 system-ui, sans-serif' }}>
        {hint}
      </p>
      <input
        readOnly
        value={url}
        aria-label="Link phòng"
        onFocus={(event) => event.currentTarget.select()}
        style={inputStyle}
      />
      <button
        type="button"
        onClick={() => void copy()}
        style={{
          minHeight: 48,
          padding: '12px 16px',
          borderRadius: 8,
          border: '1px solid #1f7a3d',
          background: '#fff',
          color: '#1f7a3d',
          font: '700 15px/1.2 system-ui, sans-serif',
          cursor: 'pointer',
        }}
      >
        Chép link
      </button>
      {message !== '' ? (
        <p role="status" style={{ margin: 0, color: '#1f7a3d', font: '500 14px/1.5 system-ui, sans-serif' }}>
          {message}
        </p>
      ) : null}
    </section>
  )
}
