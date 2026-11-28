/**
 * robots.txt — story 7-3. Cho crawl nội dung công khai, chặn link riêng tư.
 *
 * `/r/` và `/replay/` chứa mã phòng: index một link như vậy là phơi ván của
 * người khác vào kết quả tìm kiếm. `/metrics` không phải nội dung — chỉ dành
 * cho monitoring.
 */

import type { MetadataRoute } from 'next'

import { SITE_URL } from '../shared/og-meta'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/metrics', '/r/', '/replay/'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
