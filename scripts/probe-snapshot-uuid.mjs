#!/usr/bin/env node
/**
 * probe-snapshot-uuid.mjs — kiểm tra payload WS `snapshot` có rò UUID không.
 *
 * Bất biến của dự án: `roomId` (UUID phòng) bị CẤM ra client; `gameId` (UUID
 * ván) được phép. `playerId` (UUID người chơi) cũng không được rò ra HTML/JSON
 * công khai.
 *
 *   node scripts/probe-snapshot-uuid.mjs https://localhost wss://localhost/ws
 */

import WebSocket from 'ws'

const BASE = (process.argv[2] ?? 'https://localhost').replace(/\/$/, '')
const WS = process.argv[3] ?? 'wss://localhost/ws'
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi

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
  const a = await newPlayer()
  const b = await newPlayer()
  console.log(`player A = ${a.id}\nplayer B = ${b.id}\n`)

  const created = await fetch(`${BASE}/api/rooms`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: a.cookie },
    body: JSON.stringify({ mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15 }),
  })
  const createdBody = await created.json()
  const code = createdBody.code
  console.log(`POST /api/rooms → ${JSON.stringify(createdBody)}\n`)

  await fetch(`${BASE}/api/rooms/${code}/seat`, { method: 'POST', headers: { cookie: a.cookie } })
  await fetch(`${BASE}/api/rooms/${code}/seat`, { method: 'POST', headers: { cookie: b.cookie } })

  const sa = await openSocket(a)
  sa.ws.send(JSON.stringify({ type: 'join', code }))
  await sleep(800)
  const sb = await openSocket(b)
  sb.ws.send(JSON.stringify({ type: 'join', code }))
  await sleep(900)

  const snap = sa.messages.filter((m) => m.type === 'snapshot').at(-1)
  const raw = JSON.stringify(snap)

  console.log('── snapshot thô ──')
  console.log(raw)
  console.log('')

  // UUID có thể tới client ở dạng HOA (DB trả thường, nhưng JSON của proxy/…
  // không bảo đảm). Regex có cờ `i` nên phải hạ chữ thường cả hai vế; bản cũ
  // so trực tiếp ⇒ lọt UUID viết hoa và báo "SẠCH" sai.
  const found = (raw.match(UUID) ?? []).map((s) => s.toLowerCase())
  console.log(`UUID tìm thấy trong snapshot: ${found.length === 0 ? '(không có)' : found.join(', ')}`)

  const idA = String(a.id).toLowerCase()
  const idB = String(b.id).toLowerCase()
  const leaks = []
  if (found.includes(idA)) leaks.push('playerId A')
  if (found.includes(idB)) leaks.push('playerId B')
  // Quét TÊN KHOÁ nữa: đổi tên trường (vd `room.id` → `roomId`) vẫn là rò,
  // trong khi 2 dòng dưới chỉ bắt đúng đường dẫn cũ.
  if (/"roomId"|"playerId"|"room_id"|"player_id"/.test(raw)) {
    leaks.push('có khoá roomId/playerId trong snapshot')
  }
  if (snap?.view?.room?.id !== undefined) leaks.push(`view.room.id = ${snap.view.room.id}`)
  if (snap?.view?.state?.id !== undefined) leaks.push(`view.state.id = ${snap.view.state.id}`)

  console.log(`\nKẾT LUẬN: ${leaks.length === 0 ? 'SẠCH' : 'RÒ → ' + leaks.join(' | ')}`)

  // Ghi thêm: mọi key của view
  console.log('\n── cấu trúc view ──')
  console.log(JSON.stringify(Object.keys(snap?.view ?? {})))
  console.log(JSON.stringify(Object.keys(snap?.view?.room ?? {})))

  sa.ws.close()
  sb.ws.close()
  process.exit(leaks.length === 0 ? 0 : 2)
}

main().catch((e) => {
  console.error('CRASH:', e.message)
  process.exit(1)
})
