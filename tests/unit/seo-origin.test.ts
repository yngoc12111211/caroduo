/**
 * Hai lỗi SEO "im lặng" sửa 2026-12-02 — cả hai chỉ lộ ra trên domain THẬT
 * (không phải localhost), và cả hai đều không có triệu chứng nào trên màn hình.
 *
 * ── Lỗi 1: `og:url` của mọi trang đều trỏ về `/` ───────────────────────────
 * `ogMetadata()` đặt cứng `openGraph.url = '/'`. Đo trên bản build thật:
 *   /rules       → <meta property="og:url" content="https://caroduo.com">
 *   /how-to-play → <meta property="og:url" content="https://caroduo.com">
 * Nghĩa là dán link hướng dẫn vào Zalo, crawler coi đó là TRANG CHỦ. Preview
 * vẫn có tiêu đề đúng (og:title riêng) nên KHÔNG ai thấy sai bằng mắt — chỉ
 * thẻ preview trỏ nhầm địa chỉ và share-count dồn hết về `/`.
 *
 * ── Lỗi 2: origin bị "nướng" vào lúc build ─────────────────────────────────
 * `.dockerignore` loại `.env` khỏi build context, nên `next build` không thấy
 * `PUBLIC_ORIGIN` và `SITE_URL` rơi về `https://caroduo.com`. Container runtime
 * CÓ `PUBLIC_ORIGIN` nhưng sitemap/robots/canonical vẫn ghi caroduo.com.
 *
 * Đo thật trước khi sửa:
 *   container env: PUBLIC_ORIGIN=https://<tunnel>
 *   /sitemap.xml  : <loc>https://caroduo.com/</loc>
 *
 * Chạy trên domain khác (free domain, staging, VPS) ⇒ sitemap nộp cho Google
 * toàn URL của domain mình KHÔNG sở hữu; Google báo "Couldn't fetch" và không
 * index trang nào. Trang vẫn 200, XML vẫn đúng cú pháp ⇒ không có gì để nhìn.
 */

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { OG_PAGES, ogMetadata, type OgPageKey } from '../../src/shared/og-meta'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

describe('Lỗi 1 — og:url phải là đường dẫn CỦA TỪNG TRANG', () => {
  it('mặc định vẫn là "/" để không phá trang chủ', () => {
    expect(ogMetadata('home').openGraph?.url).toBe('/')
  })

  it('truyền path thì og:url đổi theo (không còn luôn là "/")', () => {
    expect(ogMetadata('rules', '/rules').openGraph?.url).toBe('/rules')
    expect(ogMetadata('howToPlay', '/how-to-play').openGraph?.url).toBe('/how-to-play')
    expect(ogMetadata('privacy', '/privacy').openGraph?.url).toBe('/privacy')
  })

  it('path là TƯƠNG ĐỐI — origin do metadataBase quyết định, không lặp lại', () => {
    // Nếu ai đó truyền `${SITE_URL}/rules` thì đổi domain phải sửa từng trang,
    // và dễ sinh link double-slash. Chỉ cho phép đường dẫn bắt đầu bằng một `/`.
    for (const page of Object.keys(OG_PAGES) as OgPageKey[]) {
      const url = ogMetadata(page, '/x').openGraph?.url
      expect(String(url)).toBe('/x')
      expect(String(url).startsWith('//')).toBe(false)
    }
  })

  it('title/description vẫn riêng cho từng trang (không bị path ghi đè)', () => {
    const meta = ogMetadata('rules', '/rules')
    expect(meta.title).toBe(OG_PAGES.rules.title)
    expect(meta.description).toBe(OG_PAGES.rules.description)
    expect(meta.openGraph?.title).toBe(OG_PAGES.rules.title)
  })

  it('mọi trang có `alternates.canonical` RIÊNG, không dùng chung "/"', () => {
    // Canonical trùng nhau là lỗi nặng hơn og:url: Google gộp mọi trang thành
    // một và chỉ index trang được khai là canonical.
    const canonicalOf: Record<string, string> = {
      rules: '/rules',
      privacy: '/privacy',
      howToPlay: '/how-to-play',
    }
    // Đọc source để bắt trường hợp ai đó gọi `ogMetadata('rules')` mà quên path.
    const appDir = path.join(root, 'src', 'app')
    const checks: Array<[string, string]> = [
      [path.join(appDir, 'rules', 'page.tsx'), "'rules'"],
      [path.join(appDir, 'privacy', 'page.tsx'), "'privacy'"],
      [path.join(appDir, 'how-to-play', 'page.tsx'), "'howToPlay'"],
    ]
    for (const [file, key] of checks) {
      const source = readFileSync(file, 'utf8')
      const expected = canonicalOf[key.replace(/'/g, '')]
      expect(source).toContain(`ogMetadata(${key}, '${expected}')`)
    }
  })
})

describe('Lỗi 2 — origin phải đi vào BUILD, nếu không sẽ bị nướng thành caroduo.com', () => {
  const dockerfile = readFileSync(path.join(root, 'Dockerfile'), 'utf8')
  const compose = readFileSync(path.join(root, 'docker-compose.yml'), 'utf8')

  it('Dockerfile khai build ARG cho cả hai biến origin', () => {
    // Thiếu ARG thì compose chỉ cảnh báo rồi BỎ QUA build arg ⇒ origin lại rơi
    // về mặc định và bug quay lại mà không có lỗi nào.
    expect(dockerfile).toMatch(/^ARG NEXT_PUBLIC_SITE_URL=/m)
    expect(dockerfile).toMatch(/^ARG PUBLIC_ORIGIN=/m)
    // Phải nằm ở stage builder (trước `RUN pnpm build`).
    const argIndex = dockerfile.indexOf('ARG PUBLIC_ORIGIN=')
    const buildIndex = dockerfile.indexOf('RUN pnpm build')
    expect(argIndex).toBeGreaterThan(-1)
    expect(buildIndex).toBeGreaterThan(-1)
    expect(argIndex).toBeLessThan(buildIndex)
  })

  it('compose truyền build args cho service app', () => {
    expect(compose).toContain('args:')
    expect(compose).toContain('PUBLIC_ORIGIN:')
    expect(compose).toContain('NEXT_PUBLIC_SITE_URL:')
  })

  it('.dockerignore vẫn loại .env (secret KHÔNG được vào layer)', () => {
    // Đây là lý do gốc phải dùng build arg thay vì copy .env vào image.
    const ignore = readFileSync(path.join(root, '.dockerignore'), 'utf8')
    expect(ignore.split(/\r?\n/)).toContain('.env')
  })
})

describe('SITE_URL chịu được biến RỖNG (compose truyền "" khi chưa đặt)', () => {
  it('chuỗi rỗng bị coi là "không đặt", không làm sập build', async () => {
    // `'' ?? x` trả về `''`, rồi `new URL('')` ném lỗi giữa `next build` với
    // thông báo chẳng liên quan tới nguyên nhân. Đây là kịch bản thật: compose
    // truyền `PUBLIC_ORIGIN: ${PUBLIC_ORIGIN:-}` ⇒ luôn có biến, có thể rỗng.
    const { SITE_URL } = await import('../../src/shared/og-meta')
    expect(SITE_URL).not.toBe('')
    expect(() => new URL(SITE_URL)).not.toThrow()
    expect(SITE_URL.startsWith('https://')).toBe(true)
  })

  it('không có dấu / ở cuối (ghép `${SITE_URL}/rules` không thành //)', () => {
    const source = readFileSync(path.join(root, 'src', 'shared', 'og-meta.ts'), 'utf8')
    // Có chuẩn hoá bỏ `/` cuối trước khi dùng.
    expect(source).toContain("replace(/\\/+$/, '')")
  })
})
