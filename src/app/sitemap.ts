/**
 * Sitemap — story 7-3 (F-17 AC1). Chỉ route công khai, KHÔNG có `/r/[code]`.
 *
 * Mã phòng là link riêng tư: để crawler index thì ván của người khác lọt vào
 * kết quả tìm kiếm. `robots.ts` cũng chặn `/r/`, đây là lớp thứ hai.
 */

import type { MetadataRoute } from 'next'

import { SITE_URL } from '../shared/og-meta'

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date('2026-11-29')
  return [
    { url: `${SITE_URL}/`, lastModified, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/rules`, lastModified, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE_URL}/how-to-play`, lastModified, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE_URL}/privacy`, lastModified, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITE_URL}/leaderboard`, lastModified, changeFrequency: 'daily', priority: 0.7 },
    { url: `${SITE_URL}/join`, lastModified, changeFrequency: 'monthly', priority: 0.5 },
  ]
}
