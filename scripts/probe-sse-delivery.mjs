/**
 * Đo: qua proxy, frame `room_changed` có tới không, và tới lúc nào?
 *
 * Mở SSE, đợi handshake, POST rematch, rồi in timestamp của TỪNG chunk nhận
 * được trong 60s. Không suy đoán — chỉ ghi cái tới.
 */
const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')
const WAIT_MS = Number(process.argv[3] ?? 60000)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const cookieOf = (res) =>
  (res.headers.getSetCookie?.() ?? []).map((r) => r.split(';')[0]).join('; ')

async function main() {
  const a = await fetch(`${BASE}/api/session`)
  const aCookie = cookieOf(a)
  const b = await fetch(`${BASE}/api/session`)
  const bCookie = cookieOf(b)

  const created = await fetch(`${BASE}/api/rooms`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: aCookie },
    body: JSON.stringify({ mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15 }),
  })
  const { code } = await created.json()
  console.log(`Phòng ${code} trên ${BASE}`)

  const ctrl = new AbortController()
  const t0 = Date.now()
  const res = await fetch(`${BASE}/api/rooms/${code}/events`, {
    headers: { cookie: aCookie },
    signal: ctrl.signal,
  })
  console.log(`SSE: HTTP ${res.status} sau ${Date.now() - t0}ms`)

  const reader = res.body.getReader()
  const dec = new TextDecoder()
  let all = ''

  const pump = (async () => {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) return
      const text = dec.decode(value, { stream: true })
      all += text
      console.log(`  +${String(Date.now() - t0).padStart(6)}ms  ${JSON.stringify(text).slice(0, 120)}`)
    }
  })()

  await sleep(1500)
  console.log('POST /rematch (B)…')
  const rm = await fetch(`${BASE}/api/rooms/${code}/rematch`, {
    method: 'POST',
    headers: { cookie: bCookie },
  })
  const rmBody = await rm.json().catch(() => ({}))
  console.log(`  → HTTP ${rm.status} created=${rmBody.created} status=${rmBody.status}`)

  await sleep(WAIT_MS)
  ctrl.abort()
  await pump.catch(() => {})

  console.log(`\nkết quả: room_changed = ${all.includes('room_changed') ? 'CÓ' : 'KHÔNG'}`)
  console.log(`         số frame ping  = ${(all.match(/: ping/g) ?? []).length}`)
}

main().catch((e) => {
  console.error('ERR', e.message)
  process.exit(1)
})
