/**
 * Link mời phòng phải có ĐƯỜNG VÀO và phải HIỆN đúng lúc.
 *
 * ── Hai lỗi đo được bằng trình duyệt (2026-12-15) ─────────────────────────
 * 1. Tạo phòng xong, panel chỉ có ô link + "Chép link", KHÔNG có link vào
 *    phòng. Người tạo muốn chơi phải tự chép link rồi dán vào thanh địa chỉ.
 * 2. Vào phòng bằng link đó (ván realtime có 1 ghế), trang phòng KHÔNG hiện
 *    link mời nữa — vì ô link cũ chỉ render khi `!isPlaying`. Người chơi ngồi
 *    một mình, màn hình nói "Chạm để đi." và không có cách rủ ai.
 *
 * Test khoá cả hai: markup thật của hai component (SSR) + dây nối ở hai trang.
 */

import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { ShareLink } from '../../src/client/room/ShareLink'
import { CreatedRoomPanel } from '../../src/app/new-room/created-room-panel'
import { DEFAULT_ROOM_SETTINGS } from '../../src/shared/room-options'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

describe('ShareLink — link mời ở trang phòng', () => {
  const html = renderToStaticMarkup(
    createElement(ShareLink, { url: 'https://caroduo.example/r/123456' }),
  )

  it('hiện đúng URL, ô link bôi đen được (readOnly) + nhãn cho screen reader', () => {
    expect(html).toContain('value="https://caroduo.example/r/123456"')
    expect(html).toContain('aria-label="Link phòng"')
    // React SSR giữ `readOnly=""` (không hạ thành `readonly`).
    expect(html).toMatch(/readOnly/)
  })

  it('có nút "Chép link" đủ 48px và câu hướng dẫn', () => {
    expect(html).toContain('Chép link')
    expect(html).toContain('Gửi link này cho bạn bè')
    // NFR-A2: vùng chạm ≥ 48px.
    expect(html).toContain('min-height:48px')
  })
})

describe('CreatedRoomPanel — đường vào phòng sau khi tạo', () => {
  const created = {
    code: '123456',
    url: 'https://caroduo.example/r/123456',
    settings: DEFAULT_ROOM_SETTINGS,
    label: 'Caro Việt Nam · Bình thường',
  }

  it('có link TƯƠNG ĐỐI /r/<mã> để vào phòng, không cần dán tay', () => {
    const html = renderToStaticMarkup(
      createElement(CreatedRoomPanel, { created, message: '', onCopy: () => {} }),
    )
    expect(html).toContain('href="/r/123456"')
    expect(html).toContain('Vào phòng 123456')
    // Vẫn phải giữ link mời để gửi bạn bè.
    expect(html).toContain('value="https://caroduo.example/r/123456"')
    expect(html).toContain('Chép link')
  })

  it('thông báo chép link chỉ hiện khi có message', () => {
    const empty = renderToStaticMarkup(
      createElement(CreatedRoomPanel, { created, message: '', onCopy: () => {} }),
    )
    const copied = renderToStaticMarkup(
      createElement(CreatedRoomPanel, {
        created,
        message: 'Đã chép link — gửi cho bạn bè nhé.',
        onCopy: () => {},
      }),
    )
    expect(empty).not.toContain('Đã chép link')
    expect(copied).toContain('Đã chép link')
  })
})

describe('dây nối ở hai trang', () => {
  it('/new-room dùng CreatedRoomPanel (không tự vẽ panel)', () => {
    const source = readFileSync(path.join(repoRoot, 'src/app/new-room/new-room-form.tsx'), 'utf8')
    expect(source).toContain('<CreatedRoomPanel')
  })

  it('/r/[code] hiện link mời cả khi ĐÃ ngồi ghế nhưng ván còn trống người', () => {
    const source = readFileSync(path.join(repoRoot, 'src/app/r/[code]/page.tsx'), 'utf8')
    // Bất biến: "chờ người" KHÔNG chỉ là `waiting`; ván 1 ghế cũng phải mời.
    expect(source).toContain('const showInvite = view.kind === \'waiting\' || seat.openSlot')
    expect(source).toContain('<ShareLink url={inviteUrl}')
    // Bản cũ chỉ hỏi khi người xem là khán giả ⇒ người chơi nhận openSlot giả.
    expect(source).not.toContain('playerColor === null\n      ? await seatAvailability')
  })
})
