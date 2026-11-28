/**
 * Story 7-4 AC1 — link "Xem lại" trong lịch sử ván.
 *
 * ── Vì sao test ở tầng card, không phải cả trang ──────────────────────────
 * `HistoryPage` là async server component: nó gọi `headers()` và DB, cả hai đều
 * không tồn tại trong test. Nhưng thứ cần kiểm chỉ là markup của MỘT thẻ: có
 * link `/replay/<code>` không, và có lồng `<a>` trong `<a>` không (HTML không
 * hợp lệ — trình duyệt tách thẻ làm link ngoài mất vùng bấm).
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
    result: 'win',
    yourColor: 'black',
    ruleSet: 'vn',
    boardSize: 15,
    isAi: false,
    finishedAtMs: 1_764_000_000_000,
    ...overrides,
  } as FinishedGameView
}

describe('historyCard — link xem lại', () => {
  it('có link tới /replay/<code>', () => {
    const html = renderToStaticMarkup(createElement('div', null, historyCard(game())))
    expect(html).toContain('href="/replay/123456"')
    expect(html).toContain('Xem lại từng nước')
  })

  it('vẫn giữ link vào phòng', () => {
    const html = renderToStaticMarkup(createElement('div', null, historyCard(game())))
    expect(html).toContain('href="/r/123456"')
  })

  it('KHÔNG lồng <a> trong <a>', () => {
    const html = renderToStaticMarkup(createElement('div', null, historyCard(game())))
    // Nếu có `<a ...><a ...>` thì chuỗi markup sẽ chứa `<a` ngay sau một `<a`
    // chưa đóng. Kiểm bằng cách đếm: số `<a ` phải bằng số `</a>`, và không có
    // đoạn `<a` nào xuất hiện giữa một thẻ `<a` đang mở.
    const opens = (html.match(/<a\s/g) ?? []).length
    const closes = (html.match(/<\/a>/g) ?? []).length
    expect(opens).toBe(closes)
    // Không có `<a` lồng: mỗi `<a ` mở ra phải được đóng trước `<a ` kế tiếp.
    const segments = html.split('<a ')
    for (let i = 1; i < segments.length; i += 1) {
      const seg = segments[i] as string
      const end = seg.indexOf('</a>')
      expect(end).toBeGreaterThan(-1)
      // Trong phần thân của thẻ này không được có thêm `<a `
      expect(seg.slice(0, end)).not.toContain('<a ')
    }
  })

  it('ván AI vẫn có nhãn riêng và link xem lại', () => {
    const html = renderToStaticMarkup(
      createElement('div', null, historyCard(game({ isAi: true, result: 'loss' }))),
    )
    expect(html).toContain('vs AI')
    expect(html).toContain('không tính xếp hạng')
    expect(html).toContain('href="/replay/123456"')
  })

  it('mã phòng dùng đúng trong link replay (không phải id)', () => {
    const html = renderToStaticMarkup(
      createElement('div', null, historyCard(game({ id: 'uuid-abc', code: '987654' }))),
    )
    expect(html).toContain('href="/replay/987654"')
    expect(html).not.toContain('uuid-abc')
  })
})
