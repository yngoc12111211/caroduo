/**
 * Kiểm: abort ở client có tới được server (qua proxy) không?
 *
 * Nếu proxy không đóng upstream khi client ngắt, `request.signal` KHÔNG bắn ⇒
 * suất stream bị giữ mãi ⇒ người chơi mở/đóng 3 lần là bị chặn vĩnh viễn.
 * Đây là rủi ro thật, cần biết chính xác hành vi của từng loại proxy.
 */
const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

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

  const open = async () => {
    const ctrl = new AbortController()
    const res = await fetch(`${BASE}/api/rooms/${code}/events`, {
      headers: { cookie },
      signal: ctrl.signal,
    })
    return { status: res.status, ctrl, res }
  }

  console.log(`Đo propagate abort trên ${BASE}\n`)

  // Mở 3 stream (đầy trần), rồi abort cả 3, rồi mở lại.
  const first = []
  for (let i = 0; i < 3; i += 1) {
    const r = await open()
    if (r.status !== 200) {
      console.log(`Không mở được stream ${i + 1}: HTTP ${r.status} — chạy lại khi rảnh.`)
      for (const f of first) f.ctrl.abort()
      return
    }
    first.push(r)
    r.res.body?.getReader()
  }
  console.log('Mở 3 stream: OK')

  const blocked = await open()
  console.log(`Stream thứ 4: HTTP ${blocked.status} ${blocked.status === 429 ? '(đúng: chạm trần)' : ''}`)
  await blocked.res.body?.cancel().catch(() => {})

  console.log('\nAbort cả 3…')
  const abortedAt = Date.now()
  for (const f of first) f.ctrl.abort()

  // Nhãn thời gian phải là thời gian THẬT đã trôi, không phải giá trị mơ ước.
  // Bản trước sleep cố định 500/1000/1000/1000 rồi in "sau ~3000ms" và
  // "sau ~6000ms" ⇒ đo thật chỉ tới 3.5s. Hệ quả: proxy trả suất ở giây thứ 4–5
  // bị kết luận nhầm "KHÔNG propagate abort", dẫn tới quyết định thêm TTL.
  for (const targetMs of [500, 1500, 3000, 6000]) {
    const remaining = targetMs - (Date.now() - abortedAt)
    if (remaining > 0) await sleep(remaining)
    const elapsed = Date.now() - abortedAt
    const probe = await open()
    const reopened = probe.status === 200
    console.log(`  sau ~${elapsed}ms: mở lại ${reopened ? 'ĐƯỢC' : `KHÔNG (HTTP ${probe.status})`}`)
    if (reopened) {
      probe.ctrl.abort()
      console.log('\n⇒ Proxy CÓ propagate abort — suất được trả đúng.')
      return
    }
    await probe.res.body?.cancel().catch(() => {})
  }

  console.log('\n⇒ Proxy KHÔNG propagate abort (hoặc rất chậm).')
  console.log('   RỦI RO: suất bị giữ tới khi proxy tự đóng hoặc heartbeat phát hiện.')
  console.log('   Cần TTL cho stream để giới hạn rò rỉ.')
}

main().catch((e) => {
  console.error('ERR', e.message)
  process.exit(1)
})
