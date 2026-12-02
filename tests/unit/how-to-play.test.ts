/**
 * Trang "Cách chơi" — hai thứ phải đúng, và cả hai đều hỏng âm thầm nếu không test:
 *
 *  1. **Số liệu khớp code thật.** Hướng dẫn nói "chạm 2 lần trong 1,5 giây",
 *     "chờ tối đa 15 giây", "60 giây trước khi nhận thắng", "8 lần thử lại".
 *     Nếu ai đổi hằng số trong code mà quên trang này, người chơi làm đúng
 *     hướng dẫn và thấy game "lỗi". Test đối chiếu từng số với module gốc.
 *
 *  2. **Nội dung nằm trong HTML server-render.** Hướng dẫn chỉ có sau khi chạy
 *     JS thì vô dụng với người mới vào từ link chia sẻ (và crawler thấy trang
 *     trống). Test render markup như Google nhận.
 */

import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import HowToPlayPage, { metadata } from '../../src/app/how-to-play/page'
import { GUIDE_FAQ, GUIDE_LABELS, GUIDE_NUMBERS, GUIDE_SECTIONS } from '../../src/shared/how-to-play'
import { DOUBLE_TAP_MS } from '../../src/client/board/placement'
import { MATCH_TIMEOUT_MS } from '../../src/server/ws/match-queue'
import {
  DISCONNECT_ABANDON_MS,
  DISCONNECT_GRACE_MS,
} from '../../src/server/repo/disconnects'
import { MAX_RECONNECT_ATTEMPTS } from '../../src/client/room/reconnect'
import { OG_PAGES } from '../../src/shared/og-meta'

const html = renderToStaticMarkup(createElement(HowToPlayPage))

function jsonLd(): { '@graph': Array<Record<string, unknown>> } {
  const match = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)
  if (match?.[1] === undefined) throw new Error('không tìm thấy JSON-LD')
  return JSON.parse(match[1]) as { '@graph': Array<Record<string, unknown>> }
}

describe('số liệu hướng dẫn khớp hằng số thật trong code', () => {
  it('chạm lần hai = DOUBLE_TAP_MS', () => {
    expect(GUIDE_NUMBERS.doubleTapMs).toBe(DOUBLE_TAP_MS)
  })

  it('thời gian chờ ghép = MATCH_TIMEOUT_MS', () => {
    expect(GUIDE_NUMBERS.matchTimeoutSec * 1000).toBe(MATCH_TIMEOUT_MS)
  })

  it('grace đối thủ rớt = DISCONNECT_GRACE_MS', () => {
    expect(GUIDE_NUMBERS.disconnectGraceSec * 1000).toBe(DISCONNECT_GRACE_MS)
  })

  it('tự xử thắng khi đối thủ bỏ đi = DISCONNECT_ABANDON_MS', () => {
    expect(GUIDE_NUMBERS.abandonMin * 60_000).toBe(DISCONNECT_ABANDON_MS)
  })

  it('số lần thử kết nối lại = MAX_RECONNECT_ATTEMPTS', () => {
    expect(GUIDE_NUMBERS.reconnectAttempts).toBe(MAX_RECONNECT_ATTEMPTS)
  })
})

describe('cấu trúc nội dung', () => {
  it('mọi mục có id, tiêu đề, tóm tắt và ít nhất 2 bước', () => {
    for (const section of GUIDE_SECTIONS) {
      expect(section.id).toMatch(/^[a-z0-9-]+$/)
      expect(section.title.trim().length).toBeGreaterThan(0)
      expect(section.summary.trim().length).toBeGreaterThan(0)
      expect(section.steps.length).toBeGreaterThanOrEqual(2)
    }
  })

  it('id mục không trùng nhau (anchor + JSON-LD dùng làm khoá)', () => {
    const ids = GUIDE_SECTIONS.map((section) => section.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('bước nào cũng có tiêu đề và nội dung, không trùng tiêu đề trong cùng mục', () => {
    for (const section of GUIDE_SECTIONS) {
      const titles = section.steps.map((step) => step.title)
      expect(new Set(titles).size).toBe(titles.length)
      for (const step of section.steps) {
        expect(step.title.trim().length).toBeGreaterThan(0)
        expect(step.body.trim().length).toBeGreaterThan(0)
      }
    }
  })

  it('mục nào có link thì href là đường dẫn nội bộ bắt đầu bằng /', () => {
    const withLink = GUIDE_SECTIONS.filter((section) => section.link !== undefined)
    expect(withLink.length).toBeGreaterThan(0)
    for (const section of withLink) {
      expect(section.link?.href.startsWith('/')).toBe(true)
      expect(section.link?.label.trim().length).toBeGreaterThan(0)
    }
  })

  it('FAQ đủ câu hỏi, câu trả lời không rỗng', () => {
    expect(GUIDE_FAQ.length).toBeGreaterThanOrEqual(5)
    for (const item of GUIDE_FAQ) {
      expect(item.question.trim().length).toBeGreaterThan(0)
      expect(item.answer.trim().length).toBeGreaterThan(0)
    }
  })
})

describe('HTML server-render (crawler và người mới đều đọc được)', () => {
  it('đúng một <h1>, mỗi mục một <h2>, không nhảy cấp', () => {
    expect(html.match(/<h1/g)).toHaveLength(1)
    const h2s = html.match(/<h2[^>]*>/g) ?? []
    expect(h2s.length).toBeGreaterThanOrEqual(GUIDE_SECTIONS.length)
    expect(html).not.toContain('<h3')
    expect(html).not.toContain('<h4')
  })

  it('mọi mục và mọi bước đều có mặt trong HTML tĩnh', () => {
    for (const section of GUIDE_SECTIONS) {
      expect(html).toContain(section.title)
      expect(html).toContain(section.summary)
      for (const step of section.steps) {
        expect(html).toContain(step.title)
      }
    }
  })

  it('mọi câu hỏi thường gặp có trong HTML', () => {
    for (const item of GUIDE_FAQ) {
      expect(html).toContain(item.question)
    }
  })

  it('anchor mục tồn tại để link chia sẻ #moves nhảy đúng chỗ', () => {
    for (const section of GUIDE_SECTIONS) {
      expect(html).toContain(`id="${section.id}"`)
    }
  })

  it('bảng tóm tắt hiện đúng các con số người chơi cần nhớ', () => {
    expect(html).toContain(GUIDE_LABELS.doubleTap)
    expect(html).toContain(GUIDE_LABELS.matchTimeout)
    expect(html).toContain(GUIDE_LABELS.disconnectGrace)
    expect(html).toContain(GUIDE_LABELS.abandon)
    expect(html).toContain(GUIDE_LABELS.reconnect)
  })

  it('nhãn giây dùng dấu phẩy thập phân tiếng Việt, không dùng dấu chấm', () => {
    // "1.5 giây" đọc sai trong tiếng Việt; người chơi dễ đọc thành 15.
    expect(GUIDE_LABELS.doubleTap).toBe('1,5 giây')
    expect(html).not.toContain('1.5 giây')
    expect(html).not.toContain('1.5s')
  })

  it('có nút chơi ngay và link sang trang luật', () => {
    expect(html).toContain('href="/new-room"')
    expect(html).toContain('href="/rules"')
  })

  it('không lộ UUID hay mã phòng', () => {
    expect(html).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}/i)
  })

  it('chỉ một <script> — JSON-LD, trang không cần JS để đọc', () => {
    expect(html.match(/<script/g)).toHaveLength(1)
  })
})

describe('metadata + JSON-LD', () => {
  it('title riêng, canonical, cho index', () => {
    expect(metadata.title).toBe(OG_PAGES.howToPlay.title)
    expect(metadata.alternates?.canonical).toBe('/how-to-play')
    expect(metadata.robots).toMatchObject({ index: true, follow: true })
  })

  it('description nói được cả ba điều: cách đi, luật thắng, mất mạng', () => {
    const description = metadata.description ?? ''
    expect(description).toContain('điện thoại')
    expect(description.toLowerCase()).toContain('thắng')
    expect(description).toContain('mạng')
  })

  it('JSON-LD có HowTo + FAQPage, HowTo liệt kê đủ bước', () => {
    const types = jsonLd()['@graph'].map((node) => node['@type'])
    expect(types).toContain('HowTo')
    expect(types).toContain('FAQPage')

    const howTo = jsonLd()['@graph'].find((node) => node['@type'] === 'HowTo')
    const step = howTo?.step as Array<{ position: number; name: string }> | undefined
    expect(step).toHaveLength(GUIDE_SECTIONS.length)
    expect(step?.map((item) => item.name)).toEqual(GUIDE_SECTIONS.map((section) => section.title))
    expect(step?.map((item) => item.position)).toEqual(
      GUIDE_SECTIONS.map((_section, index) => index + 1),
    )
  })

  it('FAQ trong JSON-LD khớp đúng danh sách hiển thị', () => {
    const faq = jsonLd()['@graph'].find((node) => node['@type'] === 'FAQPage')
    const entities = faq?.mainEntity as Array<{ name: string }> | undefined
    expect(entities?.map((item) => item.name)).toEqual(GUIDE_FAQ.map((item) => item.question))
  })
})
