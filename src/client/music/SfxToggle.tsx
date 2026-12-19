'use client'

/**
 * Nút bật/tắt hiệu ứng âm thanh (đặt quân / chat / thắng thua) — hiện trong
 * phòng realtime, cạnh "Xin thua".
 *
 * ── Vì sao hiệu ứng mặc định BẬT, khác nhạc nền (mặc định TẮT) ──────────────
 * Nhạc nền là âm thanh dài, tự phát khi mở trang ⇒ bất ngờ ở nơi công cộng.
 * Hiệu ứng chỉ kêu sau thao tác của chính người chơi (đặt quân, gửi chat) hoặc
 * khi đối thủ đi nước — ngắn, nhỏ, và người chơi luôn có nút này để tắt.
 * Lựa chọn nhớ riêng ở `caroduo_sfx` (xem `preference.ts`).
 *
 * Không tự phát gì khi mount: chỉ ghi/đọc localStorage. Vùng chạm ≥ 44px.
 */

import { useEffect, useState } from 'react'

import { readSfxPreference, writeSfxPreference } from './preference'
import { stopSfx } from './sfx-player'
import { tapButton } from '../ui/tap'

const buttonStyle: React.CSSProperties = {
  ...tapButton,
  minHeight: 48,
  padding: '10px 14px',
  borderRadius: 8,
  border: '1px solid #c7d2c9',
  background: '#fff',
  color: '#1b2a22',
  font: '600 14px/1.2 system-ui, sans-serif',
  cursor: 'pointer',
}

export function SfxToggle() {
  // Khởi tạo `true` (mặc định) rồi đọc localStorage sau mount để SSR và client
  // render giống nhau ở lần đầu (không lệch hydration).
  const [enabled, setEnabled] = useState(true)

  useEffect(() => {
    setEnabled(readSfxPreference())
  }, [])

  const toggle = (): void => {
    const next = !readSfxPreference()
    writeSfxPreference(next)
    if (!next) stopSfx()
    setEnabled(next)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      title="Hiệu ứng âm thanh"
      style={buttonStyle}
    >
      <span aria-hidden="true">{enabled ? '🔔' : '🔕'}</span>
      <span>Hiệu ứng: {enabled ? 'bật' : 'tắt'}</span>
    </button>
  )
}
