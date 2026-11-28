/**
 * Script verify AC3 — không phải test suite chính thức (Vitest đến ở story 1-2).
 * Khởi động gateway đã build, gửi `ping`, đo RTT, in kết quả.
 */
const { spawn } = require('node:child_process')
const WebSocket = require('ws')

const PORT = 3199
const server = spawn(process.execPath, ['dist/server/ws/gateway.js'], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: ['ignore', 'pipe', 'pipe'],
})

let serverOutput = ''
server.stdout.on('data', (d) => { serverOutput += d.toString() })
server.stderr.on('data', (d) => { serverOutput += d.toString() })

function fail(msg) {
  console.error('FAIL:', msg)
  console.error('--- server output ---')
  console.error(serverOutput)
  server.kill('SIGTERM')
  process.exit(1)
}

const waitStart = Date.now()
const poll = setInterval(() => {
  if (serverOutput.includes('listening on')) {
    clearInterval(poll)
    console.log('server ready after', Date.now() - waitStart, 'ms')
    runTest()
  } else if (Date.now() - waitStart > 10000) {
    clearInterval(poll)
    fail('server không listen trong 10s')
  }
}, 50)

function runTest() {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}`)
  let sentAt = null
  let phase = 'ping' // 'ping' -> 'invalid'

  ws.on('open', () => {
    console.log('WS connected')
    sentAt = Date.now()
    ws.send(JSON.stringify({ type: 'ping' }))
  })

  ws.on('message', (raw) => {
    const elapsed = Date.now() - sentAt
    const msg = JSON.parse(raw.toString())
    console.log(`[${phase}] received:`, JSON.stringify(msg), '| RTT:', elapsed, 'ms')

    if (phase === 'ping') {
      if (msg.type !== 'pong') return fail(`expected pong, got ${msg.type}`)
      if (typeof msg.ts !== 'number') return fail('pong missing numeric ts')
      if (elapsed >= 100) return fail(`RTT ${elapsed}ms >= 100ms (AC3 requires < 100ms)`)

      phase = 'invalid'
      sentAt = Date.now()
      ws.send('not-json')
      return
    }

    if (phase === 'invalid') {
      if (msg.type !== 'error' || msg.code !== 'INVALID_JSON') {
        return fail('invalid JSON không trả INVALID_JSON')
      }
      phase = 'done'
      ws.close()
    }
  })

  ws.on('error', (e) => fail('ws error: ' + e.message))
  ws.on('close', () => {
    console.log('WS closed')
    if (phase !== 'done') return fail('đóng socket trước khi hoàn tất verify')
    testGracefulShutdown()
  })
}

function testGracefulShutdown() {
  const t0 = Date.now()
  server.on('exit', (code) => {
    const elapsed = Date.now() - t0
    console.log('server exited code =', code, 'in', elapsed, 'ms')
    if (elapsed > 5000) return fail(`shutdown chậm ${elapsed}ms`)
    console.log('')
    console.log('=== AC3 PASS ===')
    console.log('RTT < 100ms, pong có ts, invalid JSON → INVALID_JSON, shutdown sạch < 5s')
    process.exit(0)
  })
  server.kill('SIGTERM')
}
