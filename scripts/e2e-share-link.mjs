#!/usr/bin/env node
/**
 * e2e-share-link.mjs — link "mời bạn" phải trỏ host THẬT người chơi đang mở.
 *
 *   node scripts/e2e-share-link.mjs https://caroduo.com
 *   node scripts/e2e-share-link.mjs https://xxx.trycloudflare.com
 *
 * ── Vì sao cần script này ──────────────────────────────────────────────────
 * Bug thật 2026-12-01: chạy sau Caddy/cloudflared, `/api/rooms` trả
 * `https://0.0.0.0:3000/r/<code>` và ô "Link phòng" trên trang render
 * `https://localhost/r/<code>`. Toàn bộ unit test vẫn xanh, mở browser mới thấy.
 * Hậu quả: gửi link cho bạn là bạn không vào được → mất luôn tính năng "chơi
 * bằng link" (USP chính của sản phẩm).
 *
 * Script này kiểm 3 chỗ cùng phải dùng MỘT origin:
 *   1. `POST /api/rooms` → `url`
 *   2. HTML `/r/<code>` → ô "Link phòng"
 *   3. `<meta property="og:url">` → crawler preview
 *
 * ── PUBLIC_ORIGIN thắng Host header (có chủ đích) ─────────────────────────
 * Khi server cấu hình `PUBLIC_ORIGIN` (production, hoặc tunnel tạm), app CỐ Ý
 * trả origin đó thay vì Host của request — vì Host do client gửi và có thể bị
 * sửa. Vì vậy tiêu chí đúng không phải "host == host đang gọi", mà là:
 *   - link phải cùng MỘT host ở cả 3 chỗ (nhất quán)
 *   - link phải mở được: không phải host nội bộ KHÔNG BAO GIỜ mở được
 *     (0.0.0.0, `app`, `ws`); và không phải loopback khi target là domain thật
 *   - nếu server KHÔNG cấu hình PUBLIC_ORIGIN thì mới bắt buộc == Host
 *
 * Chỉ dùng `fetch` của Node 22 — không dependency, không đụng DB.
 */

import { createHostGuard } from './lib/host-guard.mjs'

const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')

let pass = 0
let fail = 0
const assert = (cond, name, detail = '') => {
  cond
    ? (pass++, console.log(`✓ ${name}${detail ? ` — ${detail}` : ''}`))
    : (fail++, console.log(`✗ ${name}${detail ? ` — ${detail}` : ''}`))
  return cond
}

const HOST = new URL(BASE).host
const { isJunk, targetIsLoopback: TARGET_IS_LOOPBACK } = createHostGuard(HOST)

function cookieHeader(res) {
  return (res.headers.getSetCookie?.() ?? []).map((r) => r.split(';')[0]).join('; ')
}

async function main() {
  console.log(`E2E share link trên ${BASE}\n`)

  const session = await fetch(`${BASE}/api/session`)
  const cookie = cookieHeader(session)
  if (!assert(cookie !== '', 'có cookie ẩn danh')) throw new Error('không lấy được session')

  const created = await fetch(`${BASE}/api/rooms`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie },
    body: JSON.stringify({ mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15 }),
  })
  const body = await created.json()
  const code = body.code
  if (!assert(Boolean(code), 'tạo phòng', `code=${code}`)) throw new Error('không tạo được phòng')

  /**
   * Origin server CỐ Ý trả về. Có `PUBLIC_ORIGIN` (production/tunnel) thì đó là
   * origin chuẩn — không phải Host của request. Không có thì phải trùng Host.
   * Truyền qua env để script biết kỳ vọng:
   *   PUBLIC_ORIGIN=https://caroduo.com node scripts/e2e-share-link.mjs https://localhost
   */
  const configured = (process.env.PUBLIC_ORIGIN ?? '').trim().replace(/\/$/, '')
  const expectedHost = configured !== '' ? new URL(configured).host : HOST
  if (configured !== '') console.log(`PUBLIC_ORIGIN đang bật → kỳ vọng host: ${expectedHost}\n`)

  // 1. API trả link
  assert(typeof body.url === 'string', 'API trả url')
  assert(!isJunk(body.url), 'API url KHÔNG phải host nội bộ', body.url)
  assert(new URL(body.url).host === expectedHost, 'API url đúng host', `${body.url} (kỳ vọng ${expectedHost})`)
  assert(body.url.endsWith(`/r/${code}`), 'API url đúng định dạng /r/<code>', body.url)

  // 2. HTML ô "Link phòng"
  const page = await (await fetch(`${BASE}/r/${code}`, { headers: { cookie } })).text()
  const shares = [...page.matchAll(/value="(https?:\/\/[^"]*\/r\/\d{6})"/g)].map((m) => m[1])
  if (assert(shares.length > 0, 'trang phòng có ô Link phòng')) {
    const link = shares[0]
    assert(!isJunk(link), 'Link phòng KHÔNG phải host nội bộ', link)
    assert(new URL(link).host === expectedHost, 'Link phòng đúng host', `${link} (kỳ vọng ${expectedHost})`)
    assert(link.endsWith(`/r/${code}`), 'Link phòng đúng mã', link)
  }

  // 2b. Người tạo ĐÃ vào bàn (ván realtime mới có 1 ghế) ⇒ link mời KHÔNG được
  // biến mất. Đây là trạng thái phổ biến nhất: tạo phòng xong vào ngồi chờ bạn.
  // Trước 2026-12-15 ô link chỉ render khi `!isPlaying`, nên biến mất đúng lúc
  // người chơi cần gửi link nhất; câu trạng thái lại nói "Chạm để đi.".
  const seated = await fetch(`${BASE}/api/rooms/${code}/seat`, {
    method: 'POST',
    headers: { cookie },
  })
  assert(seated.status === 200, 'người tạo nhận ghế')
  const seatedPage = await (await fetch(`${BASE}/r/${code}`, { headers: { cookie } })).text()
  // "Chạm để đi." chỉ có ở nhánh ĐANG CHƠI + người xem là người chơi thật ⇒
  // chứng minh ván đã tồn tại (không phải trang chờ) mà link mời vẫn còn.
  assert(seatedPage.includes('Chạm để đi'), 'trang ở nhánh đang chơi (đã có ghế)')
  const seatedShares = [...seatedPage.matchAll(/value="(https?:\/\/[^"]*\/r\/\d{6})"/g)].map((m) => m[1])
  if (assert(seatedShares.length > 0, 'ván 1 ghế vẫn hiện ô Link phòng')) {
    assert(seatedShares[0].endsWith(`/r/${code}`), 'link mời 1 ghế đúng mã', seatedShares[0])
  }

  // 3. og:url — crawler đọc cái này để dựng preview khi dán link vào chat
  const ogMatch = page.match(/<meta property="og:url" content="([^"]+)"/)
  if (assert(ogMatch !== null, 'có og:url')) {
    const ogUrl = ogMatch[1]
    assert(!isJunk(ogUrl), 'og:url KHÔNG phải host nội bộ', ogUrl)
    assert(new URL(ogUrl).host === expectedHost, 'og:url đúng host', `${ogUrl} (kỳ vọng ${expectedHost})`)
  }

  // 5. Cả 3 chỗ phải dùng CÙNG một origin — lệch nhau là link gửi bạn sẽ hỏng
  //    ở một trong các đường (vd API đúng nhưng og sai).
  const hosts = new Set(
    [body.url, shares[0], ogMatch?.[1]]
      .filter((u) => typeof u === 'string')
      .map((u) => {
        try {
          return new URL(u).host
        } catch {
          return '(unparseable)'
        }
      }),
  )
  assert(hosts.size === 1, 'cả 3 chỗ dùng CÙNG một origin', [...hosts].join(' vs '))

  // 4. Không rò host nội bộ ở bất kỳ đâu trong HTML
  assert(!page.includes('0.0.0.0'), 'HTML không chứa 0.0.0.0')
  if (HOST !== 'localhost' && !HOST.startsWith('localhost:')) {
    assert(!page.includes('https://localhost'), 'HTML không chứa https://localhost')
  }

  // 5. Ảnh OG phải tải được qua đúng host đó (nếu 404 thì preview trống)
  const ogImage = await fetch(`${BASE}/og-cover.png`, { method: 'HEAD' })
  assert(ogImage.status === 200, 'og-cover.png tải được', `HTTP ${ogImage.status}`)

  console.log(`\n${pass} pass / ${fail} fail`)
  console.log(`Mã phòng: ${code}`)
  if (fail > 0) process.exit(1)
}

main().catch((err) => {
  console.error('E2E lỗi:', err.message)
  process.exit(1)
})
