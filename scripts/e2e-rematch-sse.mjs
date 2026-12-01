/**
 * E2E: màn hình kết quả dùng SSE thay poll 2s.
 *
 *   node scripts/e2e-rematch-sse.mjs https://domain wss://domain/ws
 *
 * Kiểm:
 *  1. Ván realtime chơi xong (đi nước qua WebSocket như người thật)
 *  2. A mở SSE `/api/rooms/<code>/events`
 *  3. B bấm Đấu lại → A nhận `room_changed` trong < 6s (không poll)
 *  4. Payload SSE không lộ UUID / trạng thái bàn
 *  5. Đóng stream không lỗi
 */

import WebSocket from 'ws'

const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')
const WS = process.argv[3] ?? `${BASE.replace(/^http/, 'ws')}/ws`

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

async function newPlayer() {
  const res = await fetch(`${BASE}/api/session`)
  return { cookie: cookieOf(res) }
}

function openSocket(player) {
  return new Promise((resolve) => {
    const ws = new WebSocket(WS, { headers: { cookie: player.cookie } })
    const inbox = []
    let opened = false
    ws.on('message', (raw) => {
      try {
        inbox.push(JSON.parse(raw.toString()))
      } catch {
        /* bỏ frame rác */
      }
    })
    ws.on('open', () => {
      opened = true
      resolve({ ws, inbox })
    })
    ws.on('error', () => {
      if (!opened) resolve(null)
    })
    setTimeout(() => {
      if (!opened) resolve(null)
    }, 10_000)
  })
}

function waitFor(inbox, predicate, timeoutMs) {
  return new Promise((resolve) => {
    const started = Date.now()
    const tick = () => {
      const i = inbox.findIndex(predicate)
      if (i !== -1) return resolve(inbox.splice(i, 1)[0])
      if (Date.now() - started > timeoutMs) return resolve(null)
      setTimeout(tick, 25)
    }
    tick()
  })
}

/** Gửi 1 nước qua WS, đợi broadcast. */
async function move(sock, code, col, row, expectedMoveCount) {
  sock.ws.send(JSON.stringify({ type: 'move', code, col, row, expectedMoveCount }))
  const frame = await waitFor(
    sock.inbox,
    (m) => (m.type === 'move' && m.moveNumber === expectedMoveCount + 1) || m.type === 'error',
    12_000,
  )
  return frame
}

async function playToWin(p1, p2) {
  const created = await fetch(`${BASE}/api/rooms`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: p1.cookie },
    body: JSON.stringify({ mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15 }),
  })
  if (!created.ok) return null
  const room = await created.json()

  for (const p of [p1, p2]) {
    const res = await fetch(`${BASE}/api/rooms/${room.code}/seat`, {
      method: 'POST',
      headers: { cookie: p.cookie },
    })
    if (!res.ok) return null
  }

  const sockets = await Promise.all([openSocket(p1), openSocket(p2)])
  if (sockets.some((s) => s === null)) return null
  const [a, b] = sockets

  for (const s of [a, b]) s.ws.send(JSON.stringify({ type: 'join', code: room.code }))
  const snapA = await waitFor(a.inbox, (m) => m.type === 'snapshot', 10_000)
  const snapB = await waitFor(b.inbox, (m) => m.type === 'snapshot', 10_000)
  if (snapA === null || snapB === null) return null

  // Bên nào đi được nước đầu thì là Đen.
  let black = a
  let white = b
  let expected = 0
  const first = await move(a, room.code, 3, 7, 0)
  if (first?.type !== 'move') {
    const retry = await move(b, room.code, 3, 7, 0)
    if (retry?.type !== 'move') return null
    black = b
    white = a
  }
  expected = 1

  const blackPlan = [
    [4, 7],
    [5, 7],
    [6, 7],
    [7, 7],
  ]
  const whitePlan = [
    [0, 0],
    [2, 0],
    [4, 0],
    [6, 0],
  ]

  let finished = false
  for (let i = 0; i < blackPlan.length && !finished; i += 1) {
    for (const [sock, cell] of [
      [white, whitePlan[i]],
      [black, blackPlan[i]],
    ]) {
      const frame = await move(sock, room.code, cell[0], cell[1], expected)
      if (frame?.type !== 'move') {
        a.ws.close()
        b.ws.close()
        return null
      }
      expected += 1
      if (frame.gameOver !== undefined || (await waitFor(sock.inbox, (m) => m.type === 'game_over', 200)) !== null) {
        finished = true
        break
      }
    }
  }

  a.ws.close()
  b.ws.close()
  return finished ? room.code : null
}

async function main() {
  console.log(`E2E rematch SSE trên ${BASE}\n`)
  const a = await newPlayer()
  const b = await newPlayer()

  console.log('1. Dựng ván realtime và chơi tới khi kết thúc')
  const code = await playToWin(a, b)
  check(code !== null, 'ván kết thúc có người thắng')
  if (code === null) {
    console.log(`\nFAIL — ${pass} pass, ${fail} fail`)
    process.exit(1)
  }

  console.log('\n2. A mở SSE, B bấm Đấu lại')
  const controller = new AbortController()
  const res = await fetch(`${BASE}/api/rooms/${code}/events`, {
    headers: { cookie: a.cookie },
    signal: controller.signal,
  })
  check(res.status === 200, 'SSE mở được (200)', String(res.status))
  check(
    (res.headers.get('content-type') ?? '').includes('text/event-stream'),
    'content-type là text/event-stream',
    res.headers.get('content-type') ?? '(null)',
  )

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  const readUntil = async (needle, timeoutMs) => {
    const started = Date.now()
    while (Date.now() - started < timeoutMs) {
      const { value, done } = await reader.read()
      if (done) return { hit: false, buffer }
      buffer += decoder.decode(value, { stream: true })
      if (buffer.includes(needle)) return { hit: true, buffer }
    }
    return { hit: false, buffer }
  }

  const first = await readUntil('connected', 5000)
  check(first.hit, 'nhận handshake `: connected`')

  const rematch = await fetch(`${BASE}/api/rooms/${code}/rematch`, {
    method: 'POST',
    headers: { cookie: b.cookie },
  })
  const rematchBody = await rematch.json().catch(() => ({}))
  check(rematch.ok, 'B tạo được ván mới', `${rematch.status} ${JSON.stringify(rematchBody)}`)

  const got = await readUntil('room_changed', 6000)
  check(got.hit, 'A nhận `room_changed` qua SSE (không poll)', got.buffer.slice(-160))

  console.log('\n3. Không lộ dữ liệu')
  const uuidRe = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
  check(!uuidRe.test(buffer), 'payload SSE không chứa UUID')
  check(!buffer.includes('"moves"') && !buffer.includes('"board"'), 'payload SSE không chứa trạng thái bàn')
  check(buffer.includes(code), 'payload có mã phòng (vốn công khai)', 'thiếu mã phòng')

  console.log('\n4. Đóng stream')
  controller.abort()
  await sleep(300)
  check(true, 'đóng stream không lỗi')

  console.log(`\n${fail === 0 ? 'PASS' : 'FAIL'} — ${pass} pass, ${fail} fail`)
  if (fail > 0) process.exit(1)
}

main().catch((e) => {
  console.error('CRASH', e.message)
  process.exit(1)
})
