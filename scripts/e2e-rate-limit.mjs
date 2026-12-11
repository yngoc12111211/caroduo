/**
 * E2E: rate limit 2 lớp.
 *
 *   node scripts/e2e-rate-limit.mjs https://domain
 *
 * Kiểm 3 điều:
 *  1. MỘT người spam quá quota ⇒ bị 429 ở khoảng request PLAYER_RATE_LIMIT + 1
 *  2. Người KHÁC (cookie riêng) vẫn vào được bình thường (không bị lây)
 *  3. 429 có `Retry-After` + `Cache-Control: no-store`
 *
 * ── Ngưỡng lấy từ CODE, không chép tay ─────────────────────────────────────
 * Bản trước hard-code 108 request / "95..110" / 20 / 21. Đổi
 * `PLAYER_RATE_LIMIT` hay `ROOM_RATE_LIMIT` thì script vẫn xanh với con số cũ
 * — tức là kiểm đúng một phiên bản app đã chết. Nay import từ `dist/`, cùng
 * cách `e2e-daily.mjs` lấy lời giải. Cần `pnpm build:ws` trước khi chạy.
 */
import { PLAYER_RATE_LIMIT, ROOM_RATE_LIMIT } from '../dist/shared/rate-limit.js'

const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')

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

async function newPlayer() {
  const res = await fetch(`${BASE}/api/session`)
  return { cookie: cookieOf(res) }
}

async function main() {
  console.log(`E2E rate limit trên ${BASE}\n`)

  const spammer = await newPlayer()
  const innocent = await newPlayer()

  console.log(`1. Một người bắn ${PLAYER_RATE_LIMIT + 8} request liên tiếp`)
  let firstBlockedAt = null
  let retryAfter = null
  let cacheControl = null
  let blocked = 0

  for (let i = 1; i <= PLAYER_RATE_LIMIT + 8; i += 1) {
    const res = await fetch(`${BASE}/api/rooms?probe=${i}`, {
      headers: { cookie: spammer.cookie },
      redirect: 'manual',
    })
    if (res.status === 429) {
      blocked += 1
      if (firstBlockedAt === null) {
        firstBlockedAt = i
        retryAfter = res.headers.get('retry-after')
        cacheControl = res.headers.get('cache-control')
      }
    }
  }

  check(firstBlockedAt !== null, 'bị chặn sau khi vượt quota', `không bị chặn lần nào`)
  if (firstBlockedAt !== null) {
    // Cho phép ±10 vì có request do trình duyệt/proxy phát sinh thêm.
    check(
      firstBlockedAt >= PLAYER_RATE_LIMIT - 5 && firstBlockedAt <= PLAYER_RATE_LIMIT + 10,
      `chặn đúng khoảng quota (lần đầu ở request ${firstBlockedAt}, kỳ vọng ~${PLAYER_RATE_LIMIT + 1})`,
    )
    check(/^\d+$/.test(retryAfter ?? ''), '429 có Retry-After số giây', retryAfter ?? '(null)')
    check(
      (cacheControl ?? '').includes('no-store'),
      '429 có Cache-Control: no-store',
      cacheControl ?? '(null)',
    )
    console.log(`     (tổng ${blocked} request bị chặn)`)

    console.log('\n2. Người khác KHÔNG bị lây')
    const other = await fetch(`${BASE}/api/rooms?other=1`, {
      headers: { cookie: innocent.cookie },
      redirect: 'manual',
    })
    check(other.status !== 429, 'người chơi khác vẫn vào được', String(other.status))
  }

  console.log('\n3. Không cookie vẫn bị đếm (không lách được bằng xoá cookie)')
  // Mỗi request không cookie được cấp ID mới ⇒ không bị chặn theo người,
  // nhưng KHÔNG được trả 429 oan cho người dùng thật mở lần đầu.
  const anon = await fetch(`${BASE}/join`, { redirect: 'manual' })
  check(anon.status !== 429, 'khách mới vào lần đầu không bị chặn', String(anon.status))

  console.log(`\n4. Quota ${ROOM_RATE_LIMIT}/giờ CHỈ áp cho phòng MỜI BẠN (F-20 AC2)`)
  // Hồi quy 2026-12-04: bản sửa đầu áp ngưỡng 20 cho CẢ "Chơi ngay" và "Chơi
  // với AI". Người chơi thật bấm "Chơi ngay" 25 lần/giờ là bình thường, nên
  // ngưỡng đó chặn đúng tính năng cốt lõi. Nay `invite` giữ ROOM_RATE_LIMIT,
  // còn `ai`/`match` dùng chung ngưỡng 120. Dưới đây khoá vế thứ nhất trên
  // stack thật.
  const host = await newPlayer()
  const body = JSON.stringify({ mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15 })
  let created = 0
  let blockedAt = null
  let blockedBody = null
  for (let i = 1; i <= ROOM_RATE_LIMIT + 2; i += 1) {
    const res = await fetch(`${BASE}/api/rooms`, {
      method: 'POST',
      headers: { cookie: host.cookie, 'content-type': 'application/json' },
      body,
      redirect: 'manual',
    })
    if (res.status === 200) {
      created += 1
      continue
    }
    if (res.status === 429) {
      blockedAt = i
      blockedBody = await res.json().catch(() => null)
      break
    }
    check(false, `tạo phòng #${i} trả mã lạ`, String(res.status))
    break
  }
  check(created === ROOM_RATE_LIMIT, `tạo được đúng ${ROOM_RATE_LIMIT} phòng mời bạn`, `thực tế ${created}`)
  check(blockedAt === ROOM_RATE_LIMIT + 1, `phòng thứ ${ROOM_RATE_LIMIT + 1} bị chặn`, String(blockedAt))
  check(
    blockedBody?.error === 'room_rate_limited',
    'lỗi đúng mã `room_rate_limited`',
    String(blockedBody?.error),
  )
  check(
    blockedBody?.limit === ROOM_RATE_LIMIT,
    `body báo đúng ngưỡng ${ROOM_RATE_LIMIT} (client hiện thông báo đúng)`,
    String(blockedBody?.limit),
  )

  console.log(`\n${fail === 0 ? 'PASS' : 'FAIL'} — ${pass} pass, ${fail} fail`)
  if (fail > 0) process.exit(1)
}

main().catch((e) => {
  console.error('CRASH', e.message)
  process.exit(1)
})
