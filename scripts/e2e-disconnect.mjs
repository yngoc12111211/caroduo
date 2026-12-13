#!/usr/bin/env node
/**
 * e2e-disconnect.mjs — luồng đối thủ rớt mạng > 60s (F-08) qua WS thật.
 *
 *   node scripts/e2e-disconnect.mjs http://localhost:3000 ws://localhost:3001/ws
 *
 * Kiểm cả 2 nhánh:
 *   1. rớt rồi join lại trước 60s ⇒ "chờ tiếp" (CLAIM_TOO_EARLY → CLAIM_REJECTED)
 *   2. rớt không quay lại ⇒ sau 60s nhận thắng thật (game_over + SSR đúng kết quả)
 *
 * Hồi quy bug thứ 4 (2026-11-29): SSR lấy status từ replay board (chỉ có 1
 * nước ⇒ 'playing') thay vì games.status ⇒ người thắng thấy "Ván đã kết thúc".
 *
 * ── Grace lấy từ CODE, không chép tay ──────────────────────────────────────
 * Bản trước hard-code `60000` và `sleep(61_000)`. Đổi `DISCONNECT_GRACE_MS` thì
 * script đỏ oan dù server vẫn đúng. Import từ `dist/` — cần `pnpm build:ws`.
 */
import WebSocket from 'ws'

import { DISCONNECT_GRACE_MS } from '../dist/server/repo/disconnects.js'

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

async function makeRoom(a, b) {
  const created = await fetch(`${BASE}/api/rooms`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: a.cookie },
    body: JSON.stringify({ mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15 }),
  })
  const { code } = await created.json()
  await fetch(`${BASE}/api/rooms/${code}/seat`, { method: 'POST', headers: { cookie: b.cookie } })
  return code
}

async function join(s, code) {
  s.ws.send(JSON.stringify({ type: 'join', code }))
  await sleep(600)
}

async function main() {
  console.log(`E2E disconnect trên ${BASE}\n`)
  const a = await newPlayer()
  const b = await newPlayer()

  // --- Luồng 1: rớt rồi về trước 60s ⇒ chờ tiếp ---
  console.log('— Đối thủ quay lại trước grace —')
  const c1 = await makeRoom(a, b)
  const sa1 = await openSocket(a)
  const sb1 = await openSocket(b)
  await join(sa1, c1)
  await join(sb1, c1)
  assert(sa1.messages.filter((m) => m.type === 'snapshot').at(-1)?.view?.kind === 'playing', 'A snapshot playing')

  sb1.ws.close()
  await sleep(700)
  assert(sa1.messages.some((m) => m.type === 'peer_disconnected' && m.graceMs === DISCONNECT_GRACE_MS), 'A nhận peer_disconnected (grace đúng hằng số)')

  sa1.ws.send(JSON.stringify({ type: 'claim_win' }))
  await sleep(500)
  assert(sa1.messages.filter((m) => m.type === 'error').at(-1)?.code === 'CLAIM_TOO_EARLY', 'claim ngay ⇒ CLAIM_TOO_EARLY (server không tin client)')

  const sb1b = await openSocket(b)
  await join(sb1b, c1)
  await sleep(300)
  sa1.ws.send(JSON.stringify({ type: 'claim_win' }))
  await sleep(500)
  assert(sa1.messages.filter((m) => m.type === 'error').at(-1)?.code === 'CLAIM_REJECTED', 'đối thủ về ⇒ CLAIM_REJECTED')
  const page1 = await (await fetch(`${BASE}/r/${c1}`, { headers: { cookie: a.cookie } })).text()
  assert(/Bạn là (Đen|Trắng)/.test(page1), 'ván vẫn playing sau khi đối thủ về')
  sa1.ws.close()
  sb1b.ws.close()

  // --- Luồng 2: rớt không về ⇒ nhận thắng sau 60s ---
  console.log('\n— Nhận thắng sau grace —')
  const c2 = await makeRoom(a, b)
  const sa2 = await openSocket(a)
  const sb2 = await openSocket(b)
  await join(sa2, c2)
  await join(sb2, c2)

  // Xác định màu của A bằng nước đi đầu tiên
  sa2.ws.send(JSON.stringify({ type: 'move', code: c2, col: 7, row: 7, expectedMoveCount: 0 }))
  await sleep(600)
  const aMoved = sa2.messages.some((m) => m.type === 'move' && m.moveNumber === 1)
  if (!aMoved) {
    sb2.ws.send(JSON.stringify({ type: 'move', code: c2, col: 7, row: 7, expectedMoveCount: 0 }))
    await sleep(600)
  }
  const claimedColor = aMoved ? 'black' : 'white'
  assert(
    sa2.messages.some((m) => m.type === 'move' && m.moveNumber === 1) ||
      sb2.messages.some((m) => m.type === 'move' && m.moveNumber === 1),
    'có nước đi trước khi rớt',
  )

  sb2.ws.close()
  await sleep(700)
  assert(sa2.messages.some((m) => m.type === 'peer_disconnected'), 'A nhận peer_disconnected (ván 2)')
  console.log(`... chờ ${Math.round(DISCONNECT_GRACE_MS / 1000) + 1}s grace ...`)
  await sleep(DISCONNECT_GRACE_MS + 1_000)

  sa2.ws.send(JSON.stringify({ type: 'claim_win' }))
  await sleep(700)
  const over = sa2.messages.find((m) => m.type === 'game_over')
  assert(over?.winner === claimedColor && over?.reason === 'disconnect',
    `nhận thắng sau ${Math.round(DISCONNECT_GRACE_MS / 1000)}s`, JSON.stringify(over))

  // Hồi quy: bàn chỉ có 1 nước nhưng SSR vẫn phải hiện "Đen/Trắng thắng"
  const page2 = await (await fetch(`${BASE}/r/${c2}`, { headers: { cookie: a.cookie } })).text()
  assert(/Bạn thắng|Đen thắng|Trắng thắng/.test(page2), 'SSR hiện đúng kết quả (games.status, không replay board)')
  // Lý do phải đọc `games.end_reason`, không được suy từ bàn cờ: ván này chỉ có
  // 1 nước, nói "5 quân liên tiếp" là sai (F-18 AC1: lý do gồm cả "đối thủ bỏ").
  assert(/Đối thủ đã rời ván/.test(page2), 'lý do là "Đối thủ đã rời ván" (end_reason=disconnect)')
  assert(!page2.includes(a.id) && !page2.includes(b.id), 'không lộ UUID')

  sa2.ws.close()
  console.log(`\n${pass} pass / ${fail} fail`)
  console.log(`Mã phòng: ${c2}`)
  if (fail > 0) process.exit(1)
}

main().catch((e) => {
  console.error('\nE2E CRASH:', e.message)
  process.exit(1)
})
