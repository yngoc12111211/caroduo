/**
 * Đo: một máy mở được bao nhiêu kết nối SSE cùng lúc?
 *
 * Mỗi tab ở màn hình kết quả giữ 1 kết nối `GET /api/rooms/<code>/events`.
 * Vì đó là MỘT request (mở rồi giữ), rate limit 100 request/phút KHÔNG chặn
 * được việc mở nhiều kết nối. Nếu không có trần thì một máy có thể giữ hàng
 * nghìn socket → cạn file descriptor + RAM của container app.
 */
const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')
const COUNT = Number(process.argv[3] ?? 200)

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
  console.log(`Phòng ${code} — mở ${COUNT} kết nối SSE từ CÙNG một cookie\n`)

  const controllers = []
  const statuses = new Map()
  let opened = 0
  let failed = 0

  const attempt = async () => {
    const ctrl = new AbortController()
    controllers.push(ctrl)
    try {
      const res = await fetch(`${BASE}/api/rooms/${code}/events`, {
        headers: { cookie },
        signal: ctrl.signal,
      })
      statuses.set(res.status, (statuses.get(res.status) ?? 0) + 1)
      if (res.status === 200) {
        opened += 1
        // Giữ stream mở (không đọc) để mô phỏng tab đang chờ.
        res.body?.getReader()
      } else {
        failed += 1
        await res.text().catch(() => {})
      }
    } catch {
      failed += 1
    }
  }

  // Mở dần theo từng đợt 25 để không làm nghẽn chính client đo.
  for (let i = 0; i < COUNT; i += 25) {
    await Promise.all(Array.from({ length: Math.min(25, COUNT - i) }, attempt))
    process.stdout.write(`\r  đã thử ${i + 25}/${COUNT} — mở được ${opened}`)
  }
  console.log('\n')
  console.log('Phân bố status:', Object.fromEntries([...statuses.entries()].sort()))
  console.log(`Mở được đồng thời: ${opened} kết nối SSE từ 1 cookie`)
  console.log(`Bị từ chối        : ${failed}`)

  // Đóng hết
  for (const c of controllers) c.abort()
  await new Promise((r) => setTimeout(r, 500))
  console.log('\nĐã đóng tất cả.')
}

main().catch((e) => {
  console.error('ERR', e.message)
  process.exit(1)
})
