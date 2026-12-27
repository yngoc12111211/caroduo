'use client'

/**
 * Panel "phòng đã tạo" — mã phòng, link mời, và ĐƯỜNG VÀO PHÒNG.
 *
 * ── Vì sao tách ra (sửa 2026-12-15) ────────────────────────────────────────
 * Panel cũ chỉ có ô link + nút "Chép link", KHÔNG có link vào phòng. Người tạo
 * phòng xong bị kẹt: muốn chơi phải tự chép link rồi dán vào thanh địa chỉ.
 * Link mời vẫn cần (gửi bạn bè), nhưng bước tiếp theo của CHÍNH người tạo là
 * vào bàn — nên có nút chính "Vào phòng".
 *
 * Tách component để test được markup thật (SSR) thay vì quét source.
 */

import Link from 'next/link'

import { seriesLimitLabel, turnLimitLabel, type RoomSettings } from '../../shared/room-options'

export interface CreatedRoom {
  readonly code: string
  readonly url: string
  readonly settings: RoomSettings
  readonly label: string
}

export interface CreatedRoomPanelProps {
  readonly created: CreatedRoom
  /** Câu phản hồi sau khi chép link (rỗng = chưa chép). */
  readonly message: string
  readonly onCopy: () => void
}

const inputStyle: React.CSSProperties = {
  padding: '10px 12px',
  borderRadius: 8,
  border: '1px solid #c7d2c9',
  background: '#fff',
  font: '500 15px/1.4 system-ui, sans-serif',
  color: '#1b2a22',
  width: '100%',
  boxSizing: 'border-box',
}

export function CreatedRoomPanel({ created, message, onCopy }: CreatedRoomPanelProps) {
  return (
    <section
      aria-live="polite"
      style={{
        display: 'grid',
        gap: 10,
        padding: 16,
        borderRadius: 12,
        border: '1px solid #9ec5a9',
        background: '#f1f8f2',
      }}
    >
      <p style={{ margin: 0, font: '600 15px/1.4 system-ui, sans-serif', color: '#1b2a22' }}>
        Mã phòng: <strong style={{ fontSize: 26, letterSpacing: 3 }}>{created.code}</strong>
      </p>
      <p style={{ margin: 0, font: '400 14px/1.5 system-ui, sans-serif', color: '#3d4c42' }}>
        {created.label} · Bàn {created.settings.boardSize} × {created.settings.boardSize}
        {seriesLimitLabel(created.settings) !== null
          ? ` · ${seriesLimitLabel(created.settings)}`
          : ''}
        {turnLimitLabel(created.settings) !== null
          ? ` · ${turnLimitLabel(created.settings)}`
          : ''}
      </p>
      <input
        readOnly
        value={created.url}
        aria-label="Link phòng"
        onFocus={(event) => event.currentTarget.select()}
        style={inputStyle}
      />
      <button
        type="button"
        onClick={onCopy}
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
      <Link
        href={`/r/${created.code}`}
        style={{
          display: 'grid',
          placeItems: 'center',
          minHeight: 48,
          padding: '12px 16px',
          borderRadius: 8,
          border: 0,
          background: '#1f7a3d',
          color: '#fff',
          font: '700 16px/1.2 system-ui, sans-serif',
          textDecoration: 'none',
        }}
      >
        Vào phòng {created.code} →
      </Link>
      {message !== '' ? (
        <p role="status" style={{ margin: 0, color: '#1f7a3d', font: '500 14px/1.5 system-ui, sans-serif' }}>
          {message}
        </p>
      ) : null}
    </section>
  )
}
