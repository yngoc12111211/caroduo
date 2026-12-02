#!/usr/bin/env node
/**
 * e2e-ads-ssv.mjs — luồng GAM rewarded web + SSV (AQ3) qua HTTP thật.
 *
 *   ADS_SSV_SECRET='...' node scripts/e2e-ads-ssv.mjs http://localhost:3000
 *
 * Script đóng vai GOOGLE: ký callback bằng cùng secret với server, gọi
 * GET /api/ads/ssv, rồi đóng vai CLIENT nhận token + đổi hint.
 * KHÔNG có quảng cáo thật, KHÔNG sinh tiền — chỉ chứng minh giao thức.
 *
 * ⚠️ Production cần ADS_PROVIDER=gam + AD_SSV_SECRET + AD_SSV_AD_UNIT
 * (+ AD_GAM_NETWORK_CODE). Chạy local với env đó trong container app.
 */

import { createHmac } from 'node:crypto'

const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')
// Tên biến phải khớp SERVER (`AD_SSV_SECRET`, xem `src/server/ads/config.ts`).
// Bản cũ đọc `ADS_SSV_SECRET` — lệch một chữ nên script không bao giờ chạy được
// dù cấu hình đúng. Giữ tên cũ làm fallback để không phá lệnh đã ghi trong tài liệu.
const SECRET = process.env.AD_SSV_SECRET ?? process.env.ADS_SSV_SECRET ?? ''
const FORMAT = process.env.AD_SSV_FORMAT === 'query' ? 'query' : 'caroduo'
const ENCODING = process.env.AD_SSV_ENCODING === 'hex' ? 'hex' : 'base64url'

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

async function playFinishedGame(p) {
  const created = await call(p, 'POST', '/api/rooms', {
    mode: 'correspondence', ruleSet: 'vn', opening: 'none', boardSize: 15,
  })
  const code = created.json?.code
  const other = await session()
  await call(other, 'POST', `/api/rooms/${code}/seat`)
  const black = [[3, 7], [4, 7], [5, 7], [6, 7], [7, 7]]
  const white = [[0, 0], [2, 0], [4, 0], [6, 0]]
  let expected = 0
  let last = null
  for (let i = 0; i < 9; i += 1) {
    const [col, row] = i % 2 === 0 ? black[Math.floor(i / 2)] : white[Math.floor(i / 2)]
    for (const who of [p, other]) {
      const r = await call(who, 'POST', `/api/rooms/${code}/moves`, { col, row, expectedMoveCount: expected })
      if (r.status === 200) { expected = r.json.moveNumber; last = r.json; break }
      if (r.json?.reason !== 'not_your_turn') throw new Error(`move: ${r.status} ${JSON.stringify(r.json)}`)
    }
    if (last?.status !== 'playing') break
  }
  if (last?.status !== 'black_win') throw new Error(`ván không kết thúc: ${last?.status}`)
  return code
}

/** Ký giống signatureBase() trong src/server/ads/ssv.ts. */
function sign(url, secret, format = 'caroduo', encoding = 'base64url') {
  const i = url.indexOf('?')
  const path = i < 0 ? url : url.slice(0, i)
  const query = i < 0 ? '' : url.slice(i + 1)
  const params = new URLSearchParams(query)
  params.delete('signature')
  let base
  if (format === 'query') {
    base = query.replace(/(^|&)signature=[^&]*&?/, '').replace(/&$/, '')
  } else {
    const pairs = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`)
    base = `GET\n${path}?${pairs.join('&')}`
  }
  return createHmac('sha256', secret).update(base).digest(encoding)
}

async function main() {
  console.log(`E2E GAM SSV trên ${BASE} (format=${FORMAT}, encoding=${ENCODING})\n`)
  const p = await session()

  const status = await call(p, 'GET', '/api/ads/status')

  /**
   * Hai chế độ, hai mục đích — đừng trộn:
   *
   * 1. Chưa cấu hình, server đang `none` (mặc định production, đúng AQ3):
   *    thứ cần kiểm là SSV từ chối mọi callback — KHÔNG được ai tự ký được
   *    reward. Đây là hành vi quan trọng phải có test.
   *
   * 2. Đã cấu hình `gam` + secret: kiểm toàn bộ giao thức (script đóng vai
   *    Google ký callback). Cần `ADS_SSV_SECRET` ≥ 32 bytes truyền vào script.
   */
  const gamConfigured = status.json?.provider === 'gam' && status.json?.enabled === true

  if (!gamConfigured) {
    /**
     * `demo` là chế độ E2E cố ý phát token KHÔNG qua SSV — nên không kiểm SSV
     * ở đây được, và cũng KHÔNG được coi là lỗi. Chỉ `none` mới là trạng thái
     * "phải từ chối tất cả".
     */
    if (status.json?.provider === 'demo') {
      console.log('SKIP — server đang provider=demo (phát token không qua SSV).')
      console.log('     Muốn kiểm giao thức SSV: ADS_PROVIDER=gam + AD_SSV_SECRET + AD_SSV_AD_UNIT.')
      return
    }

    assert(
      status.json?.provider === 'none',
      `provider là none khi chưa cấu hình (được thấy: ${status.json?.provider})`,
    )
    // Gọi SSV bằng mọi cách: không có signature, signature rác, signature dài
    // đủ nhưng sai. Cả ba đều phải bị từ chối — nếu một cái lọt là lỗ hổng
    // (ai cũng tự phát được reward cho mình).
    const probes = [
      '/api/ads/ssv?caroduo_sid=fake&timestamp=1&reward=1',
      '/api/ads/ssv?caroduo_sid=fake&timestamp=1&reward=1&signature=deadbeef',
      `/api/ads/ssv?caroduo_sid=fake&timestamp=1&reward=1&signature=${encodeURIComponent('x'.repeat(43))}`,
    ]
    for (const url of probes) {
      const res = await fetch(`${BASE}${url}`)
      assert(res.status >= 400, `SSV từ chối callback chưa cấu hình (HTTP ${res.status})`, url.slice(0, 60))
    }

    // Reward endpoint phải tắt hẳn — không phát token nào.
    const reward = await call(p, 'POST', '/api/ads/reward', {})
    assert(reward.status >= 400, 'không phát token reward khi provider none', `HTTP ${reward.status}`)

    console.log(`\nSKIP phần giao thức GAM — chưa cấu hình (ADS_PROVIDER=${status.json?.provider}).`)
    console.log('     Để kiểm đầy đủ: ADS_PROVIDER=gam + AD_SSV_SECRET + AD_SSV_AD_UNIT,')
    console.log("     rồi: $env:AD_SSV_SECRET='<secret ≥32 bytes>'; node scripts/e2e-ads-ssv.mjs <url>")
    console.log(`\n${pass} pass / ${fail} fail`)
    if (fail > 0) process.exit(1)
    return
  }

  if (SECRET.length < 32) {
    console.log(`SKIP — server đang provider=gam nhưng script thiếu ADS_SSV_SECRET ≥ 32 bytes.`)
    console.log('     Truyền cùng secret với server rồi chạy lại.')
    return
  }

  assert(status.json?.provider === 'gam' && status.json?.enabled === true, 'provider gam bật', JSON.stringify(status.json))

  const opened = await call(p, 'POST', '/api/ads/session')
  assert(opened.status === 200 && typeof opened.json?.sessionId === 'string', 'xin reward session', JSON.stringify(opened.json).slice(0, 160))
  assert(opened.json?.tfat === 0, 'người lớn ⇒ TFAT=0', `tfat=${opened.json?.tfat}`)
  assert(typeof opened.json?.ssvParams === 'string' && opened.json.ssvParams.includes('caroduo_sid'), 'SSV params có session id')

  // Trước callback: /reward phải TỪ CHỐI.
  const early = await call(p, 'POST', '/api/ads/reward', { sessionId: opened.json.sessionId })
  assert(early.status === 403 && early.json?.error === 'ad_not_verified', 'chưa SSV ⇒ KHÔNG có token', `HTTP ${early.status}`)

  // Google gọi SSV callback. Dùng URL tương đối như route nhận (nextUrl.href).
  const ts = Date.now()
  const base = `/api/ads/ssv?caroduo_sid=${encodeURIComponent(opened.json.sessionId)}&timestamp=${ts}&reward=1`
  const signed = `${base}&signature=${encodeURIComponent(sign(base, SECRET, FORMAT, ENCODING))}`
  const callback = await fetch(`${BASE}${signed}`)
  assert(callback.status === 200, `SSV callback hợp lệ (${FORMAT}/${ENCODING}) ⇒ 200`, `HTTP ${callback.status}`)

  // Sai chữ ký ⇒ không phát thêm token.
  const bad = `${base}&signature=${encodeURIComponent(sign(base, 'wrong-secret-that-is-long-enough-123456', FORMAT, ENCODING))}`
  const badCallback = await fetch(`${BASE}${bad}`)
  assert(badCallback.status === 401, 'SSV sai chữ ký ⇒ 401', `HTTP ${badCallback.status}`)

  const claimed = await call(p, 'POST', '/api/ads/reward', { sessionId: opened.json.sessionId })
  assert(claimed.status === 200 && typeof claimed.json?.token === 'string', 'sau SSV ⇒ nhận token', claimed.json?.error)
  const token = claimed.json.token

  const retryClaim = await call(p, 'POST', '/api/ads/reward', { sessionId: opened.json.sessionId })
  assert(retryClaim.status === 200 && retryClaim.json?.token === token, 'retry /reward ⇒ cùng 1 token (idempotent)')

  const code = await playFinishedGame(p)
  const hint = await call(p, 'POST', `/api/rooms/${code}/hint`, { token })
  assert(hint.status === 200 && /^[A-S](0[1-9]|1[0-9])$/.test(hint.json?.hint?.notation ?? ''), 'đổi token lấy hint', hint.json?.hint?.notation)
  assert(!JSON.stringify(hint.json).includes(p.id), 'hint KHÔNG lộ UUID')

  const replay = await call(p, 'POST', `/api/rooms/${code}/hint`, { token })
  assert(replay.status === 403, 'token dùng lại ⇒ từ chối', `HTTP ${replay.status}`)

  // Race thật trên pg Pool: 5 callback CÙNG LÚC cho 1 session. Row lock phải
  // đảm bảo CHỈ 1 token được phát ⇒ status remaining giảm đúng 1 (2→1).
  const beforeRace = await call(p, 'GET', '/api/ads/status')
  const raced = await call(p, 'POST', '/api/ads/session')
  const raceTs = Date.now()
  const raceBase = `/api/ads/ssv?caroduo_sid=${encodeURIComponent(raced.json.sessionId)}&timestamp=${raceTs}&reward=1`
  const raceSigned = `${raceBase}&signature=${encodeURIComponent(sign(raceBase, SECRET, FORMAT, ENCODING))}`
  const results = await Promise.all(
    Array.from({ length: 5 }, () => fetch(`${BASE}${raceSigned}`).then((r) => r.status)),
  )
  assert(results.every((s) => s === 200), '5 callback đồng thời ⇒ tất cả 200 (idempotent)', results.join(','))
  const afterRace = await call(p, 'GET', '/api/ads/status')
  assert(
    afterRace.json?.remaining === beforeRace.json?.remaining - 1,
    '5 callback đồng thời ⇒ CHỈ phát 1 reward',
    `${beforeRace.json?.remaining} → ${afterRace.json?.remaining}`,
  )

  console.log(`\n${pass} pass / ${fail} fail`)
  if (fail > 0) process.exit(1)
}

main().catch((e) => {
  console.error('\nE2E CRASH:', e instanceof Error ? e.message : String(e))
  process.exit(1)
})
