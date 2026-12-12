'use client'

/**
 * Nút bật/tắt nhạc nền — mount một lần trong `layout.tsx` nên có mặt ở mọi trang.
 *
 * ── Vì sao mặc định TẮT ────────────────────────────────────────────────────
 * Tự phát nhạc khi mở link là thứ khiến người chơi đóng tab ngay (nhất là khi
 * đang ở nơi công cộng). Nhạc chỉ chạy sau khi người dùng chủ động bấm, và
 * lựa chọn được nhớ cho lần sau — nhưng lần sau vẫn phải chờ một thao tác
 * (autoplay policy của trình duyệt, xem `engine.ts`).
 *
 * ── Vì sao không dùng `<audio>` + file ────────────────────────────────────
 * Xem `score.ts`: 0 KB asset, không bản quyền. Toàn bộ phần này KHÔNG gọi
 * network — không có `fetch`, không gửi gì lên server.
 */

import { useCallback, useEffect, useRef, useState } from 'react'

import { createMusicEngine, type MusicEngine } from './engine'
import { readMusicPreference, writeMusicPreference } from './preference'

const buttonStyle: React.CSSProperties = {
  position: 'fixed',
  right: 12,
  bottom: 'calc(12px + env(safe-area-inset-bottom, 0px))',
  zIndex: 60,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '8px 12px',
  borderRadius: 999,
  border: '1px solid #c8d2cb',
  background: 'rgba(255, 255, 255, 0.94)',
  color: '#1b2a22',
  font: '600 13px/1 system-ui, sans-serif',
  boxShadow: '0 2px 8px rgba(27, 42, 34, 0.14)',
  cursor: 'pointer',
}

export function MusicToggle() {
  const [playing, setPlaying] = useState(false)
  /** Ý định của người dùng, tách khỏi trạng thái "đang kêu" (tab ẩn ⇒ tạm dừng). */
  const intentRef = useRef<'on' | 'off'>('off')
  const engineRef = useRef<MusicEngine | null>(null)

  const getEngine = useCallback((): MusicEngine => {
    engineRef.current ??= createMusicEngine()
    return engineRef.current
  }, [])

  // Khôi phục lựa chọn cũ. KHÔNG tự phát: chỉ gắn một listener "thao tác đầu
  // tiên" — trình duyệt chỉ cho phép tạo tiếng sau gesture của người dùng.
  useEffect(() => {
    if (readMusicPreference() !== 'on') return
    intentRef.current = 'on'

    const onFirstGesture = (event: Event): void => {
      // Bỏ qua thao tác NGAY TRÊN nút nhạc: click đó do handler `toggle` xử lý,
      // nếu không sẽ "vừa bật vừa tắt" trong cùng một cú chạm.
      const target = event.target
      if (target instanceof Element && target.closest('[data-music-toggle]') !== null) return

      window.removeEventListener('pointerdown', onFirstGesture)
      window.removeEventListener('keydown', onFirstGesture)
      if (intentRef.current !== 'on') return
      setPlaying(getEngine().start())
    }

    window.addEventListener('pointerdown', onFirstGesture)
    window.addEventListener('keydown', onFirstGesture)
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture)
      window.removeEventListener('keydown', onFirstGesture)
    }
  }, [getEngine])

  // Tab bị ẩn ⇒ dừng (đỡ pin/CPU trên mobile). Quay lại ⇒ phát tiếp nếu người
  // dùng vẫn muốn. Kèm dọn AudioContext khi unmount để không giữ node.
  useEffect(() => {
    const onVisibility = (): void => {
      if (intentRef.current !== 'on') return
      if (document.hidden) getEngine().stop()
      else setPlaying(getEngine().start())
    }

    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      engineRef.current?.dispose()
      engineRef.current = null
    }
  }, [getEngine])

  const toggle = (): void => {
    // Đọc trạng thái THẬT của engine, không đọc state React: state có thể trễ
    // một nhịp (pointerdown vừa khởi động nhạc trước khi click chạy).
    if (getEngine().isPlaying()) {
      intentRef.current = 'off'
      writeMusicPreference('off')
      getEngine().stop()
      setPlaying(false)
      return
    }

    const started = getEngine().start()
    // Không có Web Audio ⇒ đừng nhớ "bật" rồi lần sau thử lại vô vọng.
    intentRef.current = started ? 'on' : 'off'
    writeMusicPreference(started ? 'on' : 'off')
    setPlaying(started)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={playing}
      title="Nhạc nền"
      data-music-toggle=""
      style={buttonStyle}
    >
      <span aria-hidden="true">{playing ? '🔊' : '🔈'}</span>
      <span>Nhạc nền: {playing ? 'bật' : 'tắt'}</span>
    </button>
  )
}
