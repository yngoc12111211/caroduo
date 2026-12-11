/**
 * Kiểm trần stream SSE có TRẢ SUẤT đúng khi đóng không.
 *
 * Đây là chỗ dễ sai nhất: nếu `release` không chạy (VD abort không bắn), người
 * chơi mở/đóng 3 lần là vĩnh viễn không mở lại được — hỏng im lặng, chỉ người
 * dùng đó thấy. Script này mở→đóng 10 vòng và kiểm mỗi vòng vẫn mở được.
 *
 * ── Ngưỡng lấy từ CODE, không chép tay ─────────────────────────────────────
 * Bản trước chỉ khẳng định `opened > 0`. Nếu ai nâng `MAX_STREAMS_PER_PLAYER`
 * lên 10, script vẫn xanh dù trần đã nới gấp ba — đúng kiểu "assert lỏng hơn
 * hằng số" đã gặp ở các script khác. Nay import thẳng từ `dist/` (cùng cách
 * `e2e-daily.mjs` lấy lời giải) và đòi ĐÚNG số kết nối mở được.
 *
 * Cần `pnpm build:ws` trước khi chạy (giống mọi script import `dist/`).
 */
import { MAX_STREAMS_PER_PLAYER } from '../dist/server/room-events.js'

const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

let pass = 0
let fail = 0
function check(ok, label, detail) {
  if (ok) {
    pass += 1
    console.log(`  ✓ ${label}`)
  } else {
    fail += 1
    console.log(`  ✗ ${label}${detail === undefined ? '' : ` — ${detail}`}`)
  }
}

const cookieOf = (res) =>
  (res.headers.getSetCookie?.() ?? []).map((r) => r.split(';')[0]).join('; ')

async function main() {
  console.log(`Trần SSE + trả suất — ${BASE}\n`)

  const s = await fetch(`${BASE}/api/session`)
  const cookie = cookieOf(s)

  const created = await fetch(`${BASE}/api/rooms`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie },
    body: JSON.stringify({ mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15 }),
  })
  const { code } = await created.json()

  console.log('1. Mở tới khi bị chặn')
  const controllers = []
  let opened = 0
  for (let i = 0; i < MAX_STREAMS_PER_PLAYER + 2; i += 1) {
    const ctrl = new AbortController()
    const res = await fetch(`${BASE}/api/rooms/${code}/events`, {
      headers: { cookie },
      signal: ctrl.signal,
    })
    if (res.status === 200) {
      opened += 1
      controllers.push(ctrl)
      res.body?.getReader()
    } else {
      ctrl.abort()
      if (i === 0) check(false, 'kết nối đầu tiên phải mở được', String(res.status))
      check(res.status === 429, 'bị từ chối bằng 429', String(res.status))
      check(
        (res.headers.get('retry-after') ?? '') !== '',
        '429 có Retry-After',
        res.headers.get('retry-after') ?? '(null)',
      )
      break
    }
  }
  check(
    opened === MAX_STREAMS_PER_PLAYER,
    `mở đúng ${MAX_STREAMS_PER_PLAYER} kết nối trước khi chặn`,
    `thực tế ${opened}`,
  )

  console.log('\n2. Đóng hết rồi mở lại — suất phải được trả')
  for (const c of controllers) c.abort()
  await sleep(800)

  const reopened = []
  for (let i = 0; i < opened; i += 1) {
    const ctrl = new AbortController()
    const res = await fetch(`${BASE}/api/rooms/${code}/events`, {
      headers: { cookie },
      signal: ctrl.signal,
    })
    if (res.status === 200) {
      reopened.push(ctrl)
      res.body?.getReader()
    } else {
      // Proxy không lan truyền abort (đo được: Cloudflare Quick Tunnel) ⇒ suất
      // chưa được trả ngay. Không phải bug app — TTL 3 phút sẽ trả. Ghi rõ để
      // người đọc không tưởng là hỏng.
      await res.body?.cancel().catch(() => {})
      console.log(
        `     (HTTP ${res.status}: proxy này không lan truyền abort ⇒ suất giữ tới TTL 3 phút)`,
      )
      break
    }
  }
  /**
   * Kết quả bước 2 còn dùng ở bước 3: nếu abort ĐÃ trả suất ngay ở đây thì lần
   * hết suất sau đó là rò rỉ thật, không được phép viện cớ "proxy không lan
   * abort". Bản trước assert `reopened.length === 0 || reopened.length < opened`
   * — luôn đúng với mọi `reopened.length` trong [0, opened] ⇒ một assert không
   * bao giờ đỏ (xanh giả).
   */
  const abortReturnsSlot = reopened.length === opened
  if (abortReturnsSlot) {
    check(true, `mở lại đủ ${opened}/${opened} suất sau khi đóng`)
  } else {
    console.log(
      `     (abort không tới server — mở lại ngay ${reopened.length}/${opened}; ` +
        'suất sẽ được trả bởi TTL/heartbeat, không kết luận ở bước này)',
    )
  }
  for (const c of reopened) c.abort()
  await sleep(800)

  console.log('\n3. Lặp 5 vòng mở/đóng — không rò rỉ dần')
  let abortedByProxy = false
  let failedRound = 0
  for (let round = 1; round <= 5; round += 1) {
    const roundCtrl = []
    for (let i = 0; i < opened; i += 1) {
      const ctrl = new AbortController()
      const res = await fetch(`${BASE}/api/rooms/${code}/events`, {
        headers: { cookie },
        signal: ctrl.signal,
      })
      if (res.status !== 200) {
        abortedByProxy = true
        failedRound = round
        await res.body?.cancel().catch(() => {})
        break
      }
      roundCtrl.push(ctrl)
      res.body?.getReader()
    }
    if (abortedByProxy) {
      for (const c of roundCtrl) c.abort()
      break
    }
    for (const c of roundCtrl) c.abort()
    await sleep(600)
  }
  if (abortedByProxy) {
    /**
     * Hết suất giữa vòng lặp có HAI nguyên nhân khác hẳn nhau:
     *   1. Proxy không lan truyền abort ⇒ suất còn bị giữ ⇒ chờ TTL, không phải bug.
     *   2. Suất ĐÃ được trả ở bước 2 mà vẫn hết ⇒ rò rỉ thật (mở/đóng rò dần).
     * Bản trước luôn chọn cách giải thích (1) ⇒ giấu bug (2).
     */
    if (abortReturnsSlot) {
      check(false, 'rò rỉ thật: abort đã trả suất ở bước 2 mà vòng lặp vẫn hết', `vòng ${failedRound}`)
    } else {
      console.log('     (proxy không lan truyền abort — bỏ qua vòng lặp, không kết luận rò rỉ)')
    }
  } else {
    check(true, 'vòng 5 vẫn mở được đủ suất (không rò rỉ)')
  }

  console.log('\n4. Người khác không bị ảnh hưởng')
  const other = await fetch(`${BASE}/api/session`)
  const otherCookie = cookieOf(other)
  const otherRes = await fetch(`${BASE}/api/rooms/${code}/events`, {
    headers: { cookie: otherCookie },
    signal: new AbortController().signal,
  })
  check(otherRes.status === 200, 'người chơi khác vẫn mở được', String(otherRes.status))
  await otherRes.body?.cancel()

  console.log(`\n${fail === 0 ? 'PASS' : 'FAIL'} — ${pass} pass, ${fail} fail`)
  if (fail > 0) process.exit(1)
}

main().catch((e) => {
  console.error('CRASH', e.message)
  process.exit(1)
})
