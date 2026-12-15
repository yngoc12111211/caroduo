/**
 * Nút nhạc nền — có thật trên mọi trang, và không tự phát.
 *
 * ── Vì sao test render thay vì đọc source ──────────────────────────────────
 * "Export không có consumer là tính năng chưa nối dây". Một component nhạc
 * hoàn chỉnh nhưng không ai mount trong `layout.tsx` sẽ pass mọi test unit và
 * không ai nghe thấy gì. Test này kiểm cả hai đầu: component render ra markup
 * THẬT, và root layout THẬT có mount nó.
 *
 * Phần "không tự phát" kiểm bằng nguồn: engine chỉ được `start()` từ handler
 * click/gesture, không từ effect mount.
 */

import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import RootLayout from '../../src/app/layout'
import { MusicToggle, isGamePage, stackStyleFor } from '../../src/client/music/MusicToggle'
import { MUSIC_PREFERENCE_KEY, MUSIC_STYLE_KEY } from '../../src/client/music/preference'
import { nextStyle, styleLabel } from '../../src/client/music/track'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

const musicDir = path.join(repoRoot, 'src/client/music')
const musicSources = readdirSync(musicDir)
  .filter((name) => name.endsWith('.ts') || name.endsWith('.tsx'))
  .map((name) => readFileSync(path.join(musicDir, name), 'utf8'))

describe('MusicToggle — UI thật', () => {
  it('SSR render nút có nhãn chữ + aria-pressed (không chỉ icon)', () => {
    const html = renderToStaticMarkup(createElement(MusicToggle))
    expect(html).toContain('<button')
    expect(html).toContain('type="button"')
    expect(html).toContain('aria-pressed="false"')
    // React chèn comment phân cách giữa text tĩnh và biểu thức ⇒ HTML thật là
    // `Nhạc nền: <!-- -->tắt`. Chấp nhận cả hai dạng để test không phụ thuộc
    // chi tiết render của React.
    expect(html).toMatch(/Nhạc nền: (<!-- -->)?tắt/)
  })

  it('root layout mount MusicToggle ⇒ mọi trang đều có nút', () => {
    const layout = readFileSync(path.join(repoRoot, 'src/app/layout.tsx'), 'utf8')
    expect(layout).toContain("from '../client/music/MusicToggle'")
    expect(layout).toContain('<MusicToggle />')

    const html = renderToStaticMarkup(
      createElement(RootLayout, null, createElement('main', null, 'x')),
    )
    expect(html).toMatch(/Nhạc nền: (<!-- -->)?tắt/)
  })

  it('mặc định KHÔNG tự phát: start chỉ nằm trong handler/gesture', () => {
    const toggle = readFileSync(path.join(musicDir, 'MusicToggle.tsx'), 'utf8')
    // `start()` xuất hiện đúng ở 3 chỗ: gesture đầu tiên, visibility, handler click.
    // Nếu ai thêm `getEngine().start()` vào một effect mount, số lần tăng và
    // người dùng bị phát nhạc ngoài ý muốn (và trình duyệt chặn ⇒ im lặng).
    const starts = toggle.match(/\.start\(\)/g) ?? []
    expect(starts).toHaveLength(3)
    // Không có nút "autoplay" nào gọi start trong effect mount độc lập.
    expect(toggle).toContain('readMusicPreference()')
  })

  it('chạm vào chính nút nhạc không bị listener "gesture đầu tiên" xử lý', () => {
    const toggle = readFileSync(path.join(musicDir, 'MusicToggle.tsx'), 'utf8')
    // Listener gesture và nút phải dùng CÙNG một dấu. Nếu một bên đổi tên, cú
    // chạm đầu tiên vào nút sẽ vừa `start()` (gesture) vừa `stop()` (click)
    // trong cùng một click ⇒ người quay lại thấy nhạc bật rồi tắt ngay.
    expect(toggle).toContain('data-music-toggle')
    expect(toggle).toContain("closest('[data-music-toggle]')")
    // Handler click đọc trạng thái THẬT của engine, không đọc state React:
    // `pointerdown` chạy trước `click`, nên state có thể còn là `false` dù
    // nhạc đang kêu.
    expect(toggle).toContain('getEngine().isPlaying()')
  })

  it('toàn bộ module nhạc KHÔNG gọi network (không fetch/XHR)', () => {
    for (const source of musicSources) {
      expect(source).not.toMatch(/\bfetch\(|\bXMLHttpRequest\b|\bnavigator\.sendBeacon\b/)
    }
  })

  it('nhãn chữ thay đổi theo trạng thái, không dựa vào màu (NFR-A5)', () => {
    const toggle = readFileSync(path.join(musicDir, 'MusicToggle.tsx'), 'utf8')
    expect(toggle).toContain("'bật' : 'tắt'")
    // Icon được ẩn khỏi screen reader để không đọc "loa to loa nhỏ".
    expect(toggle).toContain('aria-hidden="true"')
  })
})

describe('Nhạc nền — quyền riêng tư', () => {
  it('trang /privacy công bố khoá localStorage đúng như code dùng', () => {
    const privacy = readFileSync(path.join(repoRoot, 'src/app/privacy/page.tsx'), 'utf8')
    expect(privacy).toContain(MUSIC_PREFERENCE_KEY)
    expect(privacy).toContain(MUSIC_STYLE_KEY)
    expect(privacy).toContain('localStorage')
  })

  it('khoá nhạc không phải credential: không dùng cho session/identity', () => {
    const session = readFileSync(path.join(repoRoot, 'src/server/session.ts'), 'utf8')
    expect(session).not.toContain(MUSIC_PREFERENCE_KEY)
    expect(session).not.toContain(MUSIC_STYLE_KEY)
  })
})

describe('MusicToggle — chọn kiểu nhạc (Chill / Lo-fi)', () => {
  const toggle = readFileSync(path.join(musicDir, 'MusicToggle.tsx'), 'utf8')

  it('nút kiểu chỉ hiện khi nhạc đang bật (SSR mặc định tắt ⇒ không có nhãn)', () => {
    const html = renderToStaticMarkup(createElement(MusicToggle))
    // Nhãn "Kiểu nhạc" chỉ render khi đang kêu: người chưa bật nhạc không thấy
    // thêm một nút vô nghĩa che bàn cờ trên màn hình 320px.
    expect(html).not.toContain('Kiểu nhạc:')
    expect(toggle).toContain('{playing && (')
  })

  it('bấm kiểu ⇒ đổi vòng qua nextStyle + nhớ lựa chọn + engine tự phát lại', () => {
    // Không gọi `start()` ở đây: engine.setStyle tự khởi động lại. Nếu ai thêm
    // stop/start tay, người chơi nghe thấy khoảng lặng giữa hai bản.
    expect(toggle).toContain('nextStyle(style)')
    expect(toggle).toContain('writeMusicStyle(next)')
    expect(toggle).toContain('engine.setStyle(next)')
  })

  it('khôi phục kiểu đã chọn TRƯỚC lần start đầu tiên', () => {
    // Nếu đọc localStorage sau khi start, người chọn Lo-fi nghe Chill ở note
    // đầu rồi mới đổi — đúng cái "nhạc tự đổi" gây khó chịu.
    const readAt = toggle.indexOf('readMusicStyle()')
    const engineSet = toggle.indexOf('getEngine().setStyle(savedStyle)')
    const prefAt = toggle.indexOf('readMusicPreference()')
    expect(readAt).toBeGreaterThan(-1)
    expect(engineSet).toBeGreaterThan(readAt)
    expect(prefAt).toBeGreaterThan(engineSet)
  })

  it('cả HAI nút đều mang dấu data-music-toggle (cú chạm không bị "gesture đầu tiên" bắt)', () => {
    expect(toggle.match(/data-music-toggle=""/g) ?? []).toHaveLength(2)
    expect(toggle.match(/closest\('\[data-music-toggle\]'\)/g) ?? []).toHaveLength(1)
  })

  it('nhãn kiểu dùng styleLabel, có aria-label nói rõ bấm để đổi (NFR-A5: không chỉ màu)', () => {
    expect(toggle).toContain('styleLabel(style)')
    expect(toggle).toContain('Bấm để đổi.')
    expect(styleLabel(nextStyle('chill'))).toBe('Lo-fi')
  })

  it('vùng chạm của nút nhạc ≥ 44px (NFR-A2)', () => {
    expect(toggle).toContain('minHeight: 44')
    // Nút trước đây cao ~31px — dưới ngưỡng chạm trên điện thoại.
    expect(toggle).not.toMatch(/padding: ['"]8px 12px['"]/)
  })
})

describe('MusicToggle — không đè bàn cờ trên trang chơi', () => {
  it('isGamePage nhận đúng /r/<mã> (kể cả query) và không nhận /replay', () => {
    expect(isGamePage('/r/118872')).toBe(true)
    expect(isGamePage('/r/118872?qp=1')).toBe(true)
    // /replay là bàn chỉ-đọc: không có nước đi nào để bấm, nút nổi không hại.
    expect(isGamePage('/replay/118872')).toBe(false)
    expect(isGamePage('/')).toBe(false)
    expect(isGamePage('/leaderboard')).toBe(false)
    expect(isGamePage(null)).toBe(false)
  })

  it('trang chơi KHÔNG dùng position:fixed; trang khác thì nổi góc dưới-phải', () => {
    // Đo thật trên 320×640: nút nổi che 24 ô của bàn 15×15 và không chạm được.
    // Đây là bất biến "nút phụ không được chặn nước đi", không phải thẩm mỹ.
    const game = stackStyleFor('/r/118872')
    expect(game.position).toBeUndefined()
    expect(game.padding).toBeTruthy()

    const home = stackStyleFor('/')
    expect(home.position).toBe('fixed')
    expect(home.right).toBe(12)
    expect(stackStyleFor('/leaderboard').position).toBe('fixed')
  })

  it('component dùng stackStyleFor (không tự quyết định kiểu tại chỗ)', () => {
    const toggle = readFileSync(path.join(musicDir, 'MusicToggle.tsx'), 'utf8')
    expect(toggle).toContain('style={stackStyleFor(pathname)}')
    expect(toggle).toContain('usePathname()')
    // Không được còn một khung fixed viết thẳng trong JSX.
    expect(toggle).not.toMatch(/style=\{\{\s*position:\s*'fixed'/)
  })
})
