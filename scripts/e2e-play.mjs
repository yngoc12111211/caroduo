#!/usr/bin/env node
/**
 * e2e-play.mjs — chơi thật một ván qua HTTP trên stack đang chạy.
 *
 *   node scripts/e2e-play.mjs https://localhost
 *
 * ── Vì sao cần script này ──────────────────────────────────────────────────
 * 1142 unit/integration test đều pass mà vẫn có bug: nước đi QUYẾT ĐỊNH trả
 * HTTP 500 dù DB đã ghi `black_win`. Không unit test nào bắt được vì mỗi tầng
 * đúng riêng lẻ — `viewFor` trả `finished` không kèm state, route coi đó là
 * lỗi. Chỉ chơi thật từ đầu đến cuối mới lộ ra.
 *
 * ── Cần gì ─────────────────────────────────────────────────────────────────
 * Stack đang chạy (`docker compose up -d`) + đã migrate. Script chỉ dùng
 * `fetch` của Node 22, không dependency, không đụng DB trực tiếp.
 *
 * ── Cert tự ký ở local ─────────────────────────────────────────────────────
 * Caddy dev dùng `tls internal`. Chạy với:
 *   NODE_TLS_REJECT_UNAUTHORIZED=0 node scripts/e2e-play.mjs https://localhost
 * Trên production (Let's Encrypt thật) KHÔNG cần biến đó.
 */

const BASE = (process.argv[2] ?? 'https://localhost').replace(/\/$/, '')

let pass = 0
let fail = 0

function assert(cond, name, detail = '') {
  if (cond) {
    pass += 1
    console.log(`✓ ${name}${detail ? ` — ${detail}` : ''}`)
  } else {
    fail += 1
    console.log(`✗ ${name}${detail ? ` — ${detail}` : ''}`)
  }
  return cond
}

/** Một người chơi = một cookie jar riêng. */
class Player {
  constructor(label) {
    this.label = label
    this.cookie = null
    this.id = null
  }

  async call(method, path, body) {
    const headers = { accept: 'application/json' }
    if (this.cookie !== null) headers.cookie = this.cookie
    if (body !== undefined) headers['content-type'] = 'application/json'
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    for (const raw of res.headers.getSetCookie?.() ?? []) {
      const pair = raw.split(';')[0]
      if (pair.startsWith('caroduo_pid=')) this.cookie = pair
    }
    let json = null
    try {
      json = await res.json()
    } catch {
      json = null
    }
    return { status: res.status, json }
  }

  async start() {
    const r = await this.call('GET', '/api/session')
    assert(r.status === 200 && typeof r.json?.playerId === 'string', `${this.label}: có danh tính ẩn danh`, `HTTP ${r.status}`)
    assert(this.cookie !== null, `${this.label}: nhận cookie caroduo_pid`)
    this.id = r.json?.playerId ?? null
    return this
  }
}

/** Đi một nước: thử từng người cho tới khi đúng lượt. */
async function playMove(players, code, expectedMoveCount, col, row) {
  let last = null
  for (const p of players) {
    const r = await p.call('POST', `/api/rooms/${code}/moves`, { col, row, expectedMoveCount })
    if (r.status === 200) return { by: p, res: r }
    last = { by: p, res: r }
    if ((r.json?.reason ?? r.json?.error) !== 'not_your_turn') {
      throw new Error(`nước (${col},${row}) bị ${p.label} từ chối: ${r.status} ${JSON.stringify(r.json)}`)
    }
  }
  throw new Error(`không ai đi được (${col},${row}): ${JSON.stringify(last?.res?.json)}`)
}

async function main() {
  console.log(`E2E trên ${BASE}\n`)

  const a = await new Player('Người A').start()
  const b = await new Player('Người B').start()
  assert(a.id !== b.id, 'hai người có ID khác nhau')

  // ---------- 1. Tạo phòng correspondence, luật VN ----------
  const created = await a.call('POST', '/api/rooms', {
    mode: 'correspondence',
    ruleSet: 'vn',
    opening: 'none',
    boardSize: 15,
  })
  const code = created.json?.code
  assert(created.status === 200 && typeof code === 'string', 'tạo phòng correspondence', `code=${code}`)
  if (!code) throw new Error('không có mã phòng')

  /**
   * Hồi quy 2026-12-04: response `POST /api/rooms` từng trả `roomId` — UUID nội
   * bộ của phòng. Không client nào dùng, nhưng nó đi thẳng ra JSON công khai,
   * vi phạm bất biến "không rò UUID" và cho phép đối chiếu phòng giữa các lần
   * tạo (theo dõi người chơi). `gameId` được phép; `roomId` thì KHÔNG.
   */
  assert(
    !Object.prototype.hasOwnProperty.call(created.json ?? {}, 'roomId'),
    'POST /api/rooms KHÔNG trả roomId',
    Object.keys(created.json ?? {}).join(','),
  )
  assert(
    !/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(JSON.stringify(created.json)),
    'POST /api/rooms không chứa chuỗi dạng UUID',
    JSON.stringify(created.json),
  )

  // ---------- 2. Vào ghế (idempotent) ----------
  const seat = await b.call('POST', `/api/rooms/${code}/seat`)
  assert(seat.status === 200, 'người B nhận ghế', `HTTP ${seat.status}`)
  const seatAgain = await b.call('POST', `/api/rooms/${code}/seat`)
  assert(seatAgain.status === 200, 'vào ghế lần 2 idempotent (refresh trang)', `HTTP ${seatAgain.status}`)
  assert(seatAgain.json?.gameId === seat.json?.gameId, 'không tạo ván thứ 2')

  // ---------- 3. State ban đầu ----------
  const s0 = await a.call('GET', `/api/rooms/${code}/state`)
  assert(s0.json?.status === 'playing', 'ván đã bắt đầu', `status=${s0.json?.status}`)
  assert(s0.json?.state?.moves?.length === 0, 'bàn trống, 0 nước')
  assert(s0.json?.state?.turn === 'black', 'Đen đi trước')

  // ---------- 4. Đi 9 nước, Đen thành hàng 5 ----------
  const blackCells = [[3, 7], [4, 7], [5, 7], [6, 7], [7, 7]]
  const whiteCells = [[0, 0], [2, 0], [4, 0], [6, 0]]
  const players = [a, b]

  let moveCount = 0
  let lastResult = null
  for (let i = 0; i < 9; i += 1) {
    const isBlackTurn = i % 2 === 0
    const [col, row] = isBlackTurn ? blackCells[Math.floor(i / 2)] : whiteCells[Math.floor(i / 2)]
    const { res } = await playMove(players, code, moveCount, col, row)
    moveCount = res.json.moveNumber
    lastResult = res.json
    if (res.json.status !== 'playing') break
  }

  assert(moveCount === 9, 'đi đủ 9 nước', `moveCount=${moveCount}`)
  assert(lastResult?.status === 'black_win', 'Đen thắng sau 5 quân liền', `status=${lastResult?.status}`)
  assert(lastResult?.outcome === 'win', 'outcome = win')
  // Hồi quy bug thật: nếu route trả 500 thì playMove đã ném từ trước.
  assert(
    lastResult?.state?.moves?.length === 9,
    'nước quyết định trả state cuối (không phải 500)',
    `moves=${lastResult?.state?.moves?.length ?? 'undefined'}`,
  )
  assert(lastResult?.state?.status === 'black_win', 'state cuối báo black_win')

  // ---------- 5. Không đi tiếp được ----------
  const after = await a.call('POST', `/api/rooms/${code}/moves`, { col: 10, row: 10, expectedMoveCount: moveCount })
  assert(after.status === 409, 'ván kết thúc thì chặn đi tiếp', `HTTP ${after.status}`)

  // ---------- 6. Poll sau ván vẫn thấy bàn cuối ----------
  const s1 = await a.call('GET', `/api/rooms/${code}/state`)
  assert(s1.json?.status === 'finished', 'state báo finished')
  assert(s1.json?.state?.moves?.length === 9, 'state sau ván trả bàn cuối cho đối thủ poll')

  // ---------- 7. Trang kết quả + replay ----------
  const rPage = await fetch(`${BASE}/r/${code}`, { headers: { cookie: a.cookie } })
  const rHtml = await rPage.text()
  assert(rPage.status === 200, '/r/<code> trả 200', `HTTP ${rPage.status}`)
  assert(/Xem lại/i.test(rHtml), '/r/<code> có link xem lại')
  // Sau ván, trang phải hiện BÀN CUỐI + kết quả, không chỉ một banner trống.
  assert(/Bạn thắng|Bạn thua|Đen thắng|Trắng thắng|hòa/i.test(rHtml), '/r/<code> hiện kết quả ván', rHtml.match(/Bạn thắng|Bạn thua|Đen thắng|Trắng thắng|hòa/i)?.[0] ?? 'không thấy')
  assert(/Bàn cuối phòng/.test(rHtml), '/r/<code> render bàn cuối (không phải banner trơn)')
  assert(!rHtml.includes(a.id) && !rHtml.includes(b.id), 'không lộ UUID người chơi trong HTML')

  const replay = await fetch(`${BASE}/replay/${code}`, { headers: { cookie: a.cookie } })
  const replayHtml = await replay.text()
  assert(replay.status === 200, '/replay/<code> trả 200', `HTTP ${replay.status}`)
  assert(replayHtml.includes('noindex'), '/replay/<code> có noindex')
  const atLast = await fetch(`${BASE}/replay/${code}?move=9`, { headers: { cookie: a.cookie } })
  assert(atLast.status === 200, '/replay/<code>?move=9 trả 200')

  // ---------- 8. Người ngoài ----------
  const c = await new Player('Người C').start()
  const cState = await c.call('GET', `/api/rooms/${code}/state`)
  assert(cState.status === 200, 'người ngoài xem được trạng thái (công khai)')
  const cMove = await c.call('POST', `/api/rooms/${code}/moves`, { col: 12, row: 12, expectedMoveCount: 9 })
  assert(cMove.status === 409 || cMove.status === 403, 'người ngoài không đi được quân', `HTTP ${cMove.status}`)

  // ---------- 9. Lịch sử ----------
  const hist = await fetch(`${BASE}/history`, { headers: { cookie: a.cookie } })
  const histHtml = await hist.text()
  assert(hist.status === 200, '/history trả 200')
  assert(histHtml.includes(code), '/history có ván vừa chơi')

  console.log(`\n${pass} pass / ${fail} fail`)
  console.log(`Mã phòng: ${code}`)
  if (fail > 0) process.exit(1)
}

main().catch((err) => {
  console.error('\nE2E CRASH:', err instanceof Error ? err.message : String(err))
  process.exit(1)
})
