/**
 * Story 7-3 AC1/AC2/AC4 — kiểm HTML THẬT của trang luật.
 *
 * Render bằng `renderToStaticMarkup` (không cần browser/jsdom): nếu nội dung
 * chỉ có sau khi chạy JS thì crawler thấy trang trống — đây chính là điều AC1
 * muốn chặn. Test đọc markup nên kiểm được đúng thứ Google nhận.
 */

import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import RulesPage, { metadata } from '../../src/app/rules/page'
import { COMPARISON_ROWS, RULESET_SUMMARIES, RULE_ROWS } from '../../src/shared/rule-sheet'

const html = renderToStaticMarkup(createElement(RulesPage))

/** Lấy nội dung JSON-LD ra khỏi markup để parse. */
function jsonLd(): unknown {
  const match = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)
  if (match?.[1] === undefined) throw new Error('không tìm thấy JSON-LD')
  return JSON.parse(match[1])
}

describe('AC1 — SSR + meta', () => {
  it('có đúng một <h1> và nội dung chính nằm trong HTML', () => {
    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).toContain('Luật caro Việt Nam')
    expect(html).toContain('chặn hai đầu')
  })

  it('title + description + canonical có mặt', () => {
    expect(metadata.title).toBe('Luật chơi caro Việt Nam — CaroDuo')
    expect(metadata.description).toContain('R1–R8')
    expect(metadata.alternates?.canonical).toBe('/rules')
    expect(metadata.robots).toMatchObject({ index: true, follow: true })
  })

  it('heading hierarchy: h2 cho từng mục, không nhảy cấp', () => {
    const h2s = html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/g) ?? []
    expect(h2s.length).toBeGreaterThanOrEqual(5)
    // h3 chỉ được xuất hiện nếu có h2 trước đó — ở đây không dùng h3.
    expect(html).not.toContain('<h3')
  })

  it('JSON-LD hợp lệ, có WebPage + FAQPage', () => {
    const data = jsonLd() as { '@graph': Array<{ '@type': string }> }
    const types = data['@graph'].map((node) => node['@type'])
    expect(types).toContain('WebPage')
    expect(types).toContain('FAQPage')
  })

  it('FAQ trong JSON-LD chỉ gồm câu hỏi có kết quả thắng/thua (bỏ R7/R8)', () => {
    const data = jsonLd() as {
      '@graph': Array<{ '@type': string; mainEntity?: Array<{ name: string }> }>
    }
    const faq = data['@graph'].find((node) => node['@type'] === 'FAQPage')
    const expected = RULE_ROWS.filter((row) => row.outcome !== 'info').length
    expect(faq?.mainEntity).toHaveLength(expected)
  })
})

describe('AC2 — bảng R1–R8 render đủ', () => {
  it('mỗi luật có mã + tình huống trong HTML', () => {
    for (const row of RULE_ROWS) {
      expect(html).toContain(`>${row.id}<`)
      expect(html).toContain(row.verdict)
    }
  })

  it('hàng có pattern render đúng số ô minh hoạ', () => {
    // Mỗi pattern 7 ký tự ⇒ mỗi MiniRow có 7 <span> tròn.
    const withPattern = RULE_ROWS.filter((row) => row.pattern !== undefined)
    expect(withPattern.length).toBeGreaterThanOrEqual(4)
    // Đếm tổng số ô tròn: mỗi ô là <span> với border-radius 50%.
    const circles = html.match(/border-radius:50%/g) ?? []
    const expectedCells = withPattern.reduce((sum, row) => sum + (row.pattern?.length ?? 0), 0)
    expect(circles.length).toBe(expectedCells)
  })

  it('NFR-A5 — quân Đen có chấm vuông, quân Trắng/ô trống thì không', () => {
    // Chấm là <span> có background #f0e6d2, KHÔNG border-radius (để test AC2
    // đếm vòng tròn ở trên vẫn đúng). Số chấm = số ký tự 'X' trong patterns.
    const dots = html.match(/background:#f0e6d2/g) ?? []
    const expectedDots = RULE_ROWS.reduce(
      (sum, row) => sum + [...(row.pattern ?? '')].filter((c) => c === 'X').length,
      0,
    )
    expect(dots).toHaveLength(expectedDots)
    expect(expectedDots).toBeGreaterThan(0)
  })

  it('hàng không có pattern hiện dấu — thay vì ô trống', () => {
    const withoutPattern = RULE_ROWS.filter((row) => row.pattern === undefined)
    expect(withoutPattern.length).toBeGreaterThan(0)
    expect(html).toContain('>—<')
  })

  it('có bảng với caption mô tả (SEO/a11y)', () => {
    expect(html).toContain('<caption')
    expect(html).toContain('<table')
    // Mỗi <th> có scope để screen reader hiểu quan hệ.
    expect(html).toContain('scope="col"')
    expect(html).toContain('scope="row"')
  })
})

describe('AC3 — bảng so sánh render đủ 4 luật', () => {
  it('mọi tình huống so sánh đều có trong HTML', () => {
    for (const row of COMPARISON_ROWS) {
      expect(html).toContain(row.situation)
    }
  })

  it('tiêu đề cột đủ 4 luật', () => {
    expect(html).toContain('Caro VN')
    expect(html).toContain('Standard')
    expect(html).toContain('Free-style')
    expect(html).toContain('Renju')
  })

  it('mọi luật chọn được đều được liệt kê, Renju gắn nhãn v1.1', () => {
    for (const ruleset of RULESET_SUMMARIES) {
      expect(html).toContain(ruleset.name)
      expect(html).toContain(ruleset.tagline)
    }
    expect(html).toContain('Sắp có ở v1.1')
  })
})

describe('AC4 — yếu tố Lighthouse SEO', () => {
  it('link nội bộ có text có nghĩa (không "bấm vào đây")', () => {
    const anchors = html.match(/<a [^>]*>([\s\S]*?)<\/a>/g) ?? []
    expect(anchors.length).toBeGreaterThanOrEqual(3)
    for (const anchor of anchors) {
      expect(anchor.toLowerCase()).not.toContain('bấm vào đây')
      expect(anchor.toLowerCase()).not.toContain('click here')
    }
  })

  it('có CTA tới tạo phòng + xem bàn cờ', () => {
    expect(html).toContain('href="/new-room"')
    expect(html).toContain('href="/board"')
  })

  it('không render UUID hay mã phòng nào', () => {
    expect(html).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}/i)
  })

  it('không có script client-side (trang tĩnh, không cần JS)', () => {
    const scripts = html.match(/<script/g) ?? []
    // Chỉ duy nhất JSON-LD.
    expect(scripts).toHaveLength(1)
  })
})
