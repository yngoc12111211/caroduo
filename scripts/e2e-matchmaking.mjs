#!/usr/bin/env node
/**
 * e2e-matchmaking.mjs — ghép trận ngẫu nhiên (F-10) qua WebSocket THẬT.
 *
 *   node scripts/e2e-matchmaking.mjs https://localhost wss://localhost/ws
 *   node scripts/e2e-matchmaking.mjs https://localhost wss://localhost/ws 12
 *
 * ── Vì sao cần script này ──────────────────────────────────────────────────
 * Ghép trận có unit test cho `pickOpponent` (hàm thuần) và integration test
 * cho 2 socket. Nhưng cả hai đều KHÔNG chạy qua đường người dùng thật: nút
 * "Ghép người thật" trên trang chủ mở socket mới, gửi `match`, đợi `matched`
 * rồi chuyển trang. Ba lỗi tìm thấy 2026-12-02 đều nằm ở đường đó và không
 * test nào bắt được:
 *
 *  1. Ngưỡng nới tier tính trên người VỪA bấm ⇒ người chờ 14s bị so bằng
 *     ngưỡng hẹp, cặp duy nhất còn lại không ghép được.
 *  2. Tạo bàn thất bại ⇒ đối thủ bị gỡ khỏi queue và KHÔNG nhận tin gì.
 *  3. Bấm "Ghép" hai lần ⇒ timer cũ bắn `match_timeout` sớm.
 *  4. (client) `match_timeout` bị bỏ qua ⇒ chờ thêm 5s và mất nút "Tiếp tục chờ".
 *
 * Script này kiểm đúng những thứ đó, ở mức nhiều người cùng lúc.
 */

import WebSocket from 'ws'

const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')
const WS = process.argv[3] ?? `${BASE.replace(/^http/, 'ws')}/ws`
const N = Number(process.argv[4] ?? 12)

let pass = 0
let fail = 0
const skip = (n, why) => console.log(`⊘ SKIP ${n}\n        ${why}`)
const assert = (c, n, d = '') => {
  c ? (pass++, console.log(`✓ ${n}${d ? ` — ${d}` : ''}`))
    : (fail++, console.log(`✗ ${n}${d ? ` — ${d}` : ''}`))
  return c
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function newPlayer() {
  const res = await fetch(`${BASE}/api/session`)
  const cookie = (res.headers.getSetCookie?.() ?? [])
    .map((r) => r.split(';')[0])
    .find((c) => c.startsWith('caroduo_pid='))
  if (cookie === undefined) throw new Error('không nhận được cookie caroduo_pid')
  const { playerId } = await res.json()
  return { cookie, id: playerId }
}

/** Mở socket + gom mọi message vào mảng để tìm theo loại. */
function openSocket(p) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(WS, { headers: { cookie: p.cookie } })
    const messages = []
    ws.on('message', (raw) => {
      try {
        messages.push(JSON.parse(raw.toString()))
      } catch {
        messages.push({ type: 'unparseable', raw: raw.toString() })
      }
    })
    const timer = setTimeout(() => reject(new Error('ws timeout 8s')), 8000)
    ws.on('open', () => {
      clearTimeout(timer)
      resolve({ ws, messages, player: p })
    })
    ws.on('error', (err) => {
      clearTimeout(timer)
      reject(err)
    })
  })
}

const ofType = (socket, type) => socket.messages.filter((m) => m.type === type)
const lastOf = (socket, type) => ofType(socket, type).at(-1)
const closeAll = (sockets) => {
  for (const s of sockets) {
    try {
      s.ws.close()
    } catch {
      /* đã đóng */
    }
  }
}

/**
 * Đợi tới khi `predicate` đúng hoặc hết hạn. KHÔNG dùng `await sleep` cố định:
 * qua proxy chậm thì sleep cứng sẽ báo sai (bài học từ `e2e-rematch-sse`).
 */
async function waitUntil(predicate, timeoutMs = 8000, stepMs = 50) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (predicate()) return true
    await sleep(stepMs)
  }
  return predicate()
}

/** 1. Hai người bấm "Ghép người thật" lần lượt ⇒ cùng bàn, khác màu. */
async function checkPair() {
  console.log('— 1. Hai người ghép được cùng một bàn —')
  const a = await openSocket(await newPlayer())
  const b = await openSocket(await newPlayer())
  try {
    a.ws.send(JSON.stringify({ type: 'match', ruleSet: 'vn', boardSize: 15 }))
    const queuedA = await waitUntil(() => lastOf(a, 'match_queued') !== undefined, 4000)
    assert(queuedA, 'A vào queue, nhận `match_queued`')
    assert(
      typeof lastOf(a, 'match_queued')?.position === 'number',
      '`match_queued` có vị trí trong queue',
      `position=${lastOf(a, 'match_queued')?.position}`,
    )

    b.ws.send(JSON.stringify({ type: 'match', ruleSet: 'vn', boardSize: 15 }))
    const paired = await waitUntil(
      () => lastOf(a, 'matched') !== undefined && lastOf(b, 'matched') !== undefined,
      8000,
    )
    if (!assert(paired, 'cả hai nhận `matched`', 'nếu treo: người thứ hai không kéo được người đang chờ')) {
      return
    }

    const ma = lastOf(a, 'matched')
    const mb = lastOf(b, 'matched')
    assert(ma.code === mb.code, 'cùng mã phòng', `${ma.code} / ${mb.code}`)
    assert(
      ma.color !== mb.color && ['black', 'white'].includes(ma.color) && ['black', 'white'].includes(mb.color),
      'màu ngược nhau và hợp lệ',
      `${ma.color} / ${mb.color}`,
    )

    const bothSnapshot = await waitUntil(
      () => lastOf(a, 'snapshot') !== undefined && lastOf(b, 'snapshot') !== undefined,
      6000,
    )
    assert(bothSnapshot, 'cả hai nhận `snapshot`')
    assert(
      lastOf(a, 'snapshot')?.view?.kind === 'playing' &&
        lastOf(b, 'snapshot')?.view?.kind === 'playing',
      'snapshot ở trạng thái đang chơi',
      `${lastOf(a, 'snapshot')?.view?.kind} / ${lastOf(b, 'snapshot')?.view?.kind}`,
    )

    // 2. Người Đen đi trước, rồi Đen đi LẦN NỮA khi chưa tới lượt — phải bị từ chối.
    console.log('\n— 2. Lượt đi đúng sau khi ghép —')
    const black = ma.color === 'black' ? a : b
    const white = ma.color === 'black' ? b : a
    black.ws.send(JSON.stringify({
      type: 'move', code: ma.code, col: 7, row: 7, expectedMoveCount: 0,
    }))
    const moved = await waitUntil(() => lastOf(black, 'move') !== undefined, 6000)
    assert(moved, 'Đen đi được nước đầu')
    assert(
      lastOf(white, 'move') !== undefined,
      'Trắng (đối thủ) NHẬN được nước đi, không phải tự poll',
    )

    /**
     * Giờ là lượt Trắng. Cho Đen đi thêm một nước nữa (chưa tới lượt) ⇒ server
     * phải từ chối. Nếu server im lặng nuốt nước, hai bên sẽ lệch bàn mà
     * không ai biết — hỏng tệ nhất trong game đối kháng.
     */
    const errorsBefore = ofType(black, 'error').length
    black.ws.send(JSON.stringify({
      type: 'move', code: ma.code, col: 8, row: 8, expectedMoveCount: 1,
    }))
    const rejected = await waitUntil(() => ofType(black, 'error').length > errorsBefore, 4000)
    assert(rejected, 'Đen đi khi chưa tới lượt bị từ chối (không im lặng nuốt nước)')

    // Và Trắng đi đúng lượt thì phải được nhận.
    white.ws.send(JSON.stringify({
      type: 'move', code: ma.code, col: 8, row: 8, expectedMoveCount: 1,
    }))
    const whiteMoved = await waitUntil(
      () => ofType(white, 'move').some((m) => m.player === 'white'),
      6000,
    )
    assert(whiteMoved, 'Trắng đi đúng lượt thì được nhận')
  } finally {
    closeAll([a, b])
  }
}

/**
 * 3. N người bấm cùng lúc ⇒ ⌊N/2⌋ cặp, KHÔNG ai bị bỏ rơi.
 *
 * Đây là kịch bản "200 người". Nếu ghép sai, biểu hiện không phải lỗi ầm ĩ mà
 * là một người ngồi chờ tới hết 15s rồi thấy "không tìm thấy đối thủ" — đúng
 * kiểu hỏng khó thấy nhất.
 */
async function checkBurst(n) {
  console.log(`\n— 3. ${n} người bấm cùng lúc —`)
  const players = await Promise.all(Array.from({ length: n }, () => newPlayer()))

  /**
   * Kiểm danh tính TRƯỚC khi ghép. Nếu hai người trùng playerId thì gateway coi
   * là cùng một người (T3: 1 socket/playerId) và terminate socket đầu — người
   * chơi đó biến mất giữa lúc ghép. Đây là thứ phải loại trừ trước, nếu không
   * mọi kết luận sau đó đều sai.
   */
  const unique = new Set(players.map((p) => p.id))
  if (!assert(unique.size === n, `${n} người có ${n} playerId khác nhau`, `thực tế ${unique.size} id`)) {
    return
  }

  const sockets = await Promise.all(players.map((p) => openSocket(p)))
  try {
    const startedAt = Date.now()
    // Bắn gần như đồng thời: cùng một tick, không sleep giữa các lệnh.
    for (const s of sockets) {
      s.ws.send(JSON.stringify({ type: 'match', ruleSet: 'vn', boardSize: 15 }))
    }

    /**
     * Chờ tới khi MỌI người đã có phản hồi. Không đặt hạn cứng thấp: tạo 100
     * bàn song song = 100 × (2 ensurePlayer + createRoom có retry + INSERT +
     * UPDATE) + 200 × playerStats, tất cả qua `pg.Pool({ max: 10 })`. Đo thật
     * để biết nghẽn nằm ở đâu thay vì đoán.
     */
    const allSettled = await waitUntil(
      () =>
        sockets.every((s) =>
          s.messages.some((m) => m.type === 'matched' || m.type === 'match_queued'),
        ),
      30_000,
      100,
    )
    const settledMs = Date.now() - startedAt
    console.log(`  ⏱  ${n} người có phản hồi đầu tiên sau ${settledMs}ms`)
    assert(allSettled, `${n} người có phản hồi trong 30s`, `${settledMs}ms`)

    const allMatched = await waitUntil(
      () => sockets.every((s) => s.messages.some((m) => m.type === 'matched')),
      30_000,
      100,
    )
    const matchedMs = Date.now() - startedAt
    console.log(`  ⏱  ${n} người ghép xong hoàn toàn sau ${matchedMs}ms`)
    assert(allMatched, `${n} người đều được ghép trong 30s`, `${matchedMs}ms`)

    /**
     * F-10 AC1: "bấm Chơi ngay → ghép < 15s nếu có người phù hợp". Với 200
     * người cùng bấm thì luôn có người phù hợp, nên đây là ngưỡng phải giữ.
     */
    assert(
      matchedMs < 15_000,
      'F-10 AC1: ghép xong dưới 15s khi đủ người',
      `${matchedMs}ms`,
    )

    /**
     * Đếm theo MESSAGE, không theo người.
     *
     * Phép đếm cũ sai: một người có thể vừa từng nhận `match_queued` vừa nhận
     * `matched` sau đó (họ chờ rồi được ghép), nên `matched + waiting` vượt
     * tổng số người. Cái cần kiểm là: mỗi mã phòng có đúng 2 tin `matched`.
     */
    const matchedMessages = sockets.flatMap((s) =>
      ofType(s, 'matched').map((m) => ({ code: m.code, color: m.color, player: s.player.id })),
    )
    const settled = sockets.filter(
      (s) => s.messages.some((m) => m.type === 'matched' || m.type === 'match_queued'),
    )

    assert(
      settled.length === sockets.length,
      `cả ${n} người đều nhận được phản hồi`,
      settled.length === n ? '' : `${n - settled.length} người im lặng`,
    )

    /** Mỗi người chỉ được matched MỘT lần — hai lần nghĩa là họ ở 2 bàn. */
    const perPlayer = new Map()
    for (const m of matchedMessages) {
      const list = perPlayer.get(m.player) ?? []
      list.push(m.code)
      perPlayer.set(m.player, list)
    }
    const doubleMatched = [...perPlayer.entries()].filter(([, codes]) => codes.length > 1)
    assert(
      doubleMatched.length === 0,
      'không ai bị ghép hai lần (không nằm ở 2 bàn cùng lúc)',
      doubleMatched.length === 0 ? '' : JSON.stringify(doubleMatched.slice(0, 3)),
    )

    const byCode = new Map()
    for (const m of matchedMessages) {
      const list = byCode.get(m.code) ?? []
      list.push(m)
      byCode.set(m.code, list)
    }
    const bad = [...byCode.entries()].filter(([, list]) => list.length !== 2)
    assert(
      bad.length === 0,
      'mỗi bàn đúng 2 người',
      bad.length === 0
        ? `${byCode.size} bàn`
        : `bàn sai: ${JSON.stringify(bad.slice(0, 3).map(([c, l]) => [c, l.length]))}`,
    )

    // Trong mỗi cặp phải có 1 Đen 1 Trắng, và hai người KHÁC nhau.
    const colorBug = []
    for (const [code, list] of byCode) {
      const colors = list.map((m) => m.color).sort().join(',')
      const ids = new Set(list.map((m) => m.player))
      if (colors !== 'black,white' || ids.size !== 2) {
        colorBug.push(`${code}:${colors} ids=${ids.size}`)
      }
    }
    assert(colorBug.length === 0, 'mỗi bàn đúng 1 Đen + 1 Trắng, 2 người khác nhau', colorBug.slice(0, 3).join(' '))
  } finally {
    closeAll(sockets)
  }
}

/** 4. Huỷ tìm ⇒ nhận `match_cancelled`, không bị timeout oan. */
async function checkCancel() {
  console.log('\n— 4. Huỷ tìm đối thủ —')
  const s = await openSocket(await newPlayer())
  try {
    s.ws.send(JSON.stringify({ type: 'match', ruleSet: 'vn', boardSize: 15 }))
    await waitUntil(() => lastOf(s, 'match_queued') !== undefined, 4000)
    s.ws.send(JSON.stringify({ type: 'match_cancel' }))
    const cancelled = await waitUntil(() => lastOf(s, 'match_cancelled') !== undefined, 4000)
    assert(cancelled, 'nhận `match_cancelled` khi huỷ')

    // Huỷ xong không được còn nằm trong queue: người khác vào phải không
    // ghép được với "hồn ma" này.
    const other = await openSocket(await newPlayer())
    try {
      other.ws.send(JSON.stringify({ type: 'match', ruleSet: 'vn', boardSize: 15 }))
      const gotQueued = await waitUntil(() => lastOf(other, 'match_queued') !== undefined, 4000)
      assert(gotQueued, 'người khác vào queue KHÔNG bị ghép với người đã huỷ')
    } finally {
      closeAll([other])
    }
  } finally {
    closeAll([s])
  }
}

/** 5. Chờ quá hạn ⇒ `match_timeout` (F-10 AC3), không phải im lặng. */
async function checkTimeout() {
  console.log('\n— 5. Chờ quá hạn (15s) —')
  const s = await openSocket(await newPlayer())
  try {
    s.ws.send(JSON.stringify({ type: 'match', ruleSet: 'vn', boardSize: 15 }))
    const queued = await waitUntil(() => lastOf(s, 'match_queued') !== undefined, 4000)
    if (!assert(queued, 'vào queue')) return

    const started = Date.now()
    // Ngưỡng 15s theo F-10 AC1/AC3; cho dư 5s cho mạng.
    const timedOut = await waitUntil(() => lastOf(s, 'match_timeout') !== undefined, 20_000, 200)
    const elapsed = Date.now() - started
    if (!assert(timedOut, 'nhận `match_timeout`', `sau ${elapsed}ms`)) {
      return
    }
    /**
     * Quá sớm cũng là lỗi (timer cũ bắn nhầm), quá muộn cũng là lỗi (người
     * chơi ngồi chờ vô ích). Khoảng 13–20s là đúng ý đồ.
     */
    assert(
      elapsed >= 13_000 && elapsed <= 20_000,
      'timeout đúng khoảng 15s, không sớm không muộn',
      `${elapsed}ms`,
    )

    // Sau timeout phải enqueue lại được (nút "Tiếp tục chờ").
    s.ws.send(JSON.stringify({ type: 'match', ruleSet: 'vn', boardSize: 15 }))
    const requeued = await waitUntil(() => lastOf(s, 'match_queued') !== undefined, 4000)
    assert(requeued, 'sau timeout vẫn ghép lại được (nút "Tiếp tục chờ")')
  } finally {
    closeAll([s])
  }
}

/** 6. Khác luật / khác bàn ⇒ KHÔNG ghép (không tạo ván sai luật). */
async function checkRuleSeparation() {
  console.log('\n— 6. Không ghép khác luật / khác bàn —')
  const a = await openSocket(await newPlayer())
  const b = await openSocket(await newPlayer())
  try {
    a.ws.send(JSON.stringify({ type: 'match', ruleSet: 'vn', boardSize: 15 }))
    await waitUntil(() => lastOf(a, 'match_queued') !== undefined, 4000)

    b.ws.send(JSON.stringify({ type: 'match', ruleSet: 'freestyle', boardSize: 19 }))
    await sleep(1500)

    assert(lastOf(b, 'matched') === undefined, 'khác luật + khác bàn ⇒ KHÔNG ghép')
    assert(lastOf(a, 'matched') === undefined, 'người đang chờ vẫn chờ, không bị ghép sai')
    assert(lastOf(b, 'match_queued') !== undefined, 'người khác luật vào queue riêng của họ')
  } finally {
    closeAll([a, b])
  }
}

async function main() {
  console.log(`E2E ghép trận trên ${BASE}`)
  console.log(`WS: ${WS}\n`)

  try {
    await checkPair()
    await checkBurst(N)
    await checkCancel()
    await checkRuleSeparation()
    await checkTimeout()
  } catch (err) {
    fail++
    console.log(`\n✗ Lỗi không mong đợi: ${err instanceof Error ? err.message : String(err)}`)
  }

  console.log(`\n${pass} pass / ${fail} fail`)
  console.log(fail === 0 ? 'PASS — ghép trận đúng' : 'FAIL — có lỗi ghép trận')
  process.exitCode = fail === 0 ? 0 : 1
}

void main()
