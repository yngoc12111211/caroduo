'use client'

/**
 * Nút "Xin thua" — dùng chung cho phòng realtime (WS) và đánh theo lượt (REST).
 *
 * ── Hai bước để tránh bấm nhầm ─────────────────────────────────────────────
 * Xin thua kết thúc ván NGAY và không thể hoàn tác. Một nút nằm cạnh bàn cờ
 * trên điện thoại rất dễ bị chạm trúng khi đang tính nước. Vì vậy lần chạm đầu
 * chỉ mở khối xác nhận; phải chạm "Xác nhận xin thua" lần nữa mới gửi lệnh.
 *
 * Hành vi gửi (WebSocket / POST) do nơi dùng truyền vào qua `onResign` — nút
 * này không biết transport. Vùng chạm ≥ 44px (NFR-A2) lấy từ `tapButton`.
 */

import { useEffect, useRef, useState } from 'react'

import { tapButton } from '../ui/tap'

export interface ResignButtonProps {
  readonly onResign: () => void | Promise<void>
  readonly disabled?: boolean
}

const buttonStyle: React.CSSProperties = {
  ...tapButton,
  minHeight: 48,
  padding: '10px 14px',
  borderRadius: 8,
  border: '1px solid #c7d2c9',
  background: '#fff',
  color: '#7a1c12',
  font: '600 14px/1.2 system-ui, sans-serif',
  cursor: 'pointer',
}

const confirmStyle: React.CSSProperties = {
  ...buttonStyle,
  borderColor: '#7a1c12',
  background: '#7a1c12',
  color: '#fff',
}

const promptStyle: React.CSSProperties = {
  margin: 0,
  color: '#5a430c',
  font: '500 14px/1.5 system-ui, sans-serif',
}

export function ResignButton({ onResign, disabled = false }: ResignButtonProps) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const confirmRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (confirming) confirmRef.current?.focus()
  }, [confirming])

  async function confirm(): Promise<void> {
    if (busy || disabled) return
    setBusy(true)
    try {
      await onResign()
    } finally {
      setBusy(false)
      setConfirming(false)
    }
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        disabled={disabled}
        style={buttonStyle}
      >
        Xin thua
      </button>
    )
  }

  return (
    <div
      role="group"
      aria-label="Xác nhận xin thua"
      style={{ display: 'grid', gap: 8 }}
    >
      <p style={promptStyle}>Bạn chắc chắn xin thua? Đối thủ sẽ thắng ngay.</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          ref={confirmRef}
          type="button"
          onClick={() => void confirm()}
          disabled={busy || disabled}
          style={confirmStyle}
        >
          Xác nhận xin thua
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          disabled={busy}
          style={buttonStyle}
        >
          Hủy
        </button>
      </div>
    </div>
  )
}
