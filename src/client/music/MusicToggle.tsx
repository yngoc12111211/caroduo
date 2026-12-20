'use client'

/**
 * Nút bật/tắt nhạc nền + chọn kiểu nhạc — mount một lần trong `layout.tsx` nên
 * có mặt ở mọi trang.
 *
 * ── Vì sao mặc định TẮT ────────────────────────────────────────────────────
 * Tự phát nhạc khi mở link là thứ khiến người chơi đóng tab ngay (nhất là khi
 * đang ở nơi công cộng). Nhạc chỉ chạy sau khi người dùng chủ động bấm, và
 * lựa chọn được nhớ cho lần sau — nhưng lần sau vẫn phải chờ một thao tác
 * (autoplay policy của trình duyệt, xem `engine.ts`).
 *
 * ── Vì sao có nút "Kiểu nhạc" riêng ───────────────────────────────────────
 * Bốn bản (Ballad / Chill / Lo-fi / Valse) khác nhau về *cảm giác*, không phải hay/dở. Bắt
 * người chơi chọn trước khi nghe là vô nghĩa — nên nút kiểu chỉ hiện khi nhạc
 * đang bật, bấm là đổi ngay tại chỗ (engine tự phát lại từ đầu bản mới). Kiểu
 * đã chọn được nhớ riêng, tắt nhạc rồi bật lại vẫn đúng bản đó.
 *
 * ── Vì sao không dùng `<audio>` + file ────────────────────────────────────
 * Xem `score.ts` / `lofi.ts`: 0 KB asset, không bản quyền. Toàn bộ phần này
 * KHÔNG gọi network — không có `fetch`, không gửi gì lên server.
 */

import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'

import type { MusicEngine } from './engine'
import {
  readMusicPreference,
  readMusicStyle,
  writeMusicPreference,
  writeMusicStyle,
} from './preference'
import { DEFAULT_MUSIC_STYLE, nextStyle, styleLabel, type MusicStyle } from './style'

/**
 * Chunk nhạc (engine Web Audio + dữ liệu 4 bản) — TẢI LƯỜI (tối ưu 2026-12-18).
 *
 * ── Vì sao `import()` động thay vì import tĩnh ─────────────────────────────
 * Nhạc nền mặc định TẮT. Import tĩnh kéo cả engine + `ballad.ts`/`score.ts`/
 * `lofi.ts`/`valse.ts` vào layout chunk — tức là mọi trang, mọi người chơi đều tải và
 * dựng `TRACKS` dù không bật nhạc. Với `import()` động, chunk đó chỉ được tải
 * khi người dùng ĐÃ từng bật (`caroduo_music=on`) hoặc bấm nút nhạc lần đầu.
 * Style/label/preference ở `style.ts` nhẹ, vẫn nạp ngay để nút render tức thì.
 *
 * Promise cache module-level: nhiều lần bấm trong lúc chunk đang tải vẫn chỉ
 * một request, và không bao giờ tải lại sau khi xong.
 */
type EngineModule = typeof import('./engine')

let engineModulePromise: Promise<EngineModule> | null = null

function loadEngineModule(): Promise<EngineModule> {
  engineModulePromise ??= import('./engine')
  return engineModulePromise
}

/**
 * Trang CÓ BÀN CỜ là trang mà một phần tử `fixed` ở góc dưới-phải sẽ đè lên
 * bàn: đo trên 320×640 thấy nút nhạc che 21–24 ô và `elementFromPoint` tại
 * các ô đó trả về chính nút nhạc ⇒ chạm ô thành bật/tắt nhạc.
 *
 * ── Vì sao KHÔNG chỉ `/r/<mã>` (sửa 2026-12-16) ──────────────────────────
 * Quét thật toàn bộ route tìm thấy 5 nơi render `<Board`:
 *   - `/`              — DailyPuzzleCard (thử thách mỗi ngày) ⇒ đè 21 ô
 *     ở 320×640 khi cuộn bàn tới góc dưới-phải;
 *   - `/r/<mã>`        — ván đang chơi;
 *   - `/replay/<mã>`   — xem lại (bàn chỉ-đọc, nhưng vẫn không được che ô);
 *   - `/board`         — bàn thử tương tác;
 *   - `/board/readonly`— bàn thử chỉ-đọc.
 * Chỉ chặn `/r/` (bản đầu) để lọt trang chủ — nơi người chơi THẬT SỰ bấm ô
 * để giải câu đố. Vì vậy danh sách này phải khớp MỌI nơi render `<Board`;
 * test `music-toggle-ui.test.ts` khoá cả danh sách lẫn các route trên.
 */
export function hasBoardPage(pathname: string | null): boolean {
  if (pathname === null) return false
  // usePathname() thường không có dấu "/" cuối, nhưng chuẩn hoá để không hở.
  const p = pathname.length > 1 && pathname.endsWith('/')
    ? pathname.slice(0, -1)
    : pathname
  return p === '/' || p === '/board' || p.startsWith('/board/') ||
    p.startsWith('/r/') || p.startsWith('/replay/')
}

/** NFR-A2: vùng chạm ≥ 44px. Nút nổi ở góc dưới-phải cho trang không chơi. */
const floatingStackStyle: React.CSSProperties = {
  position: 'fixed',
  right: 12,
  bottom: 'calc(12px + env(safe-area-inset-bottom, 0px))',
  zIndex: 60,
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'flex-end',
  alignItems: 'center',
  gap: 6,
  maxWidth: 'calc(100vw - 24px)',
}

/** Trên trang có bàn cờ: nằm trong luồng, không đè bàn cờ. */
const inlineStackStyle: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  alignItems: 'center',
  gap: 6,
  padding: '8px 16px 24px',
  background: '#f5f3ec',
}

/**
 * Kiểu khung nút theo trang — tách hàm để test được quyết định "nổi hay không"
 * mà không cần router thật. Nhầm thành `fixed` trên trang có bàn ⇒ nút che ô
 * cờ, kể cả bàn thử thách mỗi ngày ở trang chủ (đo 320×640: 21 ô bị che).
 */
export function stackStyleFor(pathname: string | null): React.CSSProperties {
  return hasBoardPage(pathname) ? inlineStackStyle : floatingStackStyle
}

const buttonStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  minHeight: 44,
  padding: '10px 14px',
  borderRadius: 999,
  border: '1px solid #c8d2cb',
  background: 'rgba(255, 255, 255, 0.94)',
  color: '#1b2a22',
  font: '600 13px/1 system-ui, sans-serif',
  boxShadow: '0 2px 8px rgba(27, 42, 34, 0.14)',
  cursor: 'pointer',
}

export function MusicToggle() {
  const pathname = usePathname()
  const [playing, setPlaying] = useState(false)
  const [style, setStyle] = useState<MusicStyle>(DEFAULT_MUSIC_STYLE)
  /** Ý định của người dùng, tách khỏi trạng thái "đang kêu" (tab ẩn ⇒ tạm dừng). */
  const intentRef = useRef<'on' | 'off'>('off')
  const engineRef = useRef<MusicEngine | null>(null)
  const createEngineRef = useRef<EngineModule['createMusicEngine'] | null>(null)
  /** Kiểu HIỆN TẠI — engine tạo lười vẫn nhận đúng bản trước lần `start()` đầu. */
  const styleRef = useRef<MusicStyle>(DEFAULT_MUSIC_STYLE)
  /** `false` sau unmount — chặn callback async tạo engine/start sau khi gỡ. */
  const activeRef = useRef(false)

  const getEngine = useCallback((): MusicEngine => {
    const create = createEngineRef.current
    if (create === null) throw new Error('Music engine chưa được nạp')
    engineRef.current ??= create()
    return engineRef.current
  }, [])

  const ensureEngine = useCallback(async (styleToApply?: MusicStyle): Promise<MusicEngine> => {
    if (createEngineRef.current === null) {
      const mod = await loadEngineModule()
      createEngineRef.current = mod.createMusicEngine
    }
    const engine = getEngine()
    // Kiểu phải vào engine TRƯỚC lần `start()` đầu tiên, nếu không người chọn
    // Lo-fi sẽ nghe Chill cho tới khi bấm đổi.
    if (styleToApply !== undefined) engine.setStyle(styleToApply)
    return engine
  }, [getEngine])

  // Khôi phục lựa chọn cũ. KHÔNG tự phát: chỉ gắn một listener "thao tác đầu
  // tiên" — trình duyệt chỉ cho phép tạo tiếng sau gesture của người dùng.
  useEffect(() => {
    let disposed = false

    const savedStyle = readMusicStyle()
    styleRef.current = savedStyle
    setStyle(savedStyle)

    // Mặc định TẮT ⇒ KHÔNG tải engine + dữ liệu 4 bản nhạc (chunk riêng).
    if (readMusicPreference() !== 'on') return

    intentRef.current = 'on'
    // Nạp sớm để cú chạm đầu tiên phát được ngay (không chặn render).
    void ensureEngine(savedStyle).catch(() => undefined)

    const onFirstGesture = (event: Event): void => {
      // Bỏ qua thao tác NGAY TRÊN nút nhạc: click đó do handler `toggle` xử lý,
      // nếu không sẽ "vừa bật vừa tắt" trong cùng một cú chạm.
      const target = event.target
      if (target instanceof Element && target.closest('[data-music-toggle]') !== null) return

      window.removeEventListener('pointerdown', onFirstGesture)
      window.removeEventListener('keydown', onFirstGesture)
      if (intentRef.current !== 'on') return
      void ensureEngine(savedStyle)
        .then((engine) => {
          if (!activeRef.current || disposed || intentRef.current !== 'on' || document.hidden) return
          setPlaying(engine.start())
        })
        .catch(() => undefined)
    }

    window.addEventListener('pointerdown', onFirstGesture)
    window.addEventListener('keydown', onFirstGesture)
    return () => {
      disposed = true
      window.removeEventListener('pointerdown', onFirstGesture)
      window.removeEventListener('keydown', onFirstGesture)
    }
  }, [ensureEngine])

  // Tab bị ẩn ⇒ dừng (đỡ pin/CPU trên mobile). Quay lại ⇒ phát tiếp nếu người
  // dùng vẫn muốn. Kèm dọn AudioContext khi unmount để không giữ node.
  useEffect(() => {
    activeRef.current = true
    const onVisibility = (): void => {
      if (intentRef.current !== 'on') return
      if (document.hidden) {
        engineRef.current?.stop()
        return
      }
      void ensureEngine(styleRef.current)
        .then((engine) => {
          if (!activeRef.current || intentRef.current !== 'on' || document.hidden) return
          setPlaying(engine.start())
        })
        .catch(() => undefined)
    }

    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      activeRef.current = false
      document.removeEventListener('visibilitychange', onVisibility)
      engineRef.current?.dispose()
      engineRef.current = null
      createEngineRef.current = null
    }
  }, [ensureEngine])

  const toggle = (): void => {
    void ensureEngine(styleRef.current)
      .then((engine) => {
        if (!activeRef.current) return
        // Đọc trạng thái THẬT của engine, không đọc state React: state có thể trễ
        // một nhịp (pointerdown vừa khởi động nhạc trước khi click chạy).
        if (getEngine().isPlaying()) {
          intentRef.current = 'off'
          writeMusicPreference('off')
          engine.stop()
          setPlaying(false)
          return
        }

        const started = engine.start()
        // Không có Web Audio ⇒ đừng nhớ "bật" rồi lần sau thử lại vô vọng.
        intentRef.current = started ? 'on' : 'off'
        writeMusicPreference(started ? 'on' : 'off')
        setPlaying(started)
      })
      .catch(() => undefined)
  }

  const toggleStyle = (): void => {
    const next = nextStyle(style)
    setStyle(next)
    styleRef.current = next
    writeMusicStyle(next)
    void ensureEngine()
      .then((engine) => {
        if (!activeRef.current) return
        // `setStyle` tự phát lại nếu đang kêu — không cần stop/start ở đây, và
        // không tạo thêm một chỗ gọi `start()` ngoài gesture handler.
        engine.setStyle(next)
        setPlaying(engine.isPlaying())
      })
      .catch(() => undefined)
  }

  return (
    <div style={stackStyleFor(pathname)}>
      {playing && (
        <button
          type="button"
          onClick={toggleStyle}
          title="Đổi kiểu nhạc (Ballad / Chill / Lo-fi / Valse)"
          aria-label={`Kiểu nhạc: ${styleLabel(style)}. Bấm để đổi.`}
          data-music-toggle=""
          style={buttonStyle}
        >
          <span aria-hidden="true">🎵</span>
          <span>{styleLabel(style)}</span>
        </button>
      )}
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
    </div>
  )
}
