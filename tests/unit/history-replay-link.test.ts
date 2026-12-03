/**
 * Story 7-4 AC1 — link "Xem lại" trong lịch sử ván.
 *
 * ── Vì sao test ở tầng card, không phải cả trang ──────────────────────────
 * `HistoryPage` là async server component: nó gọi `headers()` và DB, cả hai đều
 * không tồn tại trong test. Nhưng thứ cần kiểm chỉ là markup của MỘT thẻ: có
 * link `/replay/<code>` không, và có lồng `<a>` trong `<a>` không (HTML không
 * hợp lệ — trình duyệt tách thẻ làm link ngoài mất vùng bấm).
 *
 * ── Bổ sung 2026-12-03 ────────────────────────────────────────────────────
 * "Đấu lại" tạo ván mới TRONG CÙNG phòng ⇒ một mã có nhiều ván. Card phải dùng
 * `replayHref` (có `?g=N` cho ván thứ 2 trở đi) thay vì tự ghép `/replay/<code>`,
 * nếu không mọi dòng lịch sử đều mở ván MỚI NHẤT của phòng.
 */

import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { historyCard } from '../../src/app/history/history-card'
import type { FinishedGameView } from '../../src/server/repo/stats'

function game(overrides: Partial<FinishedGameView> = {}): FinishedGameView {
  return {
    id: 'g1',
    code: '123456',
    href: '/r/123456',
    replayHref: '/replay/123456',
    result: 'win',
    yourColor: 'black',
    ruleSet: 'vn',
    boardSize: 15,
    isAi: false,
    finishedAtMs: 1_764_000_000_000,
    ...overrides,
  } as FinishedGameView
}

function render(overrides: Partial<FinishedGameView> = {}): string {
  return renderToStaticMarkup(createElement('div', null, historyCard(game(overrides))))
}

describe('historyCard — link xem lại', () => {
  it('có link tới /replay/<code>', () => {
    const html = render()
    expect(html).toContain('href="/replay/123456"')
    expect(html).toContain('Xem lại từng nước')
  })

  it('vẫn giữ link vào phòng', () => {
    expect(render()).toContain('href="/r/123456"')
  })

  it('KHÔNG lồng <a> trong <a>', () => {
    const html = render()
    const opens = (html.match(/<a\s/g) ?? []).length
    const closes = (html.match(/<\/a>/g) ?? []).length
    expect(opens).toBe(closes)
    const segments = html.split('<a ')
    for (let i = 1; i < segments.length; i += 1) {
      const seg = segments[i] as string
      const end = seg.indexOf('</a>')
      expect(end).toBeGreaterThan(-1)
      expect(seg.slice(0, end)).not.toContain('<a ')
    }
  })

  it('ván AI vẫn có nhãn riêng và link xem lại', () => {
    const html = render({ isAi: true, result: 'loss' })
    expect(html).toContain('vs AI')
    expect(html).toContain('không tính xếp hạng')
    expect(html).toContain('href="/replay/123456"')
  })

  it('mã phòng dùng đúng trong link replay (không phải id)', () => {
    const html = render({ id: 'uuid-abc', code: '987654', replayHref: '/replay/987654' })
    expect(html).toContain('href="/replay/987654"')
    expect(html).not.toContain('uuid-abc')
  })

  it('ván thứ 2+ trong cùng phòng dùng replayHref có ?g=N', () => {
    // Không tự ghép `/replay/${code}` — nếu ghép, trình duyệt mở ván MỚI NHẤT,
    // không phải ván người chơi bấm xem.
    const html = render({ replayHref: '/replay/123456?g=2' })
    expect(html).toContain('href="/replay/123456?g=2"')
  })
  it('ván bỏ dở hiện "Bỏ dở", không phải "Hòa"', () => {
    const html = render({ result: 'abandoned' })
    expect(html).toContain('Bỏ dở')
    // Nhãn "Hòa" của ván hòa thật phải KHÔNG xuất hiện trong card này.
    expect(html).not.toContain('Hòa')
  })
})
