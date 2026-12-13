#!/usr/bin/env node
/**
 * e2e-realtime.mjs — chơi thật một ván trong phòng RIÊNG chế độ "Đánh ngay"
 * (realtime) qua HTTP + WebSocket.
 *
 *   node scripts/e2e-realtime.mjs http://localhost:3000 ws://localhost:3001/ws
 *
 * ── Vì sao cần script này ──────────────────────────────────────────────────
 * Phòng realtime tạo bằng link KHÔNG CÓ code path nào tạo `games` (gateway
 * 4-1 D5 chỉ SELECT; matchmaking/AI tạo phòng riêng của chúng). 1154 unit +
 * integration test vẫn pass. Chỉ chơi thật mới lộ ra: người bạn mở link mãi
 * thấy "Đang chờ đối thủ…" — không bao giờ có ván.
 *
 * ── Cần gì ─────────────────────────────────────────────────────────────────
 * Stack đang chạy + gateway exposed tạm ở 3001 (xem override trong handoff).
 * Chỉ dùng `fetch` + `ws` có sẵn trong repo — không dependency mới.
 */

import WebSocket from 'ws'

const BASE = process.argv[2] ?? 'http://localhost:3000'
const WS = process.argv[3] ?? 'ws://localhost:3001/ws'

let pass = 0
let fail = 0
const assert = (c, n, d = '') => {
  c ? (pass++, console.log(`✓ ${n}${d ? ` — ${d}` : ''}`))
    : (fail++, console.log(`✗ ${n}${d ? ` — ${d}` : ''}`))
  return c
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function newPlayer() {
  const res = await fetch(`${BASE}/api/session`)
  const cookie = (res.headers.getSetCookie?.() ?? [])
    .map((r) => r.split(';')[0])
    .find((c) => c.startsWith('caroduo_pid='))
  const { playerId } = await res.json()
  return { cookie, id: playerId }
}

function openSocket(p) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(WS, { headers: { cookie: p.cookie } })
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

async function main() {
  console.log(`E2E realtime trên ${BASE}\n`)
  const a = await newPlayer()
  const b = await newPlayer()

  // 1. Tạo phòng REALTIME (mặc định "Đánh ngay")
  const created = await fetch(`${BASE}/api/rooms`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: a.cookie },
    body: JSON.stringify({ mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15 }),
  })
  const { code } = await created.json()
  assert(created.status === 200 && Boolean(code), 'tạo phòng realtime', `code=${code}`)
  if (!code) throw new Error('không có mã phòng')

  // 2. Creator mở link trước → tự nhận ghế
  const seatA = await fetch(`${BASE}/api/rooms/${code}/seat`, {
    method: 'POST', headers: { cookie: a.cookie },
  })
  const bodyA = await seatA.json()
  assert(seatA.status === 200 && bodyA.mode === 'realtime', 'creator nhận ghế realtime', JSON.stringify(bodyA))
  assert(bodyA.created === true, 'creator tạo ván (1 slot)')
  // Bất biến: `roomId` (UUID phòng) không được ra client; `gameId` thì được.
  assert(!Object.prototype.hasOwnProperty.call(bodyA, 'roomId'), 'POST /seat KHÔNG trả roomId', Object.keys(bodyA).join(','))

  const pageA = await (await fetch(`${BASE}/r/${code}`, { headers: { cookie: a.cookie } })).text()
  assert(/Bạn là (Đen|Trắng)/.test(pageA), 'creator thấy mình trong ván', pageA.match(/Bạn là (Đen|Trắng)/)?.[0])
  const pageB = await (await fetch(`${BASE}/r/${code}`, { headers: { cookie: b.cookie } })).text()
  assert(/Có một ghế trống/.test(pageB), 'bạn mở link thấy ghế trống', pageB.match(/Có một ghế trống/)?.[0])

  // 3. Người thứ 2 nhận ghế → lấp slot, cùng 1 ván
  const seatB = await fetch(`${BASE}/api/rooms/${code}/seat`, {
    method: 'POST', headers: { cookie: b.cookie },
  })
  const bodyB = await seatB.json()
  assert(seatB.status === 200, 'bạn nhận ghế (FK players tự tạo)', JSON.stringify(bodyB))
  assert(bodyB.gameId === bodyA.gameId, 'cùng 1 ván', `${bodyA.gameId} / ${bodyB.gameId}`)
  assert(bodyB.created === false, 'không tạo ván thứ 2')

  const seatB2 = await fetch(`${BASE}/api/rooms/${code}/seat`, {
    method: 'POST', headers: { cookie: b.cookie },
  })
  assert((await seatB2.json()).gameId === bodyB.gameId, 'refresh idempotent')

  // 4. WS snapshot playing cho cả 2
  const sa = await openSocket(a)
  sa.ws.send(JSON.stringify({ type: 'join', code }))
  await sleep(500)
  const sb = await openSocket(b)
  sb.ws.send(JSON.stringify({ type: 'join', code }))
  await sleep(800)

  const viewA = sa.messages.filter((m) => m.type === 'snapshot').at(-1)?.view
  const viewB = sb.messages.filter((m) => m.type === 'snapshot').at(-1)?.view
  assert(viewA?.kind === 'playing', 'A snapshot playing', `kind=${viewA?.kind}`)
  assert(viewB?.kind === 'playing', 'B snapshot playing', `kind=${viewB?.kind}`)

  /**
   * Hồi quy 2026-12-04: payload `snapshot` từng gửi NGUYÊN `RoomView` nội bộ,
   * kèm `view.room.id` = UUID phòng. Đo bằng `probe-snapshot-uuid.mjs`: mọi
   * khung snapshot đều chứa `"room":{"id":"b79ec750-…"}`. Bất biến dự án là
   * `roomId` KHÔNG BAO GIỜ ra client; `gameId` thì được phép.
   *
   * Test này đọc BYTE THẬT của khung WS để chắc lớp lọc nằm trên đường gửi đi.
   */
  const uuidRe = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
  const rawSnap = JSON.stringify(sa.messages.filter((m) => m.type === 'snapshot').at(-1) ?? {})
  assert(viewA?.room?.id === undefined, 'snapshot KHÔNG có view.room.id', Object.keys(viewA?.room ?? {}).join(','))
  assert(!uuidRe.test(rawSnap), 'snapshot không chứa chuỗi UUID nào', rawSnap.slice(0, 160))
  assert(viewA?.state?.boardSize === 15, 'snapshot vẫn đủ state để vẽ bàn', `boardSize=${viewA?.state?.boardSize}`)

  // 5. Chơi 9 nước, Đen thắng
  const blackCells = [[3, 7], [4, 7], [5, 7], [6, 7], [7, 7]]
  const whiteCells = [[0, 0], [2, 0], [4, 0], [6, 0]]

  sa.ws.send(JSON.stringify({ type: 'move', code, col: blackCells[0][0], row: blackCells[0][1], expectedMoveCount: 0 }))
  await sleep(600)
  const aMoved = sa.messages.some((m) => m.type === 'move' && m.moveNumber === 1)
  const blackSock = aMoved ? sa : sb
  const whiteSock = aMoved ? sb : sa
  assert(true, `Đen là ${aMoved ? 'A' : 'B'}`)
  if (!aMoved) {
    sb.ws.send(JSON.stringify({ type: 'move', code, col: blackCells[0][0], row: blackCells[0][1], expectedMoveCount: 0 }))
    await sleep(600)
    assert(sb.messages.some((m) => m.type === 'move' && m.moveNumber === 1), 'Đen (B) đi nước đầu')
  }

  let expect = 1
  let over = null
  for (let i = 1; i < 9; i += 1) {
    const isBlack = i % 2 === 0
    const [col, row] = isBlack ? blackCells[Math.floor(i / 2)] : whiteCells[Math.floor(i / 2)]
    const sock = isBlack ? blackSock : whiteSock
    sock.ws.send(JSON.stringify({ type: 'move', code, col, row, expectedMoveCount: expect }))
    await sleep(350)
    const mv = blackSock.messages.filter((m) => m.type === 'move').at(-1)
    assert(mv?.moveNumber === expect + 1, `nước ${expect + 1} broadcast`, mv ? `moveNumber=${mv.moveNumber}` : 'không có')
    expect += 1
    over = blackSock.messages.find((m) => m.type === 'game_over')
    if (over) break
  }
  assert(over?.winner === 'black', 'Đen thắng — ván kết thúc', JSON.stringify(over))

  // 6. Sau ván: SSR hiện kết quả + bàn cuối
  //    Người xem là participant (Đen) ⇒ trang nói theo góc nhìn: "Bạn thắng".
  const endPage = await (await fetch(`${BASE}/r/${code}`, { headers: { cookie: a.cookie } })).text()
  assert(/Bạn thắng|Đen thắng/.test(endPage), 'trang phòng hiện kết quả')
  assert(/Bàn cuối phòng/.test(endPage), 'trang phòng render bàn cuối')

  sa.ws.close()
  sb.ws.close()
  console.log(`\n${pass} pass / ${fail} fail`)
  console.log(`Mã phòng: ${code}`)
  if (fail > 0) process.exit(1)
}

main().catch((e) => {
  console.error('\nE2E CRASH:', e.message)
  process.exit(1)
})
