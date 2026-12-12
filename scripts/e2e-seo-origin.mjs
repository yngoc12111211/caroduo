#!/usr/bin/env node
/**
 * e2e-seo-origin.mjs — canonical / og:url / sitemap / robots phải cùng MỘT origin.
 *
 *   node scripts/e2e-seo-origin.mjs https://localhost
 *   PUBLIC_ORIGIN=https://caroduo.com node scripts/e2e-seo-origin.mjs https://caroduo.com
 *
 * ── Hai lỗi thật mà script này canh (sửa 2026-12-02) ───────────────────────
 *
 * 1. `ogMetadata()` đặt cứng `openGraph.url = '/'` cho MỌI trang. Đo trên build
 *    thật: `/rules` và `/how-to-play` đều phát `og:url = https://caroduo.com`.
 *    Dán link hướng dẫn vào Zalo ⇒ crawler coi đó là TRANG CHỦ. Preview vẫn có
 *    tiêu đề đúng nên không ai thấy sai bằng mắt.
 *
 * 2. Origin bị "nướng" lúc build: `.dockerignore` loại `.env`, nên `next build`
 *    không thấy `PUBLIC_ORIGIN` và `SITE_URL` rơi về `caroduo.com`. Container
 *    runtime có `PUBLIC_ORIGIN=<tunnel>` nhưng sitemap vẫn ghi caroduo.com.
 *    Chạy trên domain khác ⇒ nộp cho Google toàn URL mình không sở hữu.
 *
 * ── Mốc so sánh KHÔNG phải Host của request ────────────────────────────────
 * Khi server đặt `PUBLIC_ORIGIN`, app CỐ Ý dùng origin đó — vì đó mới là địa
 * chỉ người chơi thấy. Gọi `https://localhost` mà canonical là tunnel là ĐÚNG.
 * Tiêu chí thật: (1) mọi URL cùng một origin, (2) origin đó không phải host nội
 * bộ, (3) canonical của mỗi trang là đường dẫn CỦA CHÍNH NÓ.
 */

import { createHostGuard } from './lib/host-guard.mjs'

const BASE = (process.argv[2] ?? 'https://localhost').replace(/\/$/, '')

let pass = 0
let fail = 0
const assert = (cond, name, detail = '') => {
  if (cond) {
    pass += 1
    console.log(`✓ ${name}${detail ? ` — ${detail}` : ''}`)
  } else {
    fail += 1
    console.log(`✗ ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

const get = async (p) => (await fetch(`${BASE}${p}`)).text()

/**
 * Host mà người chơi không bao giờ thấy: bind nội bộ của Docker/Next.
 *
 * Luật phụ thuộc TARGET (xem `scripts/lib/host-guard.mjs`): `0.0.0.0` và tên
 * service Docker luôn sai; `localhost` chỉ sai khi target là domain thật. Bản
 * cũ coi `localhost` là rác tuyệt đối ⇒ 8 assert đỏ oan ngay khi `.env` dev
 * được dọn đúng (bỏ `PUBLIC_ORIGIN` trỏ tunnel chết).
 */
const { isJunk } = createHostGuard(new URL(BASE).host)

const pages = [
  ['/rules', '/rules'],
  ['/how-to-play', '/how-to-play'],
  ['/privacy', '/privacy'],
]

console.log(`E2E SEO origin trên ${BASE}\n`)

const seenOrigins = []

for (const [pathname, expectedPath] of pages) {
  const html = await get(pathname)
  const canonical = /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1]
  const ogUrl = /<meta property="og:url" content="([^"]*)"/.exec(html)?.[1]

  assert(canonical !== undefined, `${pathname} có canonical`)
  assert(ogUrl !== undefined, `${pathname} có og:url`)

  if (canonical !== undefined) {
    const u = new URL(canonical)
    seenOrigins.push(u.origin)
    assert(u.pathname === expectedPath, `${pathname} canonical đúng đường dẫn`, u.pathname)
    assert(!isJunk(canonical), `${pathname} canonical KHÔNG phải host nội bộ`, u.host)
  }
  if (ogUrl !== undefined) {
    const u = new URL(ogUrl)
    seenOrigins.push(u.origin)
    assert(u.pathname === expectedPath, `${pathname} og:url KHÔNG phải trang chủ`, u.pathname)
    assert(!isJunk(ogUrl), `${pathname} og:url KHÔNG phải host nội bộ`, u.host)
  }
}

// Lỗi nặng nhất: mọi trang cùng canonical ⇒ Google chỉ index đúng một trang.
const canonicals = []
for (const [pathname] of pages) {
  const html = await get(pathname)
  canonicals.push(/<link rel="canonical" href="([^"]*)"/.exec(html)?.[1])
}
assert(
  new Set(canonicals).size === canonicals.length,
  'canonical KHÁC nhau giữa các trang',
  canonicals.join(' | '),
)

const sitemap = await get('/sitemap.xml')
const locs = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1])
assert(locs.length >= 5, 'sitemap có đủ URL', `${locs.length} url`)
assert(locs.every((u) => !isJunk(u)), 'MỌI url trong sitemap KHÔNG phải host nội bộ')

const robots = await get('/robots.txt')
const sitemapLine = /Sitemap: (\S+)/.exec(robots)?.[1]
assert(sitemapLine !== undefined, 'robots.txt có Sitemap')
if (sitemapLine !== undefined) assert(!isJunk(sitemapLine), 'robots Sitemap không phải host nội bộ')

const sitemapOrigins = new Set(locs.map((u) => new URL(u).origin))
assert(sitemapOrigins.size === 1, 'sitemap dùng đúng MỘT origin', [...sitemapOrigins].join(' vs '))

// Nhất quán toàn cục: canonical, og:url, sitemap, robots cùng một origin.
const allOrigins = new Set([...seenOrigins, ...sitemapOrigins])
if (sitemapLine !== undefined) allOrigins.add(new URL(sitemapLine).origin)
assert(
  allOrigins.size === 1,
  'canonical + og:url + sitemap + robots dùng CÙNG một origin',
  [...allOrigins].join(' vs '),
)

const envOrigin = (process.env.PUBLIC_ORIGIN ?? '').trim().replace(/\/$/, '')
if (envOrigin !== '') {
  assert(
    [...allOrigins][0] === new URL(envOrigin).origin,
    'origin khớp PUBLIC_ORIGIN',
    `${[...allOrigins][0]} (kỳ vọng ${new URL(envOrigin).origin})`,
  )
}

console.log(`\n${pass} pass / ${fail} fail`)
process.exit(fail === 0 ? 0 : 1)
