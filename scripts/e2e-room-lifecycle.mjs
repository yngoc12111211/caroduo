#!/usr/bin/env node
/**
 * e2e-room-lifecycle.mjs — kiểm vòng đời phòng trên stack THẬT (bug #3).
 *
 *   node scripts/e2e-room-lifecycle.mjs https://localhost
 *
 * ── Vì sao cần script này ─────────────────────────────────────────────────
 * `rooms.status` trước 2026-12-03 KHÔNG BAO GIỜ thành 'finished': mọi câu
 * UPDATE rooms đều set 'playing'. Cộng với `expireStaleRooms` không có caller,
 * partial unique index `idx_rooms_code_active` giữ mã phòng vĩnh viễn ⇒ 900.000
 * mã cạn dần dù phòng đã xong từ lâu.
 *
 * Unit test không bắt được vì chúng INSERT thẳng status vào DB. Script này đi
 * qua ĐÚNG đường production: tạo phòng → nhận ghế → chơi tới thắng → kiểm
 * phòng đóng → tạo phòng mới DÙNG LẠI mã cũ.
 *
 * Chỉ dùng HTTP + `ws` có sẵn trong repo (không dependency mới).
 */

import WebSocket from 'ws'

const BASE = process.argv[2] ?? 'http://localhost:3000'
const WS = process.argv[3] ?? BASE.replace(/^http/, 'ws') + '/ws'

let pass = 0
let fail = 0
function check(cond, name, detail = '') {
  if (cond) {
    pass += 1
    console.log(`ok ${name}${detail ? ` — ${detail}` : ''}`)
  } else {
    fail += 1
    console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`)
  }
  return cond
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function newPlayer() {
  const res = await fetch(`${BASE}/api/session`)
  const cookie = (res.headers.getSetCookie?.() ?? [])
    .map((r) => r.split(';')[0])
    .find((c) => c.startsWith('caroduo_pid='))
  const body = await res.json()
  return { cookie, id: body.playerId }
}

function openSocket(player) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(WS, { headers: { cookie: player.cookie } })
    const messages = []
    ws.on('message', (raw) => {
      try {
        messages.push(JSON.parse(raw.toString()))
      } catch {
        messages.push({ raw: raw.toString() })
      }
    })
    ws.on('open', () => resolve({ ws, messages }))
    ws.on('error', reject)
    setTimeout(() => reject(new Error('ws timeout')), 8000)
  })
}

/** Đọc trạng thái phòng qua SSR — nguồn sự thật người chơi nhìn thấy. */
async function roomPage(code, cookie) {
  const res = await fetch(`${BASE}/r/${code}`, { headers: cookie ? { cookie } : {} })
  return { status: res.status, html: await res.text() }
}

async function main() {
  console.log(`E2E room lifecycle trên ${BASE}\n`)

  const a = await newPlayer()
  const b = await newPlayer()

  const created = await fetch(`${BASE}/api/rooms`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: a.cookie },
    body: JSON.stringify({ mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15 }),
  })
  const { code } = await created.json()
  check(created.status === 200 && Boolean(code), 'tạo phòng', `code=${code}`)
  if (!code) throw new Error('không có mã phòng')

  await fetch(`${BASE}/api/rooms/${code}/seat`, { method: 'POST', headers: { cookie: a.cookie } })
  const seatB = await fetch(`${BASE}/api/rooms/${code}/seat`, {
    method: 'POST', headers: { cookie: b.cookie },
  })
  check(seatB.status === 200, 'hai người nhận ghế')

  // Phòng đang chơi ⇒ KHÔNG được coi là hết hạn.
  //
  // Khớp ĐÚNG câu banner hết hạn, không khớp cụm "đã hết hạn" trần: từ
  // 2026-12-15 root `app/not-found.tsx` (copy có "Link có thể đã hết hạn") được
  // Next gửi kèm MỌI route dưới dạng payload RSC, nên cụm trần xuất hiện trong
  // HTML của cả trang đang chơi ⇒ ba assert đỏ oan.
  const EXPIRED_BANNER = /Phòng này đã hết hạn/
  const playingPage = await roomPage(code, a.cookie)
  check(!EXPIRED_BANNER.test(playingPage.html), 'phòng đang chơi không báo hết hạn')

  const sa = await openSocket(a)
  const sb = await openSocket(b)
  sa.ws.send(JSON.stringify({ type: 'join', code }))
  await sleep(400)
  sb.ws.send(JSON.stringify({ type: 'join', code }))
  await sleep(700)

  const snapshot = sa.messages.filter((m) => m.type === 'snapshot').at(-1)?.view
  check(snapshot?.kind === 'playing', 'snapshot playing', `kind=${snapshot?.kind}`)

  // Đen đi 5 quân liền hàng 7 (cột 3..7), Trắng xen kẽ hàng 0.
  const blackCells = [[3, 7], [4, 7], [5, 7], [6, 7], [7, 7]]
  const whiteCells = [[0, 0], [2, 0], [4, 0], [6, 0]]

  sa.ws.send(JSON.stringify({
    type: 'move', code, col: blackCells[0][0], row: blackCells[0][1], expectedMoveCount: 0,
  }))
  await sleep(600)
  const aIsBlack = sa.messages.some((m) => m.type === 'move' && m.moveNumber === 1)
  const blackSock = aIsBlack ? sa : sb
  const whiteSock = aIsBlack ? sb : sa
  if (!aIsBlack) {
    sb.ws.send(JSON.stringify({
      type: 'move', code, col: blackCells[0][0], row: blackCells[0][1], expectedMoveCount: 0,
    }))
    await sleep(600)
  }

  let expect = 1
  let over = null
  for (let i = 1; i < 9; i += 1) {
    const isBlack = i % 2 === 0
    const [col, row] = isBlack ? blackCells[Math.floor(i / 2)] : whiteCells[Math.floor(i / 2)]
    const sock = isBlack ? blackSock : whiteSock
    sock.ws.send(JSON.stringify({ type: 'move', code, col, row, expectedMoveCount: expect }))
    await sleep(400)
    expect += 1
    over = blackSock.messages.find((m) => m.type === 'game_over')
    if (over) break
  }
  check(over?.winner === 'black', 'Đen thắng — game_over broadcast', JSON.stringify(over))

  // Chờ fire-and-forget ghi sổ xong (applyGameFinished không await).
  await sleep(1200)

  // ── Bug #3: phòng phải ĐÓNG, và trang phải hiện kết quả (không phải "hết hạn")
  const endPage = await roomPage(code, a.cookie)
  check(/Bạn thắng|Đen thắng/.test(endPage.html), 'trang phòng hiện kết quả cho participant')
  check(/Bàn cuối phòng/.test(endPage.html), 'trang phòng render bàn cuối')
  check(
    !EXPIRED_BANNER.test(endPage.html),
    'phòng đã xong KHÔNG hiện banner "hết hạn" (F-18 AC1/AC2)',
  )
  check(/Đấu lại/.test(endPage.html), 'có nút "Đấu lại" cho participant')

  // ── Leaderboard + WCM (bug #1: thắng bằng 5 quân đã có, kiểm cho chắc)
  // Bảng xếp hạng là TRANG SSR (`/leaderboard`), không có endpoint JSON riêng.
  // Phải kiểm STATUS + nội dung, không chỉ `length > 0`: trang lỗi 500 cũng có
  // body nên `length > 0` là assert luôn đúng.
  const lbRes = await fetch(`${BASE}/leaderboard`)
  const lbPage = await lbRes.text().catch(() => '')
  check(
    lbRes.status === 200 && lbPage.includes('Xếp hạng tuần'),
    'trang leaderboard render đúng (200 + tiêu đề)',
    `HTTP ${lbRes.status}`,
  )

  // ── Mã phòng được tái sử dụng: xóa row không thể qua API, nên kiểm gián tiếp
  // bằng cách tạo nhiều phòng mới và xác nhận không gặp room_code_exhausted.
  let created2 = null
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const res = await fetch(`${BASE}/api/rooms`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: a.cookie },
      body: JSON.stringify({ mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15 }),
    })
    created2 = await res.json()
    if (res.status === 200) break
    await sleep(200)
  }
  check(Boolean(created2?.code), 'vẫn tạo được phòng mới sau khi phòng cũ đóng', `code=${created2?.code}`)

  /**
   * "Đấu lại" sau khi phòng đã `finished`.
   *
   * Đây là đường dễ vỡ nhất của việc đóng phòng: `createRematch` phải mở lại
   * phòng (`status='playing'`), nhưng nếu mã đã bị phòng khác chiếm thì UPDATE
   * sẽ đụng `idx_rooms_code_active` ⇒ 500. Unit test
   * `rematch-code-reuse.test.ts` phủ nhánh xấu; ở đây kiểm nhánh thường trên
   * stack thật.
   */
  const rematchRes = await fetch(`${BASE}/api/rooms/${code}/rematch`, {
    method: 'POST', headers: { cookie: a.cookie },
  })
  const rematchBody = await rematchRes.json().catch(() => ({}))
  check(rematchRes.status === 200 || rematchRes.status === 201, 'Đấu lại sau khi phòng đóng', `status=${rematchRes.status} body=${JSON.stringify(rematchBody)}`)

  // Phòng phải sống lại ⇒ trang không còn ở màn hình kết quả, và không báo hết hạn.
  const afterRematch = await roomPage(code, a.cookie)
  check(!EXPIRED_BANNER.test(afterRematch.html), 'phòng sau Đấu lại không báo hết hạn')

  sa.ws.close()
  sb.ws.close()

  console.log(`\n${pass} pass / ${fail} fail`)
  if (fail > 0) process.exitCode = 1
}

main().catch((err) => {
  console.error('LỖI:', err instanceof Error ? err.message : err)
  process.exitCode = 1
})
