#!/usr/bin/env node
/**
 * e2e-session.mjs — danh tính ẩn danh + quyền riêng tư (F-13) qua HTTP thật.
 *
 *   node scripts/e2e-session.mjs http://localhost:3000
 *
 * Kiểm: cookie HttpOnly/SameSite/1 năm, middleware KHÔNG tin header client,
 * đặt tên (PATCH /api/player/name), restore từ hint, chặn hint giả, xóa dữ liệu
 * (anonymize) rồi restore bị từ chối.
 *
 * Hồi quy bug thứ 5: `setDisplayName` UPDATE mà không ensurePlayer ⇒ người dùng
 * đặt tên NGAY khi vào trang (trước khi chơi ván nào) bị mất tên silently,
 * rồi restore hint trả 403 dù ID vẫn active.
 */
const BASE = process.argv[2] ?? 'http://localhost:3000'

let pass = 0
let fail = 0
const assert = (c, n, d = '') => {
  c ? (pass++, console.log(`✓ ${n}${d ? ` — ${d}` : ''}`))
    : (fail++, console.log(`✗ ${n}${d ? ` — ${d}` : ''}`))
}

async function call(cookie, method, path, body) {
  const headers = {}
  if (cookie) headers.cookie = cookie
  if (body !== undefined) headers['content-type'] = 'application/json'
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  let json = null
  try {
    json = await res.json()
  } catch {
    json = null
  }
  const setCookies = res.headers.getSetCookie?.() ?? []
  return { res, json, setCookies }
}

async function main() {
  console.log(`E2E session/privacy trên ${BASE}\n`)

  // 1. Session mới
  const s0 = await call(null, 'GET', '/api/session')
  assert(s0.res.status === 200 && /^[0-9a-f-]{36}$/.test(s0.json?.playerId ?? ''), 'session cấp UUID ẩn danh', s0.json?.playerId)
  const cookieHeader = s0.setCookies.find((r) => r.startsWith('caroduo_pid=')) ?? ''
  assert(cookieHeader !== '', 'cookie caroduo_pid được set')
  assert(/HttpOnly/i.test(cookieHeader), 'cookie HttpOnly')
  assert(/SameSite=Lax/i.test(cookieHeader), 'cookie SameSite=Lax')
  assert(/Max-Age=31536000/.test(cookieHeader), 'cookie 1 năm')
  const id = s0.json.playerId
  const cookie = cookieHeader.split(';')[0]

  // 2. Middleware ghi đè header do client gửi
  const forged = await fetch(`${BASE}/api/session`, {
    headers: {
      cookie: 'caroduo_pid=forged-forged-forged',
      'x-caroduo-player': '00000000-0000-4000-8000-000000000000',
    },
  })
  const forgedJson = await forged.json()
  assert(forgedJson.playerId !== '00000000-0000-4000-8000-000000000000', 'middleware không tin x-caroduo-player từ client')

  // 3. Đặt tên — phải tự tạo row players (lazy create)
  const name = `Anh Test ${Math.floor(Math.random() * 1000)}`
  const named = await call(cookie, 'PATCH', '/api/player/name', { name })
  assert(named.res.status === 200, 'đặt tên hiển thị (PATCH)', `HTTP ${named.res.status}`)

  // 4. Restore từ hint
  const restored = await call(null, 'POST', '/api/session/restore', { hint: id })
  assert(restored.res.status === 200 && restored.json?.restored === true, 'restore từ hint hợp lệ')
  assert(restored.json?.playerId === id, 'restore đúng ID')
  // Trình duyệt apply SET-COOKIE theo thứ tự; route ghi đè middleware ⇒ cái CUỐI.
  const restoredCookie = restored.setCookies
    .map((r) => r.split(';')[0])
    .filter((c) => c.startsWith('caroduo_pid='))
    .at(-1)
  assert(restoredCookie?.startsWith(`caroduo_pid=${id}.`), 'restore set lại cookie đã ký đúng hint')

  // 5. Chặn hint giả / không tồn tại
  const bad = await call(null, 'POST', '/api/session/restore', { hint: 'not-a-uuid' })
  assert(bad.res.status === 400, 'hint sai định dạng ⇒ 400')
  const unknown = await call(null, 'POST', '/api/session/restore', { hint: '12345678-1234-4234-8234-123456789012' })
  assert(unknown.res.status === 403, 'hint không tồn tại ⇒ 403 (không lộ thông tin)')

  // 6. Xóa dữ liệu
  const deleted = await call(restoredCookie, 'POST', '/api/session/delete')
  assert(deleted.res.status === 200 && deleted.json?.ok === true, 'xóa dữ liệu thành công')
  // `deletedAt` là mốc DB thật (đã xoá xong), `deadline` là hạn chót NFR-S6.
  // Không được trùng nhau — nếu trùng thì ai đó lại bịa now+24h.
  assert(typeof deleted.json?.deletedAt === 'string', 'trả mốc xoá thật deletedAt')
  assert(
    new Date(deleted.json.deletedAt).getTime() <= Date.now() + 5_000,
    'deletedAt không ở tương lai (dữ liệu đã xoá ngay)',
  )
  assert(
    new Date(deleted.json?.deadline).getTime() > Date.now(),
    'deadline vẫn là hạn chót 24h',
  )
  const expired = deleted.setCookies.find((r) => r.startsWith('caroduo_pid=')) ?? ''
  assert(/Max-Age=0/.test(expired), 'cookie hết hạn sau khi xóa')

  // 7. Sau anonymize ⇒ hint cũ không restore được nữa
  const afterDelete = await call(null, 'POST', '/api/session/restore', { hint: id })
  assert(afterDelete.res.status === 403, 'sau xóa ⇒ restore bị từ chối')

  console.log(`\n${pass} pass / ${fail} fail`)
  if (fail > 0) process.exit(1)
}

main().catch((e) => {
  console.error('\nE2E CRASH:', e.message)
  process.exit(1)
})
