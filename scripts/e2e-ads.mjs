#!/usr/bin/env node
/**
 * e2e-ads.mjs — core rewarded ads network-agnostic (story 7-5) qua HTTP thật.
 *
 *   ADS_PROVIDER=demo node scripts/e2e-ads.mjs http://localhost:3000
 *
 * ⚠️ `demo` KHÔNG phải quảng cáo thật — chỉ đổi token do server phát để test
 * luồng reward → hint. Production mặc định `none` ⇒ API trả 403, UI ẩn nút.
 * Chưa có doanh thu; AQ3 vẫn chặn network thực.
 *
 * ── Cap lấy từ CODE, không chép tay ────────────────────────────────────────
 * Bản trước hard-code 3 (cap/ngày). Đổi `AD_DAILY_CAP` thì script đỏ oan (hoặc
 * tệ hơn: vẫn xanh nếu ai đó sửa số theo cả hai nơi nhưng lệch nghĩa). Import
 * từ `dist/` — cần `pnpm build:ws` trước khi chạy.
 */
import { AD_DAILY_CAP } from '../dist/shared/ads.js'

const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')

let pass = 0
let fail = 0
const assert = (c, n, d = '') => {
  c ? (pass++, console.log(`✓ ${n}${d ? ` — ${d}` : ''}`))
    : (fail++, console.log(`✗ ${n}${d ? ` — ${d}` : ''}`))
}

async function session() {
  const res = await fetch(`${BASE}/api/session`)
  const cookie = (res.headers.getSetCookie?.() ?? [])
    .map((r) => r.split(';')[0])
    .find((c) => c.startsWith('caroduo_pid='))
  return { cookie, id: (await res.json()).playerId }
}

async function call(p, method, path, body) {
  const headers = { cookie: p.cookie }
  if (body !== undefined) headers['content-type'] = 'application/json'
  const res = await fetch(`${BASE}${path}`, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body),
  })
  let json = null
  try { json = await res.json() } catch { json = null }
  return { status: res.status, json }
}

async function main() {
  console.log(`E2E rewarded ads core trên ${BASE}\n`)
  const a = await session()
  const b = await session()

  const status = await call(a, 'GET', '/api/ads/status')

  /**
   * `ADS_PROVIDER=none` (mặc định production) là trạng thái ĐÚNG theo AQ3: chưa
   * chọn network được duyệt cho 15–17 thì không phát reward. Chạy E2E này trên
   * môi trường `none` phải báo SKIP rõ ràng, không phải đỏ (làm người đọc tưởng
   * app hỏng) và cũng không phải xanh (làm người đọc tưởng luồng reward đã kiểm).
   */
  if (status.json?.enabled !== true) {
    console.log(`SKIP — ADS_PROVIDER=${status.json?.provider ?? 'unknown'} (chưa bật provider).`)
    console.log('      Để kiểm luồng reward: ADS_PROVIDER=demo trong .env rồi chạy lại.')
    console.log('      Đây là trạng thái ĐÚNG cho production khi chưa chốt network (AQ3).')
    return
  }

  assert(status.status === 200 && status.json?.enabled === true, 'provider demo bật', JSON.stringify(status.json))
  assert(status.json?.remaining === AD_DAILY_CAP, `cap ${AD_DAILY_CAP} reward/ngày`, `remaining=${status.json?.remaining}`)

  // Tạo ván correspondence + chơi xong (5 Đen D8..H8).
  const room = await call(a, 'POST', '/api/rooms', {
    mode: 'correspondence', ruleSet: 'vn', opening: 'none', boardSize: 15,
  })
  const code = room.json?.code
  assert(Boolean(code), 'tạo phòng', code)
  await call(b, 'POST', `/api/rooms/${code}/seat`)
  const black = [[3, 7], [4, 7], [5, 7], [6, 7], [7, 7]]
  const white = [[0, 0], [2, 0], [4, 0], [6, 0]]
  let expected = 0
  let last = null
  for (let i = 0; i < 9; i += 1) {
    const [col, row] = i % 2 === 0 ? black[Math.floor(i / 2)] : white[Math.floor(i / 2)]
    for (const p of [a, b]) {
      const r = await call(p, 'POST', `/api/rooms/${code}/moves`, { col, row, expectedMoveCount: expected })
      if (r.status === 200) {
        expected = r.json.moveNumber
        last = r.json
        break
      }
      if (r.json?.reason !== 'not_your_turn') throw new Error(`move rejected: ${r.status} ${JSON.stringify(r.json)}`)
    }
    if (last?.status !== 'playing') break
  }
  assert(last?.status === 'black_win', 'ván kết thúc', `status=${last?.status}`)

  // Trước khi có reward: hint bị từ chối.
  const noToken = await call(a, 'POST', `/api/rooms/${code}/hint`, { token: 'fake' })
  assert(noToken.status === 403, 'không có token ⇒ KHÔNG được hint', `HTTP ${noToken.status}`)

  // Cấp token (giả lập adapter sau khi ad network xác nhận).
  const rewarded = await call(a, 'POST', '/api/ads/reward')
  assert(rewarded.status === 200 && typeof rewarded.json?.token === 'string', 'server cấp token reward')
  assert(rewarded.json?.remaining === AD_DAILY_CAP - 1, 'cap giảm đúng 1 sau khi nhận token', `remaining=${rewarded.json?.remaining}`)
  const token = rewarded.json.token

  // Đổi token lấy hint.
  const hint = await call(a, 'POST', `/api/rooms/${code}/hint`, { token })
  assert(hint.status === 200 && /^[A-S](0[1-9]|1[0-9])$/.test(hint.json?.hint?.notation ?? ''), 'đổi token lấy gợi ý nước đi', hint.json?.hint?.notation)
  assert(!JSON.stringify(hint.json).includes(a.id), 'hint KHÔNG lộ UUID')

  // Dùng lại token ⇒ bị từ chối (AC3: không nhận lợi ích lần 2).
  const replay = await call(a, 'POST', `/api/rooms/${code}/hint`, { token })
  assert(replay.status === 403, 'token dùng lại ⇒ từ chối', `HTTP ${replay.status}`)

  // Người khác không đổi được token của a.
  const other = await call(b, 'POST', `/api/rooms/${code}/hint`, { token })
  assert(other.status === 403, 'token của người khác ⇒ từ chối', `HTTP ${other.status}`)

  // Ván đang chơi ⇒ không phát hint, token không bị tiêu.
  const live = await call(a, 'POST', '/api/rooms', {
    mode: 'correspondence', ruleSet: 'vn', opening: 'none', boardSize: 15,
  })
  await call(a, 'POST', `/api/rooms/${live.json?.code}/seat`)
  const nextToken = (await call(a, 'POST', '/api/ads/reward')).json.token
  const liveHint = await call(a, 'POST', `/api/rooms/${live.json?.code}/hint`, { token: nextToken })
  assert(liveHint.status === 409, 'ván đang chơi ⇒ KHÔNG phát hint', `HTTP ${liveHint.status}`)
  const afterLive = await call(a, 'POST', `/api/rooms/${code}/hint`, { token: nextToken })
  assert(afterLive.status === 200, 'token KHÔNG bị tiêu khi ván chưa xong', `HTTP ${afterLive.status}`)

  // Race thật trên pg Pool: 8 request /reward CÙNG LÚC từ 1 player (b) —
  // row lock trên players phải giữ cap ở 3, không phát 8 token.
  const before = await call(b, 'GET', '/api/ads/status')
  const raced = await Promise.all(
    Array.from({ length: 8 }, () => fetch(`${BASE}/api/ads/reward`, {
      method: 'POST', headers: { cookie: b.cookie },
    }).then(async (r) => ({ status: r.status, json: await r.json() }))),
  )
  const after = await call(b, 'GET', '/api/ads/status')
  assert(after.json?.remaining === before.json?.remaining - AD_DAILY_CAP,
    `8 request reward đồng thời ⇒ CHỈ phát ${AD_DAILY_CAP} (cap)`, `${before.json?.remaining} → ${after.json?.remaining}`)
  assert(raced.filter((r) => r.status === 200).length === AD_DAILY_CAP,
    `${AD_DAILY_CAP} request thành công, ${8 - AD_DAILY_CAP} bị 429`, raced.map((r) => r.status).join(','))

  console.log(`\n${pass} pass / ${fail} fail`)
  if (fail > 0) process.exit(1)
}

main().catch((e) => {
  console.error('\nE2E CRASH:', e instanceof Error ? e.message : String(e))
  process.exit(1)
})
