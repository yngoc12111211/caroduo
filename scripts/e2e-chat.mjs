#!/usr/bin/env node
/**
 * e2e-chat.mjs — chat nhanh qua WebSocket trên stack thật.
 *
 *   node scripts/e2e-chat.mjs http://localhost:3000 ws://localhost:3001/ws
 *
 * ── Vì sao cần script này ──────────────────────────────────────────────────
 * Integration test chạy gateway trong tiến trình với PGlite. Bản production
 * còn 2 lớp khác: image `ws` build từ `dist/` (có thể cũ hơn source) và Caddy
 * đứng trước. Script này bắt đúng thứ người chơi thấy: 2 người + khán giả
 * nhận `{type:'chat', id, player}` không kèm UUID nào; id lạ bị từ chối; khán
 * giả không gửi được; spam bị chặn; ván AI không chat được.
 *
 * Import ngưỡng từ `dist/` — cần `pnpm build:ws` + build image `ws` trước.
 */

import WebSocket from 'ws'
import { CHAT_LIMIT } from '../dist/server/ws/gateway.js'

const BASE = process.argv[2] ?? 'http://localhost:3000'
const WS = process.argv[3] ?? 'ws://localhost:3001/ws'
const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i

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
    const rawFrames = []
    ws.on('message', (raw) => {
      rawFrames.push(raw.toString())
      try {
        messages.push(JSON.parse(raw.toString()))
      } catch {
        messages.push({ raw: raw.toString() })
      }
    })
    ws.on('open', () => resolve({ ws, messages, rawFrames }))
    ws.on('error', reject)
    setTimeout(() => reject(new Error('ws timeout')), 8000)
  })
}

/** Chờ message khớp điều kiện, chỉ xét các message từ `from` trở đi. */
async function waitFor(sock, pred, label, timeoutMs = 5000, from = 0) {
  const deadline = Date.now() + timeoutMs
  for (;;) {
    const hit = sock.messages.slice(from).find(pred)
    if (hit !== undefined) return hit
    if (Date.now() > deadline) {
      const seen = sock.messages.slice(from).map((m) => m.type ?? m.raw).join(',')
      throw new Error(`không nhận ${label} trong ${timeoutMs}ms (đã thấy: ${seen})`)
    }
    await sleep(25)
  }
}

const chatFrames = (sock, from = 0) => sock.messages.slice(from).filter((m) => m.type === 'chat')

async function main() {
  console.log(`E2E chat nhanh trên ${BASE}\n`)
  const a = await newPlayer()
  const b = await newPlayer()
  const c = await newPlayer()
  const sa = await openSocket(a)
  const sb = await openSocket(b)
  const sc = await openSocket(c)

  try {
    // 1. Ghép trận nhanh A + B
    sa.ws.send(JSON.stringify({ type: 'match', ruleSet: 'vn', boardSize: 15 }))
    await waitFor(sa, (m) => m.type === 'match_queued', 'match_queued A')
    sb.ws.send(JSON.stringify({ type: 'match', ruleSet: 'vn', boardSize: 15 }))
    const mA = await waitFor(sa, (m) => m.type === 'matched', 'matched A')
    const mB = await waitFor(sb, (m) => m.type === 'matched', 'matched B')
    assert(mA.code === mB.code, 'ghép trận cùng phòng', `code=${mA.code}`)
    assert(mA.color !== mB.color, '2 màu khác nhau', `${mA.color}/${mB.color}`)
    const code = mA.code
    await waitFor(sa, (m) => m.type === 'snapshot' && m.view?.kind === 'playing', 'snapshot A')
    await waitFor(sb, (m) => m.type === 'snapshot' && m.view?.kind === 'playing', 'snapshot B')

    // 2. Khán giả C vào phòng
    sc.ws.send(JSON.stringify({ type: 'join', code }))
    await waitFor(sc, (m) => m.type === 'snapshot' && m.view?.kind === 'playing', 'snapshot C')

    // 3. A gửi chat → cả A, B, C nhận đúng id + màu; khung không có UUID
    const fromA = sa.messages.length
    const fromB = sb.messages.length
    const fromC = sc.messages.length
    const rawIndexC = sc.rawFrames.length
    sa.ws.send(JSON.stringify({ type: 'chat', id: 'nice_move', text: '<b>tự do</b>', playerId: a.id }))
    const [ca, cb, cc] = await Promise.all([
      waitFor(sa, (m) => m.type === 'chat', 'chat A', 5000, fromA),
      waitFor(sb, (m) => m.type === 'chat', 'chat B', 5000, fromB),
      waitFor(sc, (m) => m.type === 'chat', 'chat C', 5000, fromC),
    ])
    for (const [who, msg] of [['A', ca], ['B', cb], ['C', cc]]) {
      assert(msg.id === 'nice_move' && msg.player === mA.color && msg.code === code,
        `chat tới ${who} đúng id/màu/code`, JSON.stringify(msg))
    }
    const chatRaw = sc.rawFrames.slice(rawIndexC).find((f) => f.includes('"type":"chat"'))
    assert(chatRaw !== undefined, 'C nhận khung chat thô')
    assert(chatRaw !== undefined && !UUID_RE.test(chatRaw), 'khung chat không chứa UUID nào', chatRaw?.slice(0, 120))
    const keys = Object.keys(JSON.parse(chatRaw ?? '{}')).sort().join(',')
    assert(keys === 'code,id,player,type', 'khung chat chỉ có code,id,player,type', keys)
    assert(chatRaw !== undefined && !chatRaw.includes('tự do'), 'văn bản tự do KHÔNG đi vào khung', chatRaw?.slice(0, 120))

    // 4. B trả lời
    const fromA2 = sa.messages.length
    const fromC2 = sc.messages.length
    sb.ws.send(JSON.stringify({ type: 'chat', id: 'good_game' }))
    const [ca2, cc2] = await Promise.all([
      waitFor(sa, (m) => m.type === 'chat', 'chat A lần 2', 5000, fromA2),
      waitFor(sc, (m) => m.type === 'chat', 'chat C lần 2', 5000, fromC2),
    ])
    assert(ca2.player === mB.color && cc2.player === mB.color && cc2.id === 'good_game',
      'B trả lời với đúng màu B', `${ca2.player}/${cc2.player}`)

    // 5. id lạ ⇒ INVALID_MESSAGE, không ai nhận chat
    const fromA3 = sa.messages.length
    const fromB3 = sb.messages.length
    sa.ws.send(JSON.stringify({ type: 'chat', id: '<script>alert(1)</script>' }))
    const badErr = await waitFor(sa, (m) => m.type === 'error', 'error id lạ', 5000, fromA3)
    assert(badErr.code === 'INVALID_MESSAGE', 'id lạ ⇒ INVALID_MESSAGE', JSON.stringify(badErr))
    await sleep(300)
    assert(chatFrames(sb, fromB3).length === 0, 'id lạ không broadcast cho B')

    // 6. Khán giả gửi ⇒ NOT_A_PLAYER
    const fromC3 = sc.messages.length
    sc.ws.send(JSON.stringify({ type: 'chat', id: 'hello' }))
    const specErr = await waitFor(sc, (m) => m.type === 'error', 'error khán giả', 5000, fromC3)
    assert(specErr.code === 'NOT_A_PLAYER', 'khán giả gửi ⇒ NOT_A_PLAYER', JSON.stringify(specErr))

    // 7. Spam A: bắn liền CHAT_LIMIT+2 câu ⇒ ít nhất 1 CHAT_RATE_LIMITED, số broadcast ≤ CHAT_LIMIT
    const fromB4 = sb.messages.length
    const fromA4 = sa.messages.length
    for (let i = 0; i < CHAT_LIMIT + 2; i += 1) {
      sa.ws.send(JSON.stringify({ type: 'chat', id: 'hello' }))
    }
    await waitFor(sa, (m) => m.type === 'error' && m.code === 'CHAT_RATE_LIMITED',
      'CHAT_RATE_LIMITED', 5000, fromA4)
    await sleep(400)
    const rateErrs = sa.messages.slice(fromA4).filter((m) => m.type === 'error' && m.code === 'CHAT_RATE_LIMITED')
    const delivered = chatFrames(sb, fromB4)
    assert(rateErrs.length >= 1, 'spam ⇒ CHAT_RATE_LIMITED', `errors=${rateErrs.length}`)
    assert(delivered.length <= CHAT_LIMIT, `broadcast ≤ CHAT_LIMIT (${CHAT_LIMIT})`, `delivered=${delivered.length}`)
    assert(delivered.length >= 1 && delivered.every((m) => m.id === 'hello'), 'câu hợp lệ trong ngưỡng vẫn tới B', `delivered=${delivered.length}`)
    const rawOk = sb.rawFrames.every((f) => !f.includes('"type":"chat"') || !UUID_RE.test(f))
    assert(rawOk, 'mọi khung chat tới B đều không chứa UUID')

    // 8. Ván AI: chat bị từ chối
    const d = await newPlayer()
    const sd = await openSocket(d)
    try {
      sd.ws.send(JSON.stringify({ type: 'play_ai', ruleSet: 'vn', boardSize: 15 }))
      await waitFor(sd, (m) => m.type === 'matched', 'matched AI')
      await waitFor(sd, (m) => m.type === 'snapshot', 'snapshot AI')
      const fromD = sd.messages.length
      sd.ws.send(JSON.stringify({ type: 'chat', id: 'hello' }))
      const aiErr = await waitFor(sd, (m) => m.type === 'error', 'error ván AI', 5000, fromD)
      assert(aiErr.code === 'INVALID_MESSAGE', 'ván AI ⇒ chat INVALID_MESSAGE', JSON.stringify(aiErr))
      await sleep(200)
      assert(chatFrames(sd, fromD).length === 0, 'ván AI không broadcast chat')
    } finally {
      sd.ws.close()
    }
  } finally {
    sa.ws.close()
    sb.ws.close()
    sc.ws.close()
  }

  console.log(`\n${pass} pass / ${fail} fail`)
  if (fail > 0) process.exit(1)
}

main().catch((e) => {
  console.error('\nE2E CRASH:', e.message)
  process.exit(1)
})
