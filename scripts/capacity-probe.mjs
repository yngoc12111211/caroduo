#!/usr/bin/env node
/**
 * AQ1 — PoC socket capacity qua WebSocket thật.
 *
 *   node scripts/capacity-probe.mjs wss://example.com/ws 200 30 https://example.com
 *
 * Mở N socket, ping/pong liên tục trong D giây, đo:
 *   - tỷ lệ kết nối thành công
 *   - p50/p95/p99 RTT ping
 *   - số disconnect giữa chừng
 *
 * ⚠️ Chạy TRÊN MÁY KHÁC VPS (để đo mạng thật) hoặc ngay trên VPS để đo
 * giới hạn fd/CPU. Không gửi move — chỉ ping — nên không làm bẩn DB/games.
 * Gateway trả `pong` cho message `{type:'ping'}` (story 1-1).
 */

import WebSocket from 'ws'

const WS = process.argv[2] ?? 'ws://localhost:3001/ws'
const TARGET = Number(process.argv[3] ?? 100)
const DURATION_S = Number(process.argv[4] ?? 20)
const PING_EVERY_MS = 1000

if (!Number.isInteger(TARGET) || TARGET < 1 || TARGET > 100_000) {
  throw new Error('Số socket phải là số nguyên 1..100000')
}
if (!Number.isFinite(DURATION_S) || DURATION_S < 1) {
  throw new Error('Thời lượng phải ≥ 1 giây')
}

const stats = { opened: 0, failed: 0, dropped: 0, pongs: 0, timeouts: 0 }
const rtts = []

function percentile(p) {
  if (rtts.length === 0) return NaN
  const sorted = [...rtts].sort((a, b) => a - b)
  const i = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))
  return sorted[i]
}

const HTTP_BASE = (process.argv[5] ?? 'http://localhost:3000').replace(/\/$/, '')

async function newCookie() {
  const res = await fetch(`${HTTP_BASE}/api/session`)
  return (res.headers.getSetCookie?.() ?? [])
    .map((r) => r.split(';')[0])
    .find((c) => c.startsWith('caroduo_pid='))
}

function openOne(index, cookie) {
  return new Promise((resolve) => {
    const ws = new WebSocket(WS, {
      headers: cookie === undefined ? {} : { cookie },
      // Chỉ For local self-signed; production dùng cert thật ⇒ giữ mặc định.
      rejectUnauthorized: process.env.NODE_TLS_REJECT_UNAUTHORIZED !== '0',
    })
    let done = false
    const finish = () => {
      if (done) return
      done = true
      try { ws.close() } catch { /* đã đóng */ }
      resolve()
    }
    ws.once('open', () => {
      stats.opened += 1
      const ping = () => {
        if (ws.readyState !== WebSocket.OPEN) { finish(); return }
        const sent = Date.now()
        ws.send(JSON.stringify({ type: 'ping' }))
        const timer = setTimeout(() => { stats.timeouts += 1 }, 3000)
        const listener = (raw) => {
          try {
            const msg = JSON.parse(raw.toString())
            if (msg.type === 'pong') {
              clearTimeout(timer)
              rtts.push(Date.now() - sent)
              stats.pongs += 1
              ws.off('message', listener)
            }
          } catch { /* ignore */ }
        }
        ws.on('message', listener)
      }
      const interval = setInterval(ping, PING_EVERY_MS)
      ping()
      let ended = false
      ws.once('close', () => { clearInterval(interval); if (!ended) stats.dropped += 1; finish() })
      ws.once('error', () => { clearInterval(interval); if (!ended) stats.dropped += 1; finish() })
      setTimeout(() => { ended = true; clearInterval(interval); finish() }, DURATION_S * 1000)
    })
    ws.once('error', (err) => {
      stats.failed += 1
      if (index === 0) console.log('[debug] ws error:', err?.message)
      finish()
    })
    void index
  })
}

async function main() {
  console.log(`AQ1 capacity probe → ${WS}`)
  console.log(`target=${TARGET} socket, duration=${DURATION_S}s, ping mỗi ${PING_EVERY_MS}ms\n`)
  const started = Date.now()
  // Mở theo đợt 25 để không overload event loop khi đo trên cùng máy.
  // Mỗi socket cần 1 cookie/session ID hợp lệ (gateway xác thực HMAC ở upgrade).
  for (let i = 0; i < TARGET; i += 25) {
    const cookies = await Promise.all(
      Array.from({ length: Math.min(25, TARGET - i) }, () => newCookie()),
    )
    await Promise.all(cookies.map((cookie, j) => openOne(i + j, cookie)))
  }
  const elapsed = (Date.now() - started) / 1000
  console.log(`opened=${stats.opened}/${TARGET}  failed=${stats.failed}  dropped=${stats.dropped}`)
  console.log(`pongs=${stats.pongs}  timeouts=${stats.timeouts}  elapsed=${elapsed.toFixed(1)}s`)
  console.log(`RTT p50=${percentile(50).toFixed(1)}ms  p95=${percentile(95).toFixed(1)}ms  p99=${percentile(99).toFixed(1)}ms`)
  const ok = stats.opened === TARGET && stats.dropped === 0 && percentFail() < 0.01
  console.log(`\n${ok ? 'PASS' : 'FAIL'} — ${ok ? 'đạt mục tiêu' : 'xem lại cấu hình/fd limit'}`)
  if (!ok) process.exit(1)
}

function percentFail() {
  return stats.pongs === 0 ? 1 : stats.timeouts / stats.pongs
}

main().catch((e) => {
  console.error('CAPACITY CRASH:', e instanceof Error ? e.message : String(e))
  process.exit(1)
})
