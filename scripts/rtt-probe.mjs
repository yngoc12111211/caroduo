#!/usr/bin/env node
/**
 * AQ2 — đo RTT Singapore → Việt Nam bằng CaroDuo thật.
 *
 *   node scripts/rtt-probe.mjs https://caroduo.example wss://caroduo.example/ws
 *
 * Chạy TRÊN MÁY Ở VIỆT NAM. Đo 3 tầng:
 *   1. HTTP GET /health  (latency + TTFB)
 *   2. WebSocket handshake + ping/pong
 *   3. Move round-trip (HTTP POST /api/rooms/<code>/moves) — chơi thật.
 *
 * Không ghi vào leaderboard (ván correspondence created_by test sacrifices
 * một phòng; chạy ở staging, không chạy production với user thật).
 */

const BASE = (process.argv[2] ?? 'https://localhost').replace(/\/$/, '')
const WS = process.argv[3] ?? 'wss://localhost/ws'
const SAMPLES = Number(process.argv[4] ?? 10)

import WebSocket from 'ws'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const pct = (arr, p) => {
  if (arr.length === 0) return NaN
  const s = [...arr].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]
}
function report(name, values) {
  const ok = values.filter((n) => Number.isFinite(n))
  if (ok.length === 0) { console.log(`${name}: KHÔNG CÓ MẪU`); return }
  console.log(`${name}: n=${ok.length} p50=${pct(ok, 50).toFixed(1)}ms p95=${pct(ok, 95).toFixed(1)}ms p99=${pct(ok, 99).toFixed(1)}ms`)
}

async function session() {
  const res = await fetch(`${BASE}/api/session`)
  const cookie = (res.headers.getSetCookie?.() ?? [])
    .map((r) => r.split(';')[0]).find((c) => c.startsWith('caroduo_pid='))
  return { cookie }
}

async function httpSamples() {
  const out = []
  for (let i = 0; i < SAMPLES; i += 1) {
    const t = Date.now()
    const r = await fetch(`${BASE}/health`)
    await r.text()
    out.push(Date.now() - t)
    await sleep(100)
  }
  return out
}

async function wsSamples() {
  const probe = await fetch(`${BASE}/api/session`)
  const cookie = (probe.headers.getSetCookie?.() ?? [])
    .map((r) => r.split(';')[0]).find((c) => c.startsWith('caroduo_pid='))
  return new Promise((resolve) => {
    const out = []
    let pending = 0
    const ws = new WebSocket(WS, {
      headers: cookie === undefined ? {} : { cookie },
      rejectUnauthorized: process.env.NODE_TLS_REJECT_UNAUTHORIZED !== '0',
    })
    ws.on('open', () => {
      const timer = setInterval(() => {
        if (pending > 0) return
        pending += 1
        const sent = Date.now()
        const listener = (raw) => {
          try {
            const msg = JSON.parse(raw.toString())
            if (msg.type === 'pong') {
              out.push(Date.now() - sent)
              pending -= 1
              ws.off('message', listener)
            }
          } catch { /* ignore */ }
        }
        ws.on('message', listener)
        ws.send(JSON.stringify({ type: 'ping' }))
      }, 150)
      setTimeout(() => { clearInterval(timer); ws.close(); resolve(out) }, SAMPLES * 200 + 1000)
    })
    ws.on('error', () => resolve(out))
  })
}

async function moveSamples() {
  const a = await session()
  const b = await session()
  const created = await fetch(`${BASE}/api/rooms`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: a.cookie },
    body: JSON.stringify({ mode: 'correspondence', ruleSet: 'vn', opening: 'none', boardSize: 15 }),
  })
  const { code } = await created.json()
  if (typeof code !== 'string') throw new Error('tạo phòng thất bại')
  await fetch(`${BASE}/api/rooms/${code}/seat`, { method: 'POST', headers: { cookie: a.cookie } })
  await fetch(`${BASE}/api/rooms/${code}/seat`, { method: 'POST', headers: { cookie: b.cookie } })

  const out = []
  // Không xếp 5 quân liên tiếp — tránh thắng sớm để đo đủ 9 mẫu.
  const cells = [[7, 7], [0, 0], [8, 7], [0, 1], [9, 7], [0, 2], [10, 7], [0, 3], [11, 7]]
  let expected = 0
  let player = a
  for (const [col, row] of cells) {
    const t = Date.now()
    const r = await fetch(`${BASE}/api/rooms/${code}/moves`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: player.cookie },
      body: JSON.stringify({ col, row, expectedMoveCount: expected }),
    })
    out.push(Date.now() - t)
    const json = await r.json()
    if (!r.ok) break
    expected = json.moveNumber
    player = player === a ? b : a
  }
  return out
}

async function main() {
  console.log(`AQ2 RTT probe → ${BASE} / ${WS}\n`)
  report('HTTP /health', await httpSamples())
  report('WS ping/pong', await wsSamples())
  report('HTTP move round-trip', await moveSamples())
  console.log('\nĐối chiếu: HTTP p95 < 300ms, WS p95 < 300ms, move p95 < 500ms ⇒ trải nghiệm tốt.')
}

main().catch((e) => {
  console.error('RTT CRASH:', e instanceof Error ? e.message : String(e))
  process.exit(1)
})
