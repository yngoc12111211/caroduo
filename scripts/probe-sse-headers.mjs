/**
 * Đo: SSE có bị nén/buffer không? So sánh header + thời điểm byte đầu tiên.
 */
const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')
const cookieOf = (res) =>
  (res.headers.getSetCookie?.() ?? []).map((r) => r.split(';')[0]).join('; ')

async function main() {
  const s = await fetch(`${BASE}/api/session`)
  const cookie = cookieOf(s)
  const created = await fetch(`${BASE}/api/rooms`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie },
    body: JSON.stringify({ mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15 }),
  })
  const { code } = await created.json()

  // Gửi y hệt trình duyệt: Accept-Encoding gzip.
  for (const enc of ['gzip, deflate, br', 'identity']) {
    const ctrl = new AbortController()
    const t0 = Date.now()
    const res = await fetch(`${BASE}/api/rooms/${code}/events`, {
      headers: { cookie, 'accept-encoding': enc },
      signal: ctrl.signal,
    })
    const headers = {}
    for (const [k, v] of res.headers) headers[k] = v
    console.log(`\naccept-encoding: ${enc}`)
    console.log(`  status        : ${res.status}`)
    console.log(`  content-type  : ${headers['content-type']}`)
    console.log(`  content-enc   : ${headers['content-encoding'] ?? '(none)'}`)
    console.log(`  cache-control : ${headers['cache-control'] ?? '(none)'}`)
    console.log(`  x-accel       : ${headers['x-accel-buffering'] ?? '(none)'}`)
    console.log(`  cf-buffering  : ${headers['cf-cache-status'] ?? '(none)'}`)

    const reader = res.body.getReader()
    const first = await Promise.race([
      reader.read().then((r) => ({ t: Date.now() - t0, bytes: r.value?.length ?? 0 })),
      new Promise((r) => setTimeout(() => r({ t: -1, bytes: 0 }), 12000)),
    ])
    if (first.t === -1) {
      console.log('  byte đầu      : KHÔNG có trong 12s (buffer!)')
    } else {
      console.log(`  byte đầu      : +${first.t}ms (${first.bytes} bytes)`)
    }
    ctrl.abort()
    await reader.cancel().catch(() => {})
  }
}

main().catch((e) => {
  console.error('ERR', e.message)
  process.exit(1)
})
