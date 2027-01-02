'use client'

/**
 * Đồng hồ lượt — component RIÊNG để nhịp đếm mỗi giây chỉ re-render đúng nó.
 *
 * Trước đây `LiveRoom` giữ `turnLeftSec` + `setInterval(250ms)` và setState mỗi
 * khi số giây hiển thị đổi ⇒ mỗi giây toàn bộ cây phòng (banner, chat nhanh,
 * nút, bàn…) được đối chiếu lại dù chỉ một dòng chữ đổi. Tách ra đây: cha chỉ
 * truyền `deadlineMs` (đổi khi có snapshot) + cờ `visible`, còn `leftSec` sống
 * trong component này. Cha chỉ cần một boolean `turnExpired` để khoá bàn/nút
 * (đổi đúng một lần khi về 0 hoặc khi có hạn mới).
 *
 * ── Vì sao `deadlineMs` tuyệt đối + tick 250ms ──────────────────────────────
 * Server gửi `turnRemainingMs` TƯƠNG ĐỐI; cha cộng `Date.now()` lúc nhận
 * snapshot để tránh lệch giờ máy. Tick 250ms rồi làm tròn LÊN ⇒ số giây hiện
 * đúng dù tab bị throttle (luôn tính lại từ `Date.now()`, không cộng dồn).
 */

import { useEffect, useState } from 'react'

export interface TurnClockProps {
  /** Hạn cuối trên đồng hồ máy (epoch ms); `null` = phòng không bật đồng hồ. */
  readonly deadlineMs: number | null
  /** Số giây còn lại ban đầu (SSR) — dùng cho lần render đầu / hydrate. */
  readonly initialLeftSec: number | null
  /** Chỉ hiện khi ván đang chơi và chưa chuyển sang màn kết quả. */
  readonly visible: boolean
  /** Báo cha khi trạng thái hết giờ đổi (true = 0 giây, false = còn giờ / tắt). */
  readonly onExpiredChange: (expired: boolean) => void
}

/** Chữ số + câu chữ, không dựa vào màu (NFR-A5). */
const turnClockStyle: React.CSSProperties = {
  padding: '8px 12px',
  borderRadius: 8,
  border: '1px solid #c7d2c9',
  background: '#eef4ef',
  color: '#1b2a22',
  font: '500 14px/1.4 system-ui, sans-serif',
}

const turnLowStyle: React.CSSProperties = {
  ...turnClockStyle,
  border: '1px solid #d7b36a',
  background: '#fff8e6',
  color: '#5a430c',
  fontWeight: 600,
}

const expiredBannerStyle: React.CSSProperties = {
  ...turnClockStyle,
  border: '1px solid #d7b36a',
  background: '#fff8e6',
  color: '#5a430c',
  fontWeight: 600,
}

export function TurnClock({
  deadlineMs,
  initialLeftSec,
  visible,
  onExpiredChange,
}: TurnClockProps) {
  const [leftSec, setLeftSec] = useState<number | null>(initialLeftSec)

  useEffect(() => {
    if (deadlineMs === null) {
      setLeftSec((prev) => (prev === null ? prev : null))
      return
    }
    const tick = () => {
      const sec = Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000))
      setLeftSec((prev) => (prev === sec ? prev : sec))
    }
    tick()
    const timer = setInterval(tick, 250)
    return () => clearInterval(timer)
  }, [deadlineMs])

  const expired = leftSec === 0
  useEffect(() => {
    onExpiredChange(expired)
  }, [expired, onExpiredChange])

  if (!visible || deadlineMs === null || leftSec === null) return null

  if (leftSec === 0) {
    return (
      <div style={expiredBannerStyle} role="alert">
        Hết giờ — đang chờ kết quả…
      </div>
    )
  }

  return (
    <p style={leftSec <= 5 ? turnLowStyle : turnClockStyle}>
      <span aria-hidden="true">⏱ </span>
      {leftSec <= 5
        ? `Sắp hết giờ — còn ${leftSec} giây`
        : `Lượt này còn ${leftSec} giây`}
    </p>
  )
}
