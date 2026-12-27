/**
 * Chia sẻ kết quả sau ván — nút SSR + dây nối ở trang kết quả `/r/[code]`.
 *
 * Test không có `navigator` (vitest node) nên chỉ giữ được phần render + hợp
 * đồng dây nối; phần Web Share / clipboard kiểm bằng trình duyệt thật (ghi
 * trong `docs/TODO-outside-code.md`).
 *
 * Bất biến quan trọng: link chia sẻ là `/replay/<mã phòng>` — KHÔNG chứa UUID
 * (roomId/gameId/playerId), và lời nhắn chỉ nói "Mình vừa thắng" khi người
 * xem thắng (`resultShareText`).
 */

import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { ShareResultButton } from '../../src/client/room/ShareResultButton'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const pageSource = readFileSync(path.join(root, 'src/app/r/[code]/page.tsx'), 'utf8')

describe('ShareResultButton — render SSR', () => {
  const html = renderToStaticMarkup(
    createElement(ShareResultButton, {
      url: 'https://caroduo.example/replay/123456',
      text: 'Mình vừa thắng một ván caro trên CaroDuo — xem lại nhé:',
    }),
  )

  it('có nút "Chia sẻ kết quả" với vùng chạm ≥ 44px (NFR-A2)', () => {
    expect(html).toContain('Chia sẻ kết quả')
    expect(html).toMatch(/<button[^>]*type="button"/)
    expect(html).toMatch(/min-height:48px/)
  })

  it('chưa bấm thì không hiện thông báo trạng thái', () => {
    expect(html).not.toContain('role="status"')
  })

  it('không render UUID/link ra ngoài nội dung nút (URL chỉ nằm trong prop)', () => {
    // URL là prop của client component, không phải href/tin nhắn HTML tĩnh;
    // điều cần khoá là URL truyền vào dùng mã phòng, không phải room.id.
    expect(html).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}/i)
    expect(html).not.toContain('href=')
  })
})

describe('dây nối ở /r/[code] nhánh finished', () => {
  it('truyền URL /replay/<mã phòng> + lời nhắn shareText (bắt đầu từ resultShareText)', () => {
    expect(pageSource).toContain('<ShareResultButton')
    expect(pageSource).toContain('url={replayShareUrl}')
    expect(pageSource).toContain('text={shareText}')
    expect(pageSource).toContain('resultShareText(resultCopy)')
    expect(pageSource).toContain('const replayShareUrl = `${shareOrigin}/replay/${view.room.code}`')
  })

  it('không dùng view.room.id làm link chia sẻ (NFR-S2)', () => {
    expect(pageSource).not.toContain('/replay/${view.room.id}')
    expect(pageSource).not.toContain('url={shareOrigin}/replay/${view.room.id}')
  })
})
