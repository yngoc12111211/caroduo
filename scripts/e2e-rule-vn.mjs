#!/usr/bin/env node
/**
 * e2e-rule-vn.mjs — luật VN "chặn 2 đầu" qua HTTP thật (R2, F-01/F-17).
 *
 *   node scripts/e2e-rule-vn.mjs http://localhost:3000
 *
 * Cùng một thế cờ `C8 O + D8..H8 X + I8 O` (5 quân Đen bị Trắng chặn 2 đầu)
 * chơi trong 2 phòng: VN phải TIẾP TỤC, Free-style phải THẮNG. Đây là điểm
 * khác biệt #1 của sản phẩm — unit test đã phủ, nhưng E2E chứng minh route,
 * repo và engine cùng thống nhất một bảng quyết định.
 */
const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')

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

async function playBlockedFive(ruleSet) {
  const a = await session()
  const b = await session()
  const created = await fetch(`${BASE}/api/rooms`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: a.cookie },
    body: JSON.stringify({ mode: 'correspondence', ruleSet, opening: 'none', boardSize: 15 }),
  })
  const { code } = await created.json()
  if (!code) throw new Error(`tạo phòng thất bại: ${created.status}`)
  const seat = await fetch(`${BASE}/api/rooms/${code}/seat`, {
    method: 'POST', headers: { cookie: b.cookie },
  })
  if (!seat.ok) throw new Error(`seat thất bại: ${seat.status}`)

  // D8..H8 = Đen; C8, I8 = Trắng (chặn 2 đầu). Filler ở hàng 1 để đủ lượt.
  const moves = [
    [3, 7], [2, 7], [4, 7], [8, 7], [5, 7],
    [0, 0], [6, 7], [1, 0], [7, 7],
  ]
  let expected = 0
  let last = null
  for (const [col, row] of moves) {
    for (const p of [a, b]) {
      const res = await fetch(`${BASE}/api/rooms/${code}/moves`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: p.cookie },
        body: JSON.stringify({ col, row, expectedMoveCount: expected }),
      })
      const json = await res.json()
      if (res.status === 200) {
        expected = json.moveNumber
        last = json
        break
      }
      if (json.reason !== 'not_your_turn') {
        throw new Error(`nước (${col},${row}) bị từ chối: ${res.status} ${JSON.stringify(json)}`)
      }
    }
    if (last?.status !== 'playing') break
  }
  return { code, moveCount: expected, last, a, b }
}

async function main() {
  console.log(`E2E luật VN trên ${BASE}\n`)
  const vn = await playBlockedFive('vn')
  const free = await playBlockedFive('freestyle')

  assert(vn.moveCount === 9, 'VN đi đủ 9 nước (không thắng sớm)', `moveCount=${vn.moveCount}`)
  assert(vn.last?.status === 'playing', 'VN: 5 bị chặn 2 đầu ⇒ vẫn playing', `status=${vn.last?.status}`)
  assert(vn.last?.outcome !== 'win', 'VN: outcome KHÔNG phải win', `outcome=${vn.last?.outcome}`)

  assert(free.moveCount === 9, 'Free-style đi đủ 9 nước', `moveCount=${free.moveCount}`)
  assert(free.last?.status === 'black_win', 'Free-style: cùng thế cờ ⇒ Đen thắng', `status=${free.last?.status}`)
  assert(free.last?.outcome === 'win', 'Free-style: outcome = win')

  // VN chưa kết thúc ⇒ đi tiếp nước thứ 10 thành công. Sau 9 nước là lượt
  // Đen (a) — thử cả 2 session như vòng lặp trên để không phụ thuộc màu.
  let next = null
  let nextJson = null
  for (const p of [vn.a, vn.b]) {
    const res = await fetch(`${BASE}/api/rooms/${vn.code}/moves`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: p.cookie },
      body: JSON.stringify({ col: 10, row: 10, expectedMoveCount: 9 }),
    })
    const json = await res.json()
    if (res.status === 200) {
      next = res
      nextJson = json
      break
    }
    if (json.reason !== 'not_your_turn') {
      throw new Error(`nước thứ 10 bị từ chối: ${res.status} ${JSON.stringify(json)}`)
    }
  }
  assert(next?.status === 200 && nextJson?.moveNumber === 10, 'VN: ván tiếp tục sau nước chặn 2 đầu')

  console.log(`\n${pass} pass / ${fail} fail`)
  if (fail > 0) process.exit(1)
}

main().catch((e) => {
  console.error('\nE2E CRASH:', e instanceof Error ? e.message : String(e))
  process.exit(1)
})
