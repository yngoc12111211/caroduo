#!/usr/bin/env node
/**
 * e2e-ai-match.mjs — chơi thật 2 journey còn lại qua WS:
 *   J1 AI fallback (play_ai) + ghép trận lạ (match).
 *
 *   node scripts/e2e-ai-match.mjs http://localhost:3000 ws://localhost:3001/ws
 *
 * ── Vì sao cần script này ──────────────────────────────────────────────────
 * `createAiGame` / `createMatchRoom` gọi `createRoom(creatorId=...)` nhưng quên
 * `ensurePlayer`, trong khi middleware chỉ sinh UUID + cookie (lazy create).
 * Người chơi MỚI bấm "Chơi với AI" ⇒ FK `rooms_created_by_fkey` ⇒ 500.
 * Mọi integration test đều `ensurePlayer` trong setup nên không bao giờ thấy.
 */

import WebSocket from 'ws'

const BASE = process.argv[2] ?? 'http://localhost:3000'
const WS = process.argv[3] ?? 'ws://localhost:3001/ws'

let pass = 0
let fail = 0
const assert = (c, n, d = '') => {
  c ? (pass++, console.log(`✓ ${n}${d ? ` — ${d}` : ''}`))
    : (fail++, console.log(`✗ ${n}${d ? ` — ${d}` : ''}`))
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function newPlayer() {
  const res = await fetch(`${BASE}/api/session`)
  const cookie = (res.headers.getSetCookie?.() ?? [])
    .map((r) => r.split(';')[0])
    .find((c) => c.startsWith('caroduo_pid='))
  return { cookie, id: (await res.json()).playerId }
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

async function checkAi() {
  console.log('— AI (J1) —')
  const p = await newPlayer()
  const s = await openSocket(p)

  s.ws.send(JSON.stringify({ type: 'play_ai', ruleSet: 'vn', boardSize: 15 }))
  await sleep(900)
  const matched = s.messages.find((m) => m.type === 'matched')
  const snap = s.messages.filter((m) => m.type === 'snapshot').at(-1)?.view
  assert(matched?.color === 'black', 'AI: human là Đen', JSON.stringify(matched))
  assert(snap?.kind === 'playing', 'snapshot playing', `kind=${snap?.kind}`)
  const code = matched?.code

  s.ws.send(JSON.stringify({ type: 'move', code, col: 7, row: 7, expectedMoveCount: 0 }))
  await sleep(1500)
  const moves = s.messages.filter((m) => m.type === 'move')
  assert(moves.length >= 2, 'AI trả lời (≥2 nước)', `moves=${moves.length}`)
  assert(moves[0]?.player === 'black' && moves[1]?.player === 'white', 'Đen rồi Trắng')

  // Đi tiếp — chọn ô trống từ snapshot server, không đoán ô AI đã chiếm
  for (let turn = 2; turn < 6; turn += 1) {
    s.ws.send(JSON.stringify({ type: 'join', code }))
    await sleep(400)
    const state = s.messages.filter((m) => m.type === 'snapshot').at(-1)?.view?.state
    if (state === undefined) {
      assert(false, `snapshot nước ${turn}`, 'không có state')
      break
    }
    const expected = state.moves.length
    let target = null
    for (let row = 0; row < state.boardSize && target === null; row += 1) {
      for (let col = 0; col < state.boardSize; col += 1) {
        if (state.board[row]?.[col] === null) {
          target = { col, row }
          break
        }
      }
    }
    const before = s.messages.filter((m) => m.type === 'move').length
    s.ws.send(JSON.stringify({ type: 'move', code, col: target.col, row: target.row, expectedMoveCount: expected }))
    await sleep(900)
    const after = s.messages.filter((m) => m.type === 'move').length
    assert(after >= before + 2, `nước ${turn + 1} + AI reply`, `move msgs ${before}→${after}`)
  }

  const hardErrors = s.messages.filter((m) => m.type === 'error' &&
    !['MOVE_CONFLICT', 'MOVE_REJECTED'].includes(m.code))
  assert(hardErrors.length === 0, 'không có error cứng', JSON.stringify(hardErrors).slice(0, 200))

  const page = await (await fetch(`${BASE}/r/${code}`, { headers: { cookie: p.cookie } })).text()
  assert(/Bạn là Đen/.test(page), 'SSR hiện "Bạn là Đen"')
  s.ws.close()
}

async function checkMatch() {
  console.log('\n— Matchmaking (J1 public) —')
  const a = await newPlayer()
  const b = await newPlayer()
  const sa = await openSocket(a)
  const sb = await openSocket(b)

  sa.ws.send(JSON.stringify({ type: 'match', ruleSet: 'vn', boardSize: 15 }))
  await sleep(500)
  assert(sa.messages.some((m) => m.type === 'match_queued'), 'A vào hàng đợi')

  sb.ws.send(JSON.stringify({ type: 'match', ruleSet: 'vn', boardSize: 15 }))
  await sleep(1000)
  const mA = sa.messages.find((m) => m.type === 'matched')
  const mB = sb.messages.find((m) => m.type === 'matched')
  assert(mA !== undefined && mB !== undefined, 'cả 2 nhận matched')
  assert(mA?.code === mB?.code, 'cùng 1 mã phòng', `${mA?.code}`)
  assert(mA?.color !== mB?.color, '2 màu khác nhau', `${mA?.color} / ${mB?.color}`)
  assert(sa.messages.filter((m) => m.type === 'snapshot').at(-1)?.view?.kind === 'playing', 'snapshot playing')

  const code = mA.code
  const blackSock = mA.color === 'black' ? sa : sb
  blackSock.ws.send(JSON.stringify({ type: 'move', code, col: 7, row: 7, expectedMoveCount: 0 }))
  await sleep(700)
  assert(sa.messages.some((m) => m.type === 'move' && m.moveNumber === 1), 'nước đầu broadcast')

  const page = await (await fetch(`${BASE}/r/${code}`, { headers: { cookie: a.cookie } })).text()
  assert(/Bạn là (Đen|Trắng)/.test(page), 'SSR hiện màu cho A')
  sa.ws.close()
  sb.ws.close()
}

async function main() {
  console.log(`E2E AI + matchmaking trên ${BASE}\n`)
  await checkAi()
  await checkMatch()
  console.log(`\n${pass} pass / ${fail} fail`)
  if (fail > 0) process.exit(1)
}

main().catch((e) => {
  console.error('\nE2E CRASH:', e.message)
  process.exit(1)
})
