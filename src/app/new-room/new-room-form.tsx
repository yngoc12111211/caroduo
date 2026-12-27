'use client'

/**
 * Form tạo phòng — story 3-2. Mobile-first, zero-friction: 4 nhóm lựa chọn
 * rồi 1 nút "Tạo phòng". Không render màn chơi (đó là 3-3).
 *
 * ── Không import core/rules (I1) ───────────────────────────────────────────
 * Dùng danh sách từ shared/room-options (đã có test parity với core).
 */

import { useState } from 'react'

import {
  BEST_OF_LABELS,
  DEFAULT_ROOM_SETTINGS,
  ROOM_BEST_OF,
  ROOM_MODES,
  ROOM_OPENINGS,
  ROOM_RULESETS,
  ROOM_TURN_SECONDS,
  TURN_SECONDS_LABELS,
  roomLabel,
  seriesLimitLabel,
  turnLimitLabel,
  type BestOf,
  type RoomMode,
  type RoomOpeningId,
  type RoomRulesetId,
  type RoomSettings,
  type TurnSeconds,
} from '../../shared/room-options'
import { apiErrorMessage } from '../../shared/api-error-copy'
import { BOARD_SIZES, type BoardSize } from '../../shared/types'

import { CreatedRoomPanel, type CreatedRoom } from './created-room-panel'

type Phase = 'editing' | 'submitting' | 'created' | 'error'

const inputStyle: React.CSSProperties = {
  // NFR-A2: ô chọn cao 43px (đo thật) ⇒ đủ 44px mới chạm chắc trên điện thoại.
  minHeight: 44,
  padding: '10px 12px',
  borderRadius: 8,
  border: '1px solid #c7d2c9',
  background: '#fff',
  font: '500 15px/1.4 system-ui, sans-serif',
  color: '#1b2a22',
  width: '100%',
  boxSizing: 'border-box',
}

export function NewRoomForm() {
  const [settings, setSettings] = useState<RoomSettings>(DEFAULT_ROOM_SETTINGS)
  const [phase, setPhase] = useState<Phase>('editing')
  const [created, setCreated] = useState<CreatedRoom | null>(null)
  const [message, setMessage] = useState('')

  function select<K extends keyof RoomSettings>(key: K, value: RoomSettings[K]): void {
    setSettings((prev) => {
      const next = { ...prev, [key]: value }
      // Đánh theo lượt lưu nhiều ngày — đồng hồ 15/30/60 giây và đấu loạt vô
      // nghĩa ở đó. Reset ngay ở client để payload gửi lên luôn nhất quán với
      // server (`isImplementedSettings` từ chối correspondence + bestOf > 1).
      if (key === 'mode' && value !== 'realtime') {
        next.turnSeconds = 0
        next.bestOf = 1
      }
      return next
    })
    if (phase === 'created') {
      setCreated(null)
      setPhase('editing')
      // Đổi lựa chọn ⇒ panel (và câu "Đã chép link…") không còn đúng nữa.
      setMessage('')
    }
  }

  async function submit(): Promise<void> {
    setPhase('submitting')
    setMessage('')
    try {
      const response = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(settings),
      })
      const body = (await response.json()) as CreatedRoom & { error?: string; note?: string }
      if (!response.ok) {
        setPhase('error')
        // `note` là câu server viết sẵn cho người chơi (rate limit có số giây
        // cụ thể) ⇒ ưu tiên. Không có `note` thì dịch mã lỗi; KHÔNG BAO GIỜ
        // render `body.error` thô — người chơi sẽ đọc "invalid_settings".
        setMessage(
          body.note ??
            apiErrorMessage(body.error, 'Không tạo được phòng. Thử lại nhé.'),
        )
        return
      }
      setCreated(body)
      setPhase('created')
    } catch {
      setPhase('error')
      setMessage('Mạng không ổn — kiểm tra kết nối rồi bấm lại.')
    }
  }

  async function copyLink(): Promise<void> {
    if (created === null) return
    try {
      await navigator.clipboard.writeText(created.url)
      setMessage('Đã chép link — gửi cho bạn bè nhé.')
    } catch {
      // Headless/browser từ chối clipboard ⇒ vẫn để người dùng chọn tay.
      setMessage('Chọn link ở ô trên rồi chép thủ công.')
    }
  }

  return (
    <section style={{ display: 'grid', gap: 18 }}>
      <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 8 }}>
        <legend style={{ font: '700 15px/1.4 system-ui, sans-serif', color: '#1b2a22', padding: 0 }}>
          Chế độ chơi
        </legend>
        {ROOM_MODES.map((option) => (
          <label key={option.id} style={labelStyle}>
            <input
              type="radio"
              name="mode"
              value={option.id}
              checked={settings.mode === option.id}
              onChange={() => select('mode', option.id as RoomMode)}
            />
            <span>
              <strong>{option.label}</strong>
              <small style={{ display: 'block', color: '#5c6b61' }}>{option.note}</small>
            </span>
          </label>
        ))}
      </fieldset>

      <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 8 }}>
        <legend style={{ font: '700 15px/1.4 system-ui, sans-serif', color: '#1b2a22', padding: 0 }}>
          Luật chơi
        </legend>
        {ROOM_RULESETS.map((option) => (
          <label
            key={option.id}
            style={{ ...labelStyle, opacity: option.implemented ? 1 : 0.55 }}
          >
            <input
              type="radio"
              name="ruleSet"
              value={option.id}
              disabled={!option.implemented}
              checked={settings.ruleSet === option.id}
              onChange={() => select('ruleSet', option.id as RoomRulesetId)}
            />
            <span>
              <strong>{option.label}</strong>
              <small style={{ display: 'block', color: '#5c6b61' }}>{option.note}</small>
            </span>
          </label>
        ))}
      </fieldset>

      <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 8 }}>
        <legend style={{ font: '700 15px/1.4 system-ui, sans-serif', color: '#1b2a22', padding: 0 }}>
          Khai cuộc
        </legend>
        {ROOM_OPENINGS.map((option) => (
          <label
            key={option.id}
            style={{ ...labelStyle, opacity: option.implemented ? 1 : 0.55 }}
          >
            <input
              type="radio"
              name="opening"
              value={option.id}
              disabled={!option.implemented}
              checked={settings.opening === option.id}
              onChange={() => select('opening', option.id as RoomOpeningId)}
            />
            <span>
              <strong>{option.label}</strong>
              <small style={{ display: 'block', color: '#5c6b61' }}>{option.note}</small>
            </span>
          </label>
        ))}
      </fieldset>

      <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 8 }}>
        <legend style={{ font: '700 15px/1.4 system-ui, sans-serif', color: '#1b2a22', padding: 0 }}>
          Thời gian mỗi lượt
        </legend>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {ROOM_TURN_SECONDS.map((value) => {
            const disabled = settings.mode !== 'realtime'
            return (
              <label
                key={value}
                style={{
                  ...labelStyle,
                  flex: '1 1 64px',
                  justifyContent: 'center',
                  opacity: disabled ? 0.55 : 1,
                  cursor: disabled ? 'default' : 'pointer',
                }}
              >
                <input
                  type="radio"
                  name="turnSeconds"
                  value={value}
                  disabled={disabled}
                  checked={settings.turnSeconds === value}
                  onChange={() => select('turnSeconds', value as TurnSeconds)}
                />
                <span>{TURN_SECONDS_LABELS[value]}</span>
              </label>
            )
          })}
        </div>
        <small style={{ color: '#5c6b61', font: '400 13px/1.5 system-ui, sans-serif' }}>
          {settings.mode === 'realtime'
            ? 'Hết giờ là thua lượt đó. Chỉ áp dụng khi đánh với người thật.'
            : 'Chỉ có khi đánh ngay — đánh theo lượt không tính giờ.'}
        </small>
      </fieldset>

      <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 8 }}>
        <legend style={{ font: '700 15px/1.4 system-ui, sans-serif', color: '#1b2a22', padding: 0 }}>
          Thể thức
        </legend>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {ROOM_BEST_OF.map((value) => {
            const disabled = settings.mode !== 'realtime'
            return (
              <label
                key={value}
                style={{
                  ...labelStyle,
                  flex: '1 1 64px',
                  justifyContent: 'center',
                  opacity: disabled ? 0.55 : 1,
                  cursor: disabled ? 'default' : 'pointer',
                }}
              >
                <input
                  type="radio"
                  name="bestOf"
                  value={value}
                  disabled={disabled}
                  checked={settings.bestOf === value}
                  onChange={() => select('bestOf', value as BestOf)}
                />
                <span>{BEST_OF_LABELS[value]}</span>
              </label>
            )
          })}
        </div>
        <small style={{ color: '#5c6b61', font: '400 13px/1.5 system-ui, sans-serif' }}>
          {settings.mode === 'realtime'
            ? 'Đấu loạt nhiều ván, mỗi ván đổi bên đi trước. Bo3 thắng 2 ván, Bo5 thắng 3 ván. Chỉ áp dụng khi đánh với người thật.'
            : 'Chỉ có khi đánh ngay — đánh theo lượt là 1 ván.'}
        </small>
      </fieldset>

      <label style={{ display: 'grid', gap: 6 }}>
        <span style={{ font: '700 15px/1.4 system-ui, sans-serif', color: '#1b2a22' }}>
          Kích thước bàn
        </span>
        <select
          value={settings.boardSize}
          onChange={(event) => select('boardSize', Number(event.target.value) as BoardSize)}
          style={inputStyle}
        >
          {BOARD_SIZES.map((size) => (
            <option key={size} value={size}>{size} × {size}</option>
          ))}
        </select>
      </label>

      <p style={{ margin: 0, color: '#5c6b61', font: '400 14px/1.5 system-ui, sans-serif' }}>
        Luật hiện tại:{' '}
        <strong>
          {roomLabel(settings)}
          {seriesLimitLabel(settings) !== null ? ` · ${seriesLimitLabel(settings)}` : ''}
          {turnLimitLabel(settings) !== null ? ` · ${turnLimitLabel(settings)}` : ''}
        </strong>
      </p>

      <button
        type="button"
        onClick={() => void submit()}
        disabled={phase === 'submitting'}
        style={{
          padding: '14px 18px',
          borderRadius: 10,
          border: 0,
          background: phase === 'submitting' ? '#7a9a84' : '#1f7a3d',
          color: '#fff',
          font: '700 17px/1.2 system-ui, sans-serif',
          minHeight: 48,
        }}
      >
        {phase === 'submitting' ? 'Đang tạo…' : 'Tạo phòng'}
      </button>

      {created !== null && phase === 'created' && (
        <CreatedRoomPanel
          created={created}
          message={message}
          onCopy={() => void copyLink()}
        />
      )}

      {message !== '' && phase !== 'created' && (
        <p role="status" style={{ margin: 0, color: phase === 'error' ? '#b3261e' : '#1f7a3d', font: '500 14px/1.5 system-ui, sans-serif' }}>
          {message}
        </p>
      )}
    </section>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: 10,
  minHeight: 44,
  boxSizing: 'border-box',
  padding: '10px 12px',
  borderRadius: 8,
  border: '1px solid #d7ded8',
  background: '#fff',
  font: '500 15px/1.4 system-ui, sans-serif',
  color: '#1b2a22',
  cursor: 'pointer',
}
