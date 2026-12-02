/**
 * Story 7-3 AC1/AC4 — sitemap + robots phải chặn link phòng riêng tư.
 *
 * Đây không phải chi tiết nhỏ: nếu `/r/<mã>` lọt vào sitemap thì ván của người
 * chơi khác xuất hiện trên Google. Test khoá hành vi đó.
 */

import { describe, it, expect } from 'vitest'

import sitemap from '../../src/app/sitemap'
import robots from '../../src/app/robots'
import { SITE_URL } from '../../src/shared/og-meta'

describe('sitemap', () => {
  const entries = sitemap()

  it('có trang chủ và trang luật, ưu tiên trang luật cao', () => {
    const urls = entries.map((entry) => entry.url)
    expect(urls).toContain(`${SITE_URL}/`)
    expect(urls).toContain(`${SITE_URL}/rules`)
    expect(urls).toContain(`${SITE_URL}/how-to-play`)
    expect(urls).toContain(`${SITE_URL}/privacy`)
  })

  it('KHÔNG chứa route riêng tư hay API', () => {
    for (const entry of entries) {
      expect(entry.url).not.toContain('/r/')
      expect(entry.url).not.toContain('/api/')
      expect(entry.url).not.toContain('/metrics')
    }
  })

  it('mọi url là absolute (yêu cầu của sitemap protocol)', () => {
    for (const entry of entries) {
      expect(entry.url.startsWith('https://')).toBe(true)
    }
  })

  it('mọi entry có lastModified hợp lệ', () => {
    for (const entry of entries) {
      expect(entry.lastModified).toBeInstanceOf(Date)
    }
  })
})

describe('robots', () => {
  const config = robots()
  const rule = Array.isArray(config.rules) ? config.rules[0] : config.rules

  it('cho crawl toàn bộ trừ danh sách chặn', () => {
    expect(rule?.userAgent).toBe('*')
    expect(rule?.allow).toBe('/')
  })

  it('chặn /api/, /metrics và /r/ (mã phòng riêng tư)', () => {
    const disallow = Array.isArray(rule?.disallow) ? rule.disallow : [rule?.disallow]
    expect(disallow).toContain('/api/')
    expect(disallow).toContain('/metrics')
    expect(disallow).toContain('/r/')
    // `/replay/[code]` cũng là link riêng tư — cùng lý do với `/r/`.
    expect(disallow).toContain('/replay/')
  })

  it('trỏ tới sitemap', () => {
    expect(config.sitemap).toBe(`${SITE_URL}/sitemap.xml`)
  })
})
