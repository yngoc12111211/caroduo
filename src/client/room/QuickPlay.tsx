'use client'

/**
 * Hai nút "Chơi ngay" trên trang chủ — P0 tối ưu theo đối thủ viral.
 *
 * Khác với form "Tạo phòng" (phải chọn 4 nhóm rồi gửi link), ở đây người chơi
 * chạm 1 lần là vào bàn: AI luôn sẵn, hoặc ghép người thật. Mặc định luật VN
 * (`vn`, bàn 15) — đúng USP của CaroDuo, không cần hỏi.
 */

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { MatchTimeoutError, quickPlay, type QuickPlayMode } from './quick-play'
import { TAP_MIN_PX, tapButton } from '../ui/tap'

const actionStyle: React.CSSProperties = {
  ...tapButton,
  minHeight: 48,
  padding: '12px 18px',
  borderRadius: 10,
  border: '1px solid #c7d2c9',
  background: '#fff',
  color: '#1b2a22',
  font: '600 16px/1.2 system-ui, sans-serif',
  cursor: 'pointer',
}

const primaryStyle: React.CSSProperties = {
  ...actionStyle,
  border: 0,
  background: '#1f7a3d',
  color: '#fff',
}

const noteStyle: React.CSSProperties = {
  margin: 0,
  color: '#7a1c12',
  font: '500 14px/1.5 system-ui, sans-serif',
  minHeight: 21,
}

/**
 * Nút sau `match_timeout` — trước đây chỉ cao 40px (chỉ lộ khi hết 15s
 * không có đối thủ, nên quét trang tĩnh không thấy). Vẫn phải ≥ 44px
 * (NFR-A2): người chơi đang sốt ruột lại bấm trượt nút "Chơi với AI".
 */
const timeoutActionStyle: React.CSSProperties = {
  ...actionStyle,
  minHeight: TAP_MIN_PX,
  padding: '8px 14px',
}

export function QuickPlay() {
  const router = useRouter()
  const [busy, setBusy] = useState<QuickPlayMode | null>(null)
  const [error, setError] = useState('')
  /** Hết 15s không có đối thủ — mời "Tiếp tục chờ" (F-10 AC3). */
  const [timedOut, setTimedOut] = useState(false)

  async function start(mode: QuickPlayMode): Promise<void> {
    if (busy !== null) return
    setBusy(mode)
    setError('')
    setTimedOut(false)
    try {
      const { code } = await quickPlay(mode)
      // `qp=1` báo phòng dùng lại socket đã matched — tránh markDisconnected
      // trong khoảnh khắc chuyển trang (xem quick-play.ts).
      router.push(`/r/${code}?qp=1`)
    } catch (err) {
      /**
       * Server đã bắn `match_timeout` ở 15s ⇒ đây không phải lỗi, chỉ là chưa
       * có người. Hiện nút "Tiếp tục chờ" thay vì một câu lỗi cụt — đúng
       * F-10 AC3. Bấm vào là một phiên ghép MỚI (server đã gỡ entry cũ).
       */
      setTimedOut(err instanceof MatchTimeoutError)
      setError(err instanceof Error ? err.message : 'Không bắt đầu được ván. Thử lại nhé.')
      setBusy(null)
    }
  }

  return (
    <section style={{ display: 'grid', gap: 10 }} aria-label="Chơi ngay">
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        <button
          type="button"
          onClick={() => void start('ai')}
          disabled={busy !== null}
          style={{ ...primaryStyle, opacity: busy === null ? 1 : 0.6 }}
        >
          {busy === 'ai' ? 'Đang chuẩn bị bàn…' : 'Đánh với AI'}
        </button>
        <button
          type="button"
          onClick={() => void start('match')}
          disabled={busy !== null}
          style={{ ...actionStyle, opacity: busy === null ? 1 : 0.6 }}
        >
          {busy === 'match' ? 'Đang tìm đối thủ…' : 'Ghép người thật'}
        </button>
      </div>
      {timedOut ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            onClick={() => void start('match')}
            disabled={busy !== null}
            style={timeoutActionStyle}
          >
            Tiếp tục chờ
          </button>
          <button
            type="button"
            onClick={() => void start('ai')}
            disabled={busy !== null}
            style={timeoutActionStyle}
          >
            Chơi với AI
          </button>
        </div>
      ) : null}
      <p role="status" style={noteStyle}>
        {error !== '' ? error : busy === 'match' ? 'Đang chờ đối thủ — có thể mất vài giây.' : ''}
      </p>
    </section>
  )
}
