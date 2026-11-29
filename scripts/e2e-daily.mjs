#!/usr/bin/env node
/**
 * e2e-daily.mjs — bài caro mỗi ngày + streak qua HTTP thật (P1).
 *
 *   node scripts/e2e-daily.mjs https://localhost
 *
 * Không gửi `day` từ client; server tự lấy todayUtc(). Kiểm:
 *   - API progress trả bàn public, KHÔNG lộ solution/moveLog.
 *   - nộp nước sai ⇒ 400, streak vẫn 0.
 *   - nộp nước đúng ⇒ solved, streak 1; nộp lại ⇒ vẫn 1 (idempotent).
 *   - không lộ UUID trong response.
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
  console.log(`E2E daily puzzle trên ${BASE}\n`)
  const a = await session()

  const before = await (await fetch(`${BASE}/api/daily/puzzle`, { headers: { cookie: a.cookie } })).json()
  assert(before.puzzle?.boardSize === 15, 'progress trả bàn 15×15')
  assert(before.puzzle?.board?.length === 15, 'progress trả board hợp lệ')
  assert(before.solved === false && before.currentStreak === 0, 'player mới chưa solved, streak 0')
  const raw = JSON.stringify(before)
  assert(!/solution|moveLog/.test(raw), 'progress KHÔNG lộ solution/moveLog')
  assert(!raw.includes(a.id), 'progress KHÔNG lộ UUID')

  const wrong = await fetch(`${BASE}/api/daily/solve`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: a.cookie },
    body: JSON.stringify({ move: 'A01' }),
  })
  const wrongJson = await wrong.json()
  assert(wrong.status === 400 && wrongJson.error === 'wrong_move', 'nước sai ⇒ 400 wrong_move')
  assert(wrongJson.view?.currentStreak === 0 && wrongJson.view?.solved === false,
    'nước sai KHÔNG tăng streak')

  // Lấy lời giải từ module shared (server-side, trong script E2E) — KHÔNG gửi xuống client.
  const mod = await import('../dist/shared/daily-puzzle.js')
  const { puzzleForDay, todayUtc } = mod.puzzleForDay ? mod : mod.default
  const solution = puzzleForDay(todayUtc()).solution
  const solve = async () => fetch(`${BASE}/api/daily/solve`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: a.cookie },
    body: JSON.stringify({ move: solution }),
  })

  const first = await solve()
  const firstJson = await first.json()
  assert(first.status === 200 && firstJson.solved === true, 'nước đúng ⇒ solved')
  assert(firstJson.currentStreak === 1 && firstJson.totalSolves === 1, 'streak 1 sau lần giải đầu')
  assert(!JSON.stringify(firstJson).includes(a.id), 'solve KHÔNG lộ UUID')

  const again = await solve()
  const againJson = await again.json()
  assert(again.status === 200 && againJson.currentStreak === 1 && againJson.totalSolves === 1,
    'solve lại cùng ngày ⇒ idempotent')

  const after = await (await fetch(`${BASE}/api/daily/puzzle`, { headers: { cookie: a.cookie } })).json()
  assert(after.solved === true && after.currentStreak === 1, 'progress sau solve đúng')

  console.log(`\n${pass} pass / ${fail} fail`)
  if (fail > 0) process.exit(1)
}

main().catch((e) => {
  console.error('\nE2E CRASH:', e.message)
  process.exit(1)
})
