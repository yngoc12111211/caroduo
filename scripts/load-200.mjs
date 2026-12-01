#!/usr/bin/env node
/**
 * load-200.mjs — 200 NGƯỜI CHƠI THẬT (100 ván song song) qua HTTP + WebSocket.
 *
 *   node scripts/load-200.mjs https://caroduo.com wss://caroduo.com/ws 200
 *
 * ── Khác gì capacity-probe ────────────────────────────────────────────────
 * `capacity-probe` chỉ mở socket rồi ping — không chạm DB, không tạo ván. Nó
 * chứng minh "giữ được 200 kết nối", KHÔNG chứng minh "200 người chơi được".
 *
 * Script này làm đúng việc người thật làm:
 *   1. Mỗi người tạo session → tạo/nhận phòng → mở WS → join
 *   2. Đi nước THẬT xen kẽ, đợi broadcast, tới khi có người thắng
 *
 * ── Vì sao đây là phép thử đúng ───────────────────────────────────────────
 * Mỗi nước đi = 1 transaction ghi `games` + `move_log` + `buildRoomView` (replay
 * toàn bộ) + broadcast. 200 người đi cùng lúc là 200 transaction đồng thời trên
 * connection pool có `max: 10`. Nếu pool cạn, request xếp hàng và p95 nổ.
 *
 * Đo: tỉ lệ tạo phòng thành công, tỉ lệ nước đi được chấp nhận, p50/p95/p99
 * latency 1 nước (gửi → nhận broadcast), số ván hoàn tất, lỗi theo loại.
 */

import WebSocket from 'ws'

const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')
const WS = process.argv[3] ?? 'ws://localhost:3001/ws'
const PLAYERS = Number(process.argv[4] ?? 200)
const MOVES_PER_GAME = 9

if (!Number.isInteger(PLAYERS) || PLAYERS < 2 || PLAYERS % 2 !== 0) {
  throw new Error('Số người chơi phải là số chẵn ≥ 2 (mỗi ván 2 người)')
}

const GAMES = PLAYERS / 2
const TLS_OPTS = process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0'
  ? { rejectUnauthorized: false }
  : {}

const errors = new Map()
const noteError = (kind) => errors.set(kind, (errors.get(kind) ?? 0) + 1)

const cookieOf = (res) =>
  (res.headers.getSetCookie?.() ?? []).map((r) => r.split(';')[0]).join('; ')

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function percentile(values, p) {
  if (values.length === 0) return NaN
  const s = [...values].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]
}

async function newPlayer() {
  const res = await fetch(`${BASE}/api/session`)
  if (!res.ok) throw new Error(`session HTTP ${res.status}`)
  return { cookie: cookieOf(res) }
}

function openSocket(player) {
  return new Promise((resolve) => {
    const ws = new WebSocket(WS, {
      headers: { cookie: player.cookie },
      ...TLS_OPTS,
    })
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
      else noteError('ws.error')
    })
    setTimeout(() => {
      if (!opened) resolve(null)
    }, 15_000)
  })
}

/** Đợi 1 message thoả điều kiện, hoặc null khi hết giờ. */
function waitFor(inbox, predicate, timeoutMs) {
  return new Promise((resolve) => {
    const started = Date.now()
    const tick = () => {
      const hit = inbox.find(predicate)
      if (hit !== undefined) return resolve(hit)
      // Đã dùng thì xoá để lần sau không khớp lại frame cũ.
      if (inbox.length > 200) inbox.splice(0, inbox.length - 200)
      if (Date.now() - started > timeoutMs) return resolve(null)
      setTimeout(tick, 25)
    }
    tick()
  })
}

function consume(inbox, predicate) {
  const i = inbox.findIndex(predicate)
  if (i === -1) return null
  return inbox.splice(i, 1)[0]
}

/** 1 ván: 2 người, đi xen kẽ tới khi Đen thắng bằng 5 quân hàng ngang. */
async function runGame(gameIndex, players) {
  const [p1, p2] = players
  const result = { seated: false, moves: 0, latencies: [], finished: false }

  const created = await fetch(`${BASE}/api/rooms`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: p1.cookie },
    body: JSON.stringify({ mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15 }),
  })
  if (!created.ok) {
    noteError(`room.create.${created.status}`)
    return result
  }
  const room = await created.json()

  const s1 = await fetch(`${BASE}/api/rooms/${room.code}/seat`, {
    method: 'POST',
    headers: { cookie: p1.cookie },
  })
  if (!s1.ok) {
    noteError(`seat.a.${s1.status}`)
    return result
  }
  const s2 = await fetch(`${BASE}/api/rooms/${room.code}/seat`, {
    method: 'POST',
    headers: { cookie: p2.cookie },
  })
  if (!s2.ok) {
    noteError(`seat.b.${s2.status}`)
    return result
  }
  result.seated = true

  const sockets = await Promise.all([openSocket(p1), openSocket(p2)])
  if (sockets[0] === null || sockets[1] === null) {
    noteError('ws.open.failed')
    for (const s of sockets) s?.ws.close()
    return result
  }
  const [a, b] = sockets
  a.ws.send(JSON.stringify({ type: 'join', code: room.code }))
  b.ws.send(JSON.stringify({ type: 'join', code: room.code }))

  const snapA = await waitFor(a.inbox, (m) => m.type === 'snapshot', 10_000)
  const snapB = await waitFor(b.inbox, (m) => m.type === 'snapshot', 10_000)
  if (snapA === null || snapB === null) {
    noteError('ws.snapshot.timeout')
    a.ws.close()
    b.ws.close()
    return result
  }

  // Ai là Đen? p1 hoặc p2 — xác định bằng màu trong snapshot (không lộ UUID).
  const sideOf = (snap) =>
    snap?.view?.players?.black !== undefined && snap?.view?.you === 'black' ? 'black' : null
  // Fallback: thử nước đầu, bên nào được chấp nhận thì là Đen.
  let black = a
  let white = b
  let tryMove = await attemptMove(a, room.code, 3, 7, 0)
  if (!tryMove.ok) {
    const retry = await attemptMove(b, room.code, 3, 7, 0)
    if (!retry.ok) {
      noteError('move.first.rejected')
      a.ws.close()
      b.ws.close()
      return result
    }
    black = b
    white = a
    result.moves = 1
    result.latencies.push(retry.latencyMs)
  } else {
    result.moves = 1
    result.latencies.push(tryMove.latencyMs)
  }

  // Còn lại: Đen đi (4,7)(5,7)(6,7)(7,7) để thắng; Trắng đi hàng 0.
  const blackPlan = [[4, 7], [5, 7], [6, 7], [7, 7]]
  const whitePlan = [[0, 0], [2, 0], [4, 0], [6, 0]]
  let expected = 1

  for (let i = 0; i < blackPlan.length; i += 1) {
    const w = await attemptMove(white, room.code, whitePlan[i][0], whitePlan[i][1], expected)
    if (!w.ok) {
      noteError(`move.white.${w.reason ?? 'unknown'}`)
      break
    }
    expected += 1
    result.moves += 1
    result.latencies.push(w.latencyMs)

    const bl = await attemptMove(black, room.code, blackPlan[i][0], blackPlan[i][1], expected)
    if (!bl.ok) {
      noteError(`move.black.${bl.reason ?? 'unknown'}`)
      break
    }
    expected += 1
    result.moves += 1
    result.latencies.push(bl.latencyMs)

    if (bl.gameOver !== null) {
      result.finished = bl.gameOver.winner === 'black'
      break
    }
  }

  a.ws.close()
  b.ws.close()
  return result
}

/** Gửi 1 nước, đợi broadcast `move` với moveNumber tương ứng. */
async function attemptMove(sock, code, col, row, expectedMoveCount) {
  const started = Date.now()
  sock.ws.send(
    JSON.stringify({ type: 'move', code, col, row, expectedMoveCount }),
  )

  const outcome = await waitFor(
    sock.inbox,
    (m) => m.type === 'move' && m.moveNumber === expectedMoveCount + 1,
    15_000,
  )
  if (outcome !== null) {
    // Chốt latency NGAY khi thấy broadcast — không tính thời gian đợi frame kế.
    const latencyMs = Date.now() - started
    consume(sock.inbox, (m) => m === outcome)
    // `game_over` là frame RIÊNG, có thể tới sau `move` vài ms. Đợi ngắn thay
    // vì consume ngay ⇒ harness báo "ván chưa xong" dù server đã kết thúc.
    const over =
      consume(sock.inbox, (m) => m.type === 'game_over') ??
      (await waitFor(sock.inbox, (m) => m.type === 'game_over', 2_000))
    if (over !== null) consume(sock.inbox, (m) => m === over)
    return { ok: true, latencyMs, gameOver: over ?? null }
  }

  const err = consume(sock.inbox, (m) => m.type === 'error')
  if (err !== null) {
    return { ok: false, reason: err.code, latencyMs: Date.now() - started, gameOver: null }
  }
  return { ok: false, reason: 'timeout', latencyMs: Date.now() - started, gameOver: null }
}

async function main() {
  console.log(`Load test ${PLAYERS} người / ${GAMES} ván song song`)
  console.log(`  HTTP: ${BASE}`)
  console.log(`  WS  : ${WS}\n`)

  const startedAll = Date.now()

  // Tạo 200 session TRƯỚC, có kiểm soát (tránh 200 request cùng lúc làm sai số).
  const players = []
  for (let i = 0; i < PLAYERS; i += 1) {
    players.push(await newPlayer())
  }
  const sessionMs = Date.now() - startedAll
  console.log(`Đã tạo ${players.length} session trong ${sessionMs}ms\n`)

  const startedGames = Date.now()
  const tasks = []
  for (let g = 0; g < GAMES; g += 1) {
    tasks.push(runGame(g, [players[g * 2], players[g * 2 + 1]]))
  }
  const results = await Promise.all(tasks)
  const totalMs = Date.now() - startedGames

  const latencies = results.flatMap((r) => r.latencies)
  const seated = results.filter((r) => r.seated).length
  const finished = results.filter((r) => r.finished).length
  const totalMoves = results.reduce((sum, r) => sum + r.moves, 0)

  console.log('=== KẾT QUẢ ===')
  console.log(`Ván dựng được      : ${seated}/${GAMES}`)
  console.log(`Ván chơi xong      : ${finished}/${GAMES}`)
  console.log(`Tổng nước đi       : ${totalMoves}`)
  console.log(`Thời gian          : ${(totalMs / 1000).toFixed(1)}s`)
  console.log(
    `Nước/phút          : ${totalMoves === 0 ? 0 : Math.round((totalMoves / totalMs) * 60_000)}`,
  )
  console.log(
    `Latency 1 nước     : p50=${percentile(latencies, 50)}ms p95=${percentile(latencies, 95)}ms p99=${percentile(latencies, 99)}ms`,
  )

  if (errors.size > 0) {
    console.log('\nLỗi theo loại:')
    for (const [kind, count] of [...errors.entries()].sort((a, b) => b[1] - a[1])) {
      console.log(`  ${kind}: ${count}`)
    }
  } else {
    console.log('\nKhông có lỗi.')
  }

  const ok = seated === GAMES && finished === GAMES && errors.size === 0
  console.log(ok ? '\nPASS — 200 người chơi được' : '\nFAIL — xem lỗi ở trên')
  if (!ok) process.exit(1)
}

main().catch((e) => {
  console.error('LOAD TEST CRASH:', e.message)
  process.exit(1)
})
