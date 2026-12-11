/**
 * Kiểm TTL trả suất khi proxy KHÔNG lan truyền abort (Cloudflare Quick Tunnel).
 *
 * Kịch bản thật: người chơi mở tab kết quả (1 stream), đóng tab, mở lại, đóng,
 * mở lại… Trên proxy không lan truyền abort, mỗi lần đóng KHÔNG trả suất. Không
 * có TTL thì lần thứ 4 sẽ bị 429 vĩnh viễn.
 *
 * Script chờ quá TTL (3 phút + đệm) rồi kiểm suất đã về.
 *
 * ── Ngưỡng lấy từ CODE, không chép tay ─────────────────────────────────────
 * Bản trước hard-code "3 stream". Nếu `MAX_STREAMS_PER_PLAYER` bị nâng lên,
 * script chỉ giữ 3/5 suất ⇒ lần mở kế tiếp đương nhiên 200 ⇒ in
 * "abort trả suất ngay" và PASS, dù chưa hề ép được 429. Đó là xanh giả:
 * assert không bao giờ chạm tới nhánh cần kiểm. Nay import từ `dist/` (cần
 * `pnpm build:ws` trước) và nếu không giữ đủ trần thì báo SKIP thay vì PASS.
 */
import { MAX_STREAMS_PER_PLAYER, STREAM_MAX_LIFETIME_MS } from '../dist/server/room-events.js'

const TTL_S = Math.round(STREAM_MAX_LIFETIME_MS / 1000)
const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')
const WAIT_S = Number(process.argv[3] ?? TTL_S + 20)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const cookieOf = (res) =>
  (res.headers.getSetCookie?.() ?? []).map((r) => r.split(';')[0]).join('; ')

let pass = 0
let fail = 0
const check = (ok, label, detail) => {
  ok ? (pass += 1, console.log(`  ✓ ${label}${detail ? ` — ${detail}` : ''}`))
     : (fail += 1, console.log(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`))
}

async function main() {
  console.log(`Kiểm TTL trả suất trên ${BASE}\n`)
  const s = await fetch(`${BASE}/api/session`)
  const cookie = cookieOf(s)
  const created = await fetch(`${BASE}/api/rooms`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie },
    body: JSON.stringify({ mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15 }),
  })
  const { code } = await created.json()

  const open = async () => {
    const ctrl = new AbortController()
    const res = await fetch(`${BASE}/api/rooms/${code}/events`, {
      headers: { cookie },
      signal: ctrl.signal,
    })
    return { status: res.status, ctrl, res }
  }

  // Mở đầy trần rồi bỏ mặc (mô phỏng đóng tab trên proxy không lan abort).
  const held = []
  for (let i = 0; i < MAX_STREAMS_PER_PLAYER; i += 1) {
    const r = await open()
    if (r.status === 200) {
      held.push(r)
      r.res.body?.getReader()
    } else {
      console.log(`  (đã chạm trần sẵn ở stream ${i + 1}: HTTP ${r.status} — chờ TTL trước)`)
      await r.res.body?.cancel().catch(() => {})
      break
    }
  }
  console.log(`  Đang giữ ${held.length} stream, abort (như đóng tab)…`)
  for (const h of held) h.ctrl.abort()

  // Không giữ đủ trần ⇒ lần mở kế tiếp 200 là HIỂN NHIÊN, không chứng minh
  // abort được lan truyền. Thà SKIP còn hơn PASS sai (runner hiểu `SKIP`).
  if (held.length !== MAX_STREAMS_PER_PLAYER) {
    console.log(
      `\nSKIP — chỉ giữ được ${held.length}/${MAX_STREAMS_PER_PLAYER} stream ` +
        '(suất còn bị giữ từ lần chạy trước?) ⇒ không ép được 429, không kết luận TTL',
    )
    return
  }

  const full = await open()
  console.log(`  Ngay sau abort: HTTP ${full.status} ${full.status === 429 ? '(suất còn bị giữ — đúng với proxy không lan abort)' : ''}`)
  const wasBlocked = full.status === 429
  await full.res.body?.cancel().catch(() => {})

  if (!wasBlocked) {
    console.log('  Proxy này LAN TRUYỀN abort ⇒ suất đã về, không cần chờ TTL.')
    check(true, 'abort trả suất ngay (không cần TTL)')
    console.log(`\n${fail === 0 ? 'PASS' : 'FAIL'} — ${pass} pass, ${fail} fail`)
    return
  }

  console.log(`\n  Chờ ${WAIT_S}s cho TTL (${TTL_S}s)…`)
  const started = Date.now()
  let recovered = null
  while (Date.now() - started < WAIT_S * 1000) {
    await sleep(5000)
    const probe = await open()
    const elapsed = Math.round((Date.now() - started) / 1000)
    if (probe.status === 200) {
      recovered = elapsed
      probe.ctrl.abort()
      await probe.res.body?.cancel().catch(() => {})
      break
    }
    await probe.res.body?.cancel().catch(() => {})
    process.stdout.write(`\r    ${elapsed}s… chưa về (HTTP ${probe.status})`)
  }
  console.log('')

  /**
   * Có HAI cơ chế trả suất, và cơ chế nhanh hơn thường thắng:
   *
   *   1. Heartbeat 25s ghi vào stream đã chết ⇒ `enqueue` throw ⇒ cleanup ⇒ trả.
   *      Đây là cái thực tế bắt được (đo 2026-12-02: về sau ~32s).
   *   2. TTL 3 phút — chốt cuối cho trường hợp write vẫn "thành công" (dữ liệu
   *      nằm trong buffer của proxy) nên (1) không bao giờ bắn.
   *
   * Nên nhãn phải nói "suất được trả", không được nói "nhờ TTL" — nếu không
   * người đọc sẽ hiểu sai cơ chế đang bảo vệ họ.
   */
  check(
    recovered !== null,
    'suất được trả, không bị giữ vĩnh viễn (heartbeat hoặc TTL)',
    recovered === null ? 'không bao giờ về' : `${recovered}s`,
  )
  if (recovered !== null) {
    check(recovered <= WAIT_S, `về trong ${WAIT_S}s`, `${recovered}s`)
    if (recovered < TTL_S - 10) {
      console.log(
        `     (về ở ${recovered}s ⇒ HEARTBEAT phát hiện write hỏng, nhanh hơn TTL ${TTL_S}s)`,
      )
    } else {
      console.log(`     (về ở ${recovered}s ⇒ TTL là cơ chế bắt được)`)
    }
  }

  console.log(`\n${fail === 0 ? 'PASS' : 'FAIL'} — ${pass} pass, ${fail} fail`)
  if (fail > 0) process.exit(1)
}

main().catch((e) => {
  console.error('ERR', e.message)
  process.exit(1)
})
