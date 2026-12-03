#!/usr/bin/env node
/**
 * e2e-rematch.mjs — F-18 AC2 thật qua HTTP + WS.
 *
 *   node scripts/e2e-rematch.mjs https://localhost wss://localhost/ws
 *
 * Chơi 1 ván PvP đến thắng, kiểm SSR màn hình kết quả có nút "Đấu lại",
 * bấm ⇒ tạo ván MỚI CÙNG PHÒNG, đổi bên; bấm lần 2 idempotent; GET status
 * báo ván mới cho người kia; spectator bị từ chối.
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
      try { messages.push(JSON.parse(raw.toString())) } catch { messages.push({ raw: raw.toString() }) }
    })
    ws.on('open', () => resolve({ ws, messages }))
    ws.on('error', reject)
    setTimeout(() => reject(new Error('ws timeout')), 8000)
  })
}

async function main() {
  console.log(`E2E đấu lại trên ${BASE}\n`)
  const a = await newPlayer()
  const b = await newPlayer()
  const spectator = await newPlayer()

  const created = await fetch(`${BASE}/api/rooms`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: a.cookie },
    body: JSON.stringify({ mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15 }),
  })
  const { code } = await created.json()
  if (!assert(Boolean(code), 'tạo phòng PvP', `code=${code}`)) throw new Error('no code')

  await fetch(`${BASE}/api/rooms/${code}/seat`, { method: 'POST', headers: { cookie: a.cookie } })
  const seatB = await (await fetch(`${BASE}/api/rooms/${code}/seat`, {
    method: 'POST', headers: { cookie: b.cookie },
  })).json()

  const sa = await openSocket(a)
  sa.ws.send(JSON.stringify({ type: 'join', code }))
  await sleep(500)
  const sb = await openSocket(b)
  sb.ws.send(JSON.stringify({ type: 'join', code }))
  await sleep(800)
  // Xác định Đen bằng cách thử nước đầu trên A; nếu bị từ chối thì Đen là B.
  // (seed socket join có thể nhận peer_joined trước snapshot ⇒ script cũ nhầm.)
  const blackCells = [[3, 7], [4, 7], [5, 7], [6, 7], [7, 7]]
  const whiteCells = [[0, 0], [2, 0], [4, 0], [6, 0]]
  sa.ws.send(JSON.stringify({ type: 'move', code, col: blackCells[0][0], row: blackCells[0][1], expectedMoveCount: 0 }))
  await sleep(600)
  const aMoved = sa.messages.some((m) => m.type === 'move' && m.moveNumber === 1)
  const black = aMoved ? sa : sb
  const white = aMoved ? sb : sa
  if (!aMoved) {
    sb.ws.send(JSON.stringify({ type: 'move', code, col: blackCells[0][0], row: blackCells[0][1], expectedMoveCount: 0 }))
    await sleep(600)
  }
  assert(black.messages.some((m) => m.type === 'move' && m.moveNumber === 1),
    'Đen đi nước đầu', `Đen là ${aMoved ? 'A' : 'B'}`)
  const colorOf = (text) => text.includes('Bạn là Đen') ? 'black'
    : text.includes('Bạn là Trắng') ? 'white' : null
  const firstColor = colorOf(await (await fetch(`${BASE}/r/${code}`, {
    headers: { cookie: a.cookie },
  })).text())
  let expect = 1
  let over = null
  for (let i = 1; i < 9; i += 1) {
    const isBlack = i % 2 === 0
    const [col, row] = isBlack ? blackCells[Math.floor(i / 2)] : whiteCells[Math.floor(i / 2)]
    ;(isBlack ? black : white).ws.send(JSON.stringify({
      type: 'move', code, col, row, expectedMoveCount: expect,
    }))
    await sleep(350)
    expect += 1
    over = black.messages.find((m) => m.type === 'game_over')
    if (over) break
  }
  assert(over?.winner === 'black', 'Đen thắng — ván xong', JSON.stringify(over))

  // Màn hình kết quả: nút chỉ hiện cho participant, không cho spectator.
  const endA = await (await fetch(`${BASE}/r/${code}`, { headers: { cookie: a.cookie } })).text()
  const endS = await (await fetch(`${BASE}/r/${code}`, { headers: { cookie: spectator.cookie } })).text()
  assert(endA.includes('Đấu lại (đổi bên)'), 'participant thấy nút Đấu lại')
  assert(!endS.includes('Đấu lại (đổi bên)'), 'spectator KHÔNG thấy nút Đấu lại')
  assert(!endA.includes(a.id) && !endA.includes(b.id), 'màn hình kết quả KHÔNG lộ UUID')


  const statusBefore = await (await fetch(`${BASE}/api/rooms/${code}/rematch`, {
    headers: { cookie: a.cookie },
  })).json()
  assert(statusBefore.status === 'finished', 'GET rematch báo finished', JSON.stringify(statusBefore))

  const reA = await fetch(`${BASE}/api/rooms/${code}/rematch`, { method: 'POST', headers: { cookie: a.cookie } })
  const bodyA = await reA.json()
  assert(reA.status === 201 && bodyA.created === true, 'A bấm Đấu lại ⇒ 201 created', JSON.stringify(bodyA))
  /**
   * Response KHÔNG được chứa UUID NGƯỜI CHƠI và không được lộ `roomId` nội bộ.
   * Repo cần `roomId` để báo SSE đúng phòng, nhưng route phải lọc bỏ trước khi
   * trả — bất biến NFR-S2 là không đưa UUID người chơi ra ngoài. Bản sửa
   * 2026-12-03 từng làm rò đúng chỗ này.
   *
   * `gameId` là UUID của VÁN, đã nằm trong hợp đồng từ trước (GET rematch cũng
   * trả), client cần nó để biết ván mới ⇒ không tính là rò.
   */
  const uuidFields = ['roomId', 'blackPlayer', 'whitePlayer', 'playerId']
    .filter((key) => Object.prototype.hasOwnProperty.call(bodyA, key))
  const leaksPlayer = JSON.stringify(bodyA).includes(a.id) || JSON.stringify(bodyA).includes(b.id)
  assert(!leaksPlayer && uuidFields.length === 0,
    'response Đấu lại KHÔNG lộ UUID người chơi / roomId',
    `${JSON.stringify(bodyA)} · field lạ: ${uuidFields.join(',')}`)

  const reB = await fetch(`${BASE}/api/rooms/${code}/rematch`, { method: 'POST', headers: { cookie: b.cookie } })
  const bodyB = await reB.json()
  assert(reB.status === 200 && bodyB.created === false && bodyB.gameId === bodyA.gameId,
    'B bấm lại ⇒ trả CÙNG ván (idempotent)', JSON.stringify(bodyB))

  const reS = await fetch(`${BASE}/api/rooms/${code}/rematch`, { method: 'POST', headers: { cookie: spectator.cookie } })
  assert(reS.status === 403, 'spectator POST ⇒ 403', `status=${reS.status}`)

  const statusAfter = await (await fetch(`${BASE}/api/rooms/${code}/rematch`, {
    headers: { cookie: a.cookie },
  })).json()
  assert(statusAfter.status === 'playing' && statusAfter.gameId === bodyA.gameId,
    'GET rematch báo ván mới (participant)', JSON.stringify(statusAfter))

  /**
   * Người LẠ không được báo `playing`.
   *
   * Mã phòng được nhả khi phòng `finished` (partial UNIQUE), nên một phòng KHÁC
   * có thể nhận lại đúng mã này và đang chơi. Tab còn mở ở màn hình kết quả của
   * phòng CŨ mà thấy `playing` sẽ `location.reload()` và rơi vào ván của người
   * lạ. Vì vậy endpoint phải trả lời theo NGƯỜI HỎI, không theo mã phòng.
   */
  const statusStranger = await (await fetch(`${BASE}/api/rooms/${code}/rematch`, {
    headers: { cookie: spectator.cookie },
  })).json()
  assert(statusStranger.status !== 'playing',
    'GET rematch KHÔNG báo playing cho người lạ', JSON.stringify(statusStranger))

  // SSR ván mới: đổi bên — A đổi màu so với ván đầu.
  const fresh = await (await fetch(`${BASE}/r/${code}`, { headers: { cookie: a.cookie } })).text()
  const newColor = colorOf(fresh)
  assert(firstColor !== null && newColor !== null && newColor !== firstColor,
    'SSR ván mới đổi bên', `${firstColor} → ${newColor}`)
  assert(!fresh.includes(a.id) && !fresh.includes(b.id), 'SSR ván mới KHÔNG lộ UUID')

  sa.ws.close()
  sb.ws.close()
  console.log(`\n${pass} pass / ${fail} fail`)
  console.log(`Mã phòng: ${code} · game đầu: ${seatB.gameId} · game mới: ${bodyA.gameId}`)
  if (fail > 0) process.exit(1)
}

main().catch((e) => {
  console.error('\nE2E CRASH:', e.message)
  process.exit(1)
})
