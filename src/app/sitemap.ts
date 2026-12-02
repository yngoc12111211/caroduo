/**
 * Sitemap — story 7-3 (F-17 AC1). Chỉ route công khai, KHÔNG có `/r/[code]`.
 *
 * Mã phòng là link riêng tư: để crawler index thì ván của người khác lọt vào
 * kết quả tìm kiếm. `robots.ts` cũng chặn `/r/`, đây là lớp thứ hai.
 *
 * ── LỖI ĐÃ SỬA 2026-12-02: origin bị "nướng" vào lúc build ─────────────────
 * Route này bị Next PRERENDER trong `docker build`. Mà `.dockerignore` loại
 * `.env` khỏi build context (đúng — secret không được nằm trong layer), nên
 * lúc build `PUBLIC_ORIGIN` KHÔNG tồn tại và `SITE_URL` rơi về mặc định
 * `https://caroduo.com`. Đo trên image thật: container mang
 * `PUBLIC_ORIGIN=<tunnel>` nhưng sitemap vẫn ghi `<loc>https://caroduo.com/</loc>`.
 *
 * Hệ quả khi chạy trên domain KHÁC caroduo.com (domain free, tunnel, staging):
 * sitemap nộp cho Google toàn URL của domain mình KHÔNG sở hữu ⇒ Google cào
 * hụt, báo "Couldn't fetch", không index được trang nào. Lỗi hoàn toàn im lặng:
 * trang vẫn 200, XML vẫn đúng cú pháp.
 *
 * Cách sửa nằm ở `Dockerfile` + `docker-compose.yml`: truyền `PUBLIC_ORIGIN` /
 * `NEXT_PUBLIC_SITE_URL` làm **build arg** để lúc prerender đã có origin thật.
 *
 * ── Vì sao KHÔNG dùng `force-dynamic` ─────────────────────────────────────
 * Đã cân nhắc: cho route đọc env lúc request thì đổi domain không cần rebuild.
 * Nhưng canonical/og:url của các trang tĩnh VẪN là giá trị lúc build, nên sẽ
 * thành mâu thuẫn: sitemap nói domain mới, còn trang lại khai canonical là
 * domain cũ ⇒ Google coi domain cũ là bản chính và KHÔNG BAO GIỜ index domain
 * mới. Thà nhất quán cả hai cùng một origin (dù phải rebuild) hơn là lệch nhau
 * theo kiểu tệ nhất. Đổi domain ⇒ `docker compose build` (một lệnh, đã ghi
 * trong runbook).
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
