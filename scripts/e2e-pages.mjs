#!/usr/bin/env node
/**
 * e2e-pages.mjs — các trang v1 chưa có E2E: dashboard, join bằng mã,
 * leaderboard tuần, history, 404 (F-03/F-04/F-14/F-22).
 *
 *   node scripts/e2e-pages.mjs http://localhost:3000
 *
 * Kiểm cả NFR-S2: không render UUID ra HTML công khai.
 */
const BASE = process.argv[2] ?? 'http://localhost:3000'

let pass = 0
let fail = 0
const assert = (c, n, d = '') => {
  c ? (pass++, console.log(`✓ ${n}${d ? ` — ${d}` : ''}`))
    : (fail++, console.log(`✗ ${n}${d ? ` — ${d}` : ''}`))
}

async function session() {
  const res = await fetch(`${BASE}/api/session`)
  const cookie = (res.headers.getSetCookie?.() ?? [])
    .map((r) => r.split(';')[0])
    .find((c) => c.startsWith('caroduo_pid='))
  return { cookie, id: (await res.json()).playerId }
}

async function main() {
  console.log(`E2E pages trên ${BASE}\n`)
  const a = await session()
  const b = await session()

  // 1. Tạo phòng + dashboard (chỉ hiện ván có games playing)
  const created = await fetch(`${BASE}/api/rooms`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: a.cookie },
    body: JSON.stringify({ mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15 }),
  })
  const { code } = await created.json()
  assert(Boolean(code), 'tạo phòng', `code=${code}`)
  await fetch(`${BASE}/api/rooms/${code}/seat`, { method: 'POST', headers: { cookie: a.cookie } })
  const home = await (await fetch(`${BASE}/`, { headers: { cookie: a.cookie } })).text()
  assert(home.includes(`/r/${code}`), 'dashboard trang chủ hiện ván đang dở')
  // P0 — "Chơi ngay" phải là nút thật, không còn nút disabled "sắp ra mắt".
  assert(home.includes('Đánh với AI'), 'trang chủ có nút Đánh với AI')
  assert(home.includes('Ghép người thật'), 'trang chủ có nút Ghép người thật')
  assert(!home.includes('Chơi ngay — sắp ra mắt'), 'không còn nút disabled')
  assert(home.includes('Caro chặn 2 đầu'), 'copy USP luật VN trên trang chủ')
  // P1: card bài ngày được SSR, KHÔNG lộ lời giải/moveLog/UUID ra HTML.
  assert(home.includes('Bài caro hôm nay'), 'trang chủ có card bài ngày')
  /**
   * Câu nhắc phải khớp cách chạm THẬT trên điện thoại.
   *
   * Bản cũ khoá đúng chuỗi sai "Chạm vào ô bạn muốn đi": `placementReducer`
   * đòi chạm lần hai trong 1,5 giây mới gửi nước đi, nên một lần chạm chỉ hiện
   * quân mờ. E2E xanh vì nó kiểm chính câu sai đó — đúng kiểu assert khoá
   * nguyên văn thay vì khoá hành vi.
   */
  assert(home.includes('chạm 2 lần vào một ô'), 'card bài ngày nhắc chạm 2 lần (đúng trên điện thoại)')
  assert(home.includes('Giải đúng để giữ chuỗi ngày'), 'card bài ngày vẫn nêu mục tiêu giữ chuỗi')
  assert(!/"solution"|"moveLog"|"move_log"/.test(home), 'không lộ lời giải bài ngày')
  assert(!home.includes(a.id), 'dashboard KHÔNG lộ UUID')
  // NFR-C1/C4 + F-13 AC5: trang privacy + nút xoá dữ liệu phải hiện trên trang chủ.
  assert(home.includes('/privacy'), 'trang chủ có link Quyền riêng tư')
  assert(home.includes('Xóa dữ liệu của tôi'), 'trang chủ có nút Xóa dữ liệu của tôi')
  // Nhạc nền mount ở root layout ⇒ phải có trên trang chủ, mặc định TẮT và
  // nêu trạng thái bằng chữ + aria-pressed (NFR-A5: không chỉ dùng màu/icon).
  assert(/Nhạc nền: (<!-- -->)?tắt/.test(home), 'nút nhạc nền mặc định tắt trên trang chủ')
  assert(home.includes('aria-pressed="false"'), 'nút nhạc nền nêu trạng thái cho screen reader')

  // 2. Join bằng mã
  const joinPage = await (await fetch(`${BASE}/join`)).text()
  assert(joinPage.includes('Mã phòng (6 chữ số)'), '/join có form nhập mã')
  assert(joinPage.includes('inputMode="numeric"'), '/join dùng bàn phím số trên mobile')
  assert(joinPage.includes('pattern="[0-9]{6}"'), '/join pattern đúng 6 số')

  const roomB = await (await fetch(`${BASE}/r/${code}`, { headers: { cookie: b.cookie } })).text()
  assert(roomB.includes(`Phòng <!-- -->${code}`), 'vào phòng bằng mã')
  assert(roomB.includes('ô A1'), '/r/<code> render bàn cờ')
  assert(!roomB.includes(a.id) && !roomB.includes(b.id), 'không lộ UUID trong HTML phòng')

  // 3. Mã sai ⇒ 404 có link về /join
  const notFound = await fetch(`${BASE}/r/000000`)
  const nfHtml = await notFound.text()
  assert(notFound.status === 404, 'mã không tồn tại ⇒ 404')
  assert(nfHtml.includes('/join'), 'trang lỗi có link về /join')

  // 3b. /replay mã sai + URL lạ ⇒ 404 TOÀN CỤC tiếng Việt có đường về.
  // Trước 2026-12-15 hai nhánh này rơi về trang mặc định của Next
  // ("This page could not be found.") — không tiếng Việt, không link nào.
  for (const path of ['/replay/000000', '/khong-ton-tai']) {
    const res = await fetch(`${BASE}${path}`)
    const body = await res.text()
    assert(res.status === 404, `${path} ⇒ 404`, String(res.status))
    assert(body.includes('Không tìm thấy trang'), `${path} 404 tiếng Việt`)
    assert(!/could not be found/i.test(body), `${path} không còn câu mặc định của Next`)
    assert(body.includes('/new-room'), `${path} 404 có link tạo phòng`)
    assert(/name="robots" content="noindex"/.test(body), `${path} 404 có robots noindex`)
  }

  // 4. Leaderboard tuần
  const lb = await (await fetch(`${BASE}/leaderboard`, { headers: { cookie: a.cookie } })).text()
  assert(lb.includes('Xếp hạng tuần'), 'leaderboard render')
  assert(/#<!-- -->1/.test(lb) || /#1/.test(lb), 'leaderboard có rank #1')
  assert(lb.includes('Ván với AI không tính'), 'leaderboard ghi chú ván AI không tính')
  const uuidPattern = /[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i
  assert(!uuidPattern.test(lb), 'leaderboard KHÔNG lộ UUID')

  // 5. History
  const hist = await (await fetch(`${BASE}/history`, { headers: { cookie: a.cookie } })).text()
  assert(hist.includes('Lịch sử'), '/history render')

  // 6. Privacy — SSR tĩnh, mô tả đúng cookie/ads/xoá dữ liệu, không UUID.
  const privacy = await (await fetch(`${BASE}/privacy`)).text()
  assert(privacy.includes('Quyền riêng tư'), '/privacy render')
  assert(privacy.includes('caroduo_pid'), '/privacy nêu rõ cookie ẩn danh')
  assert(privacy.includes('Không bán dữ liệu'), '/privacy cam kết không bán dữ liệu')
  assert(privacy.includes('dưới 18 tuổi'), '/privacy nêu chính sách người chưa thành niên')
  assert(privacy.includes('caroduo_music'), '/privacy công bố khoá localStorage của nhạc nền')
  assert(!uuidPattern.test(privacy), '/privacy KHÔNG lộ UUID')

  // 7. Trang hướng dẫn — SSR đủ nội dung, có số liệu đúng, không lộ UUID.
  // Người mới vào từ link mời cần đọc được hướng dẫn mà KHÔNG chạy JS.
  const guide = await (await fetch(`${BASE}/how-to-play`)).text()
  assert(guide.includes('Cách chơi caro trên CaroDuo'), '/how-to-play render tiêu đề')
  assert(guide.includes('chạm 2 lần'), '/how-to-play nói rõ chạm 2 lần trên điện thoại')
  assert(guide.includes('1,5 giây'), '/how-to-play nêu đúng ngưỡng double-tap')
  assert(guide.includes('15 giây'), '/how-to-play nêu đúng thời gian chờ ghép')
  assert(guide.includes('60 giây'), '/how-to-play nêu đúng grace đối thủ rớt')
  assert(guide.includes('chặn hai đầu') || guide.includes('cả hai đầu'), '/how-to-play giải thích luật chặn 2 đầu')
  assert(guide.includes('id="moves"') && guide.includes('id="win"'), '/how-to-play có anchor để chia sẻ')
  assert(guide.includes('"@type":"HowTo"'), '/how-to-play có JSON-LD HowTo')
  assert(guide.includes('"@type":"FAQPage"'), '/how-to-play có JSON-LD FAQPage')
  assert(!uuidPattern.test(guide), '/how-to-play KHÔNG lộ UUID')

  // 8. Trang chủ và trang luật phải dẫn tới hướng dẫn — nếu không thì không ai tìm thấy.
  assert(home.includes('/how-to-play'), 'trang chủ có link Cách chơi')
  const rulesPage = await (await fetch(`${BASE}/rules`)).text()
  assert(rulesPage.includes('/how-to-play'), '/rules dẫn tới trang hướng dẫn')

  console.log(`\n${pass} pass / ${fail} fail`)
  if (fail > 0) process.exit(1)
}

main().catch((e) => {
  console.error('\nE2E CRASH:', e.message)
  process.exit(1)
})
