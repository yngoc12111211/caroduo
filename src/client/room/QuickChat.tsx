'use client'

/**
 * Chat nhanh trong ván realtime — chọn câu dựng sẵn, gửi qua WS, hiện bong
 * bóng tạm thời cho cả hai bên (và khán giả).
 *
 * ── Vì sao không có ô nhập chữ ─────────────────────────────────────────────
 * Xem `shared/quick-chat.ts`: chỉ truyền `id`, không truyền văn bản tự do.
 * Người chơi ẩn danh (kể cả trẻ vị thành niên) ⇒ không có gì để kiểm duyệt.
 *
 * ── Vì sao panel đóng mặc định ─────────────────────────────────────────────
 * Trên màn 320px, 8 nút câu chat luôn mở sẽ đẩy bàn cờ xuống dưới màn hình
 * đầu. Một nút "Chat nhanh" 44px mở panel tại chỗ; chọn xong tự đóng.
 *
 * Khán giả (`myColor === null`) KHÔNG thấy nút gửi nhưng vẫn thấy bong bóng.
 */

import { memo, useState } from 'react'

import { QUICK_CHAT_MESSAGES, quickChatLine } from '../../shared/quick-chat'
import { tapButton } from '../ui/tap'

export interface IncomingChat {
  readonly id: string
  readonly player: 'black' | 'white'
  /** Tăng mỗi lần nhận để câu trùng vẫn bật lại bong bóng + reset timer. */
  readonly seq: number
}

export interface QuickChatProps {
  readonly myColor: 'black' | 'white' | null
  readonly incoming: IncomingChat | null
  /** Gửi câu chat; nút bị khoá khi `disabled`. */
  readonly onSend: (id: string) => void
  readonly disabled?: boolean
}

const toggleStyle: React.CSSProperties = {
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

const bubbleStyle: React.CSSProperties = {
  margin: 0,
  padding: '10px 12px',
  borderRadius: 8,
  background: '#eef4ef',
  color: '#1b2a22',
  font: '500 14px/1.4 system-ui, sans-serif',
}

const panelStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(132px, 1fr))',
  gap: 8,
}

const phraseStyle: React.CSSProperties = {
  ...tapButton,
  minHeight: 44,
  padding: '8px 10px',
  borderRadius: 8,
  border: '1px solid #c7d2c9',
  background: '#f7faf8',
  color: '#1b2a22',
  font: '600 13px/1.25 system-ui, sans-serif',
  cursor: 'pointer',
}

function QuickChatImpl({ myColor, incoming, onSend, disabled = false }: QuickChatProps) {
  const [open, setOpen] = useState(false)
  const announce = incoming === null
    ? null
    : quickChatLine(incoming.id, incoming.player, myColor)
  const canSend = myColor !== null

  const pick = (id: string): void => {
    setOpen(false)
    onSend(id)
  }

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {announce !== null ? (
        <p role="status" aria-live="polite" style={bubbleStyle}>
          {announce}
        </p>
      ) : null}
      {canSend ? (
        <>
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-controls="quick-chat-panel"
            disabled={disabled}
            style={toggleStyle}
          >
            <span aria-hidden="true">💬</span>
            <span>Chat nhanh</span>
          </button>
          {open ? (
            <div
              id="quick-chat-panel"
              role="group"
              aria-label="Chọn câu chat nhanh"
              style={panelStyle}
            >
              {QUICK_CHAT_MESSAGES.map((message) => (
                <button
                  key={message.id}
                  type="button"
                  onClick={() => pick(message.id)}
                  disabled={disabled}
                  style={phraseStyle}
                >
                  {message.text}
                </button>
              ))}
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  )
}

/**
 * `React.memo`: cha (`LiveRoom`) re-render mỗi giây khi đồng hồ lượt chạy.
 * Callback `sendChat` + các props khác ổn định giữa hai tick ⇒ không đối chiếu
 * lại nút/panel 8 câu chat mỗi giây (nhất là khi panel đang mở).
 */
export const QuickChat = memo(QuickChatImpl)
QuickChat.displayName = 'QuickChat'
