/**
 * Chat nhanh + nút hiệu ứng — render markup THẬT và kiểm dây nối ở LiveRoom.
 *
 * Vì sao kiểm cả nguồn LiveRoom: một component chat hoàn chỉnh nhưng không
 * được render hoặc không được nối vào `message.type === 'chat'` sẽ pass mọi
 * test unit của component mà người chơi không chat được. Bài học "export
 * không có consumer là tính năng chưa nối dây".
 */

import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { QuickChat } from '../../src/client/room/QuickChat'
import { SfxToggle } from '../../src/client/music/SfxToggle'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

function source(rel: string): string {
  return readFileSync(path.join(repoRoot, rel), 'utf8')
}

function renderQuickChat(props: Parameters<typeof QuickChat>[0]): string {
  return renderToStaticMarkup(createElement(QuickChat, props))
}

describe('QuickChat — markup', () => {
  it('mặc định: có nút "Chat nhanh" 44px+, panel đóng, chưa có bong bóng', () => {
    const html = renderQuickChat({ myColor: 'black', incoming: null, onSend: () => {} })
    expect(html).toContain('Chat nhanh')
    expect(html).toContain('aria-expanded="false"')
    expect(html).toContain('aria-controls="quick-chat-panel"')
    expect(html).not.toContain('Chào bạn!')
    expect(html).not.toContain('role="status"')
  })

  it('đối thủ gửi ⇒ bong bóng "Đối thủ: …" trong vùng aria-live', () => {
    const html = renderQuickChat({
      myColor: 'black',
      incoming: { id: 'nice_move', player: 'white', seq: 1 },
      onSend: () => {},
    })
    expect(html).toContain('Đối thủ: Nước hay!')
    expect(html).toContain('role="status"')
    expect(html).toContain('aria-live="polite"')
  })

  it('chính mình gửi (server broadcast về) ⇒ "Bạn: …"', () => {
    const html = renderQuickChat({
      myColor: 'white',
      incoming: { id: 'nice_move', player: 'white', seq: 2 },
      onSend: () => {},
    })
    expect(html).toContain('Bạn: Nước hay!')
  })

  it('khán giả thấy bong bóng theo tên màu nhưng KHÔNG có nút gửi', () => {
    const html = renderQuickChat({
      myColor: null,
      incoming: { id: 'hello', player: 'black', seq: 1 },
      onSend: () => {},
    })
    expect(html).toContain('Đen: Chào bạn!')
    expect(html).not.toContain('Chat nhanh')
    expect(html).not.toContain('aria-expanded')
  })

  it('id lạ không nằm trong danh mục ⇒ không render chuỗi thô, không có bong bóng', () => {
    const html = renderQuickChat({
      myColor: 'black',
      incoming: { id: '<img src=x onerror=alert(1)>', player: 'white', seq: 3 },
      onSend: () => {},
    })
    expect(html).not.toContain('onerror')
    expect(html).not.toContain('role="status"')
  })

  it('mọi nút (mở panel + 8 câu) dùng tapButton ⇒ minHeight ≥ 44px', () => {
    const text = source('src/client/room/QuickChat.tsx')
    // Mọi style nút đều trải `...tapButton`; không có minHeight nào dưới 44.
    expect(text.match(/\.\.\.tapButton/g) ?? []).toHaveLength(2)
    const heights = [...text.matchAll(/minHeight:\s*(\d+)/g)].map((m) => Number(m[1]))
    expect(heights.length).toBeGreaterThanOrEqual(2)
    for (const height of heights) expect(height).toBeGreaterThanOrEqual(44)
    expect(text).toContain("from '../ui/tap'")
  })
})

describe('SfxToggle — markup + hành vi nguồn', () => {
  it('render nút có aria-pressed và nhãn chữ, mặc định bật', () => {
    const html = renderToStaticMarkup(createElement(SfxToggle))
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain('Hiệu ứng: bật')
    expect(html).toContain('title="Hiệu ứng âm thanh"')
  })

  it('dùng tapButton và đọc/ghi đúng khoá hiệu ứng; tắt thì dừng engine ngay', () => {
    const text = source('src/client/music/SfxToggle.tsx')
    expect(text).toContain('...tapButton')
    expect(text).toContain("from '../ui/tap'")
    expect(text).toContain('readSfxPreference')
    expect(text).toContain('writeSfxPreference')
    expect(text).toContain('stopSfx()')
  })
})

describe('sfx-player — tải lười, tôn trọng lựa chọn tắt', () => {
  const text = source('src/client/music/sfx-player.ts')

  it('chỉ import động sfx.ts (không kéo Web Audio vào chunk chính)', () => {
    expect(text).toContain("import('./sfx')")
    expect(text).not.toMatch(/^import\s+\{[^}]*\}\s+from\s+'\.\/sfx'/m)
  })

  it('kiểm lựa chọn TRƯỚC khi nạp chunk / gọi engine', () => {
    const play = text.slice(text.indexOf('export function playSfx'))
    const guardAt = play.indexOf('readSfxPreference()')
    const importAt = play.indexOf("import('./sfx')")
    expect(guardAt).toBeGreaterThan(-1)
    expect(importAt).toBeGreaterThan(guardAt)
  })
})

describe('LiveRoom — đã nối chat nhanh + hiệu ứng', () => {
  const text = source('src/client/room/LiveRoom.tsx')

  it('render QuickChat (không render trong ván AI) và SfxToggle trong hàng nút', () => {
    expect(text).toContain('<QuickChat')
    expect(text).toContain('disabled={!connected || finished || state.serverState.status !== \'playing\'}')
    expect(text).toMatch(/!isAi \? \(\s*<QuickChat/)
    expect(text).toContain('<SfxToggle />')
  })

  it('gửi chat qua WS với đúng shape {type:"chat", id} khi socket OPEN', () => {
    const send = text.slice(text.indexOf('const sendChat'), text.indexOf('const announcement'))
    expect(send).toContain("JSON.stringify({ type: 'chat', id })")
    expect(send).toContain('socket.readyState !== WebSocket.OPEN')
  })

  it('nhận chat ⇒ hiện bong bóng 6s, chỉ kêu chuông khi KHÔNG phải câu của mình', () => {
    expect(text).toContain("message.type === 'chat'")
    expect(text).toContain("if (message.player !== myColorRef.current) playSfx('chat')")
    expect(text).toContain('CHAT_BUBBLE_MS = 6_000')
    // Hủy timer khi có câu mới và khi unmount.
    expect(text.match(/chatTimerRef\.current/g)?.length ?? 0).toBeGreaterThanOrEqual(4)
  })

  it('có nước mới ⇒ tiếng đặt quân, nhưng không kêu khi snapshot trùng độ dài', () => {
    expect(text).toContain("if (fresh.moves.length > expectedRef.current) playSfx('place')")
    expect(text).toContain('expectedRef.current = fresh.moves.length')
  })

  it('game_over ⇒ tiếng thắng/thua theo màu người xem rồi mới tải lại trang', () => {
    expect(text).toContain("playSfx(message.winner === color ? 'win' : 'lose')")
    expect(text).toContain('reloadForResult(RESULT_SFX_DELAY_MS)')
    // Hòa / khán giả: tải lại ngay, không kêu.
    expect(text).toContain('reloadForResult()')
  })

  it('không kêu chat/đặt quân ngoài ý muốn khi ván AI: chat ẩn, các tiếng khác vẫn theo màu', () => {
    const aiGameOver = text.slice(text.indexOf("message.type === 'game_over'"), text.indexOf("message.type === 'chat'"))
    expect(aiGameOver).toContain("message.winner === 'black' || message.winner === 'white'")
  })

  it('dọn AudioContext hiệu ứng khi rời phòng', () => {
    const cleanup = text.slice(text.indexOf('return () => {'))
    expect(cleanup).toContain('stopSfx()')
  })
})
