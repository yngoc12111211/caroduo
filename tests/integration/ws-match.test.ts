/**
 * Story 4-4 AC1/AC3/AC4 — E2E ghép trận WS thật + PGlite.
 * Timeout injectable 60ms để test nhanh; random/cđề generator injectable.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { WebSocket } from 'ws'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createGateway, type GatewayHandle } from '../../src/server/ws/gateway'
import { COOKIE_NAME, createSessionConfig, signPlayerId } from '../../src/server/session'
import type { ServerMessage } from '../../src/server/ws/protocol'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const CONFIG = createSessionConfig({
  NODE_ENV: 'test',
  COOKIE_HMAC_SECRET: 'dev-secret-at-least-32-bytes-long-caroduo-2026',
})
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const C = 'cccccccc-dddd-4eee-8fff-000000000000'

let ctx: TestDb
let gateway: GatewayHandle
let baseUrl: string
let codeSeq = 0

function connect(playerId: string): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(baseUrl, {
      headers: { Cookie: `${COOKIE_NAME}=${signPlayerId(CONFIG, playerId)}` },
    })
    ws.once('open', () => resolve(ws))
    ws.once('error', reject)
  })
}

function send(ws: WebSocket, payload: unknown): void {
  ws.send(JSON.stringify(payload))
}

function waitFor(ws: WebSocket, type: string, timeoutMs = 2000): Promise<ServerMessage> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.off('message', onMessage)
      reject(new Error(`không nhận ${type} trong ${timeoutMs}ms`))
    }, timeoutMs)
    function onMessage(data: Buffer) {
      const message = JSON.parse(data.toString()) as ServerMessage
      if (message.type !== type) return
      clearTimeout(timer)
      ws.off('message', onMessage)
      resolve(message)
    }
    ws.on('message', onMessage)
  })
}

/**
 * Đợi tin ĐẦU TIÊN thuộc một trong các loại cho trước.
 *
 * Dùng thay `waitFor` khi test cần khẳng định "có nhận được GÌ ĐÓ" mà không
 * quan tâm loại nào — đúng thứ cần kiểm khi chẩn đoán "bị bỏ rơi im lặng".
 * Trả `null` nếu hết hạn (không tin nào tới).
 */
function nextOf(
  ws: WebSocket,
  types: readonly string[],
  timeoutMs = 2000,
): Promise<ServerMessage | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      ws.off('message', onMessage)
      resolve(null)
    }, timeoutMs)
    function onMessage(data: Buffer) {
      let message: ServerMessage
      try {
        message = JSON.parse(data.toString()) as ServerMessage
      } catch {
        return
      }
      if (!types.includes(message.type)) return
      clearTimeout(timer)
      ws.off('message', onMessage)
      resolve(message)
    }
    ws.on('message', onMessage)
  })
}

async function close(ws: WebSocket | undefined): Promise<void> {
  if (ws === undefined || ws.readyState === WebSocket.CLOSED) return
  await new Promise<void>((resolve) => {
    ws.once('close', () => resolve())
    ws.close()
  })
}

async function startGateway(matchTimeoutMs = 60, overrides: Partial<Parameters<typeof createGateway>[0]> = {}) {
  gateway = await createGateway({
    db: ctx.db, config: CONFIG, port: 0, host: '127.0.0.1',
    matchTimeoutMs,
    randomInt: () => 1, // flip ⇒ black=playerB=B, white=playerA=A
    codeGenerator: () => ++codeSeq % 1_000_000,
    ...overrides,
  })
  const address = gateway.httpServer.address()
  if (address === null || typeof address === 'string') throw new Error('no address')
  baseUrl = `ws://127.0.0.1:${address.port}`
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, A)
  await ensurePlayer(ctx.db, B)
  codeSeq = 0
  await startGateway()
})

afterEach(async () => {
  await gateway.close()
  await ctx.close()
})

describe('AC1 — ghép 2 client', () => {
  it('cả hai nhận matched cùng code, A=white/B=black, snapshot playing', async () => {
    const a = await connect(A)
    const b = await connect(B)
    try {
      const queuedA = waitFor(a, 'match_queued')
      const started = Date.now()
      send(a, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      expect((await queuedA).type).toBe('match_queued')

      const matchedA = waitFor(a, 'matched')
      const matchedB = waitFor(b, 'matched')
      const snapshotA = waitFor(a, 'snapshot')
      const snapshotB = waitFor(b, 'snapshot')
      send(b, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      const [ma, mb] = await Promise.all([matchedA, matchedB])
      const elapsed = Date.now() - started
      expect(elapsed).toBeLessThan(15_000)
      if (ma.type !== 'matched' || mb.type !== 'matched') throw new Error('expected matched')
      expect(ma.code).toBe(mb.code)
      expect(ma.color).toBe('white')
      expect(mb.color).toBe('black')

      const [sa, sb] = await Promise.all([snapshotA, snapshotB])
      if (sa.type !== 'snapshot' || sb.type !== 'snapshot') throw new Error('expected snapshot')
      expect(sa.view.kind).toBe('playing')
      expect(sb.view.kind).toBe('playing')
      expect(sa.code).toBe(ma.code)
      // Ván PvP KHÔNG được gắn nhãn AI (ngược lại với ws-ai: `isAi=true`).
      if (sa.view.kind !== 'playing' || sb.view.kind !== 'playing') throw new Error('expected playing')
      expect(sa.view.isAi).toBe(false)
      expect(sb.view.isAi).toBe(false)
    } finally {
      await close(a)
      await close(b)
    }
  })
})

describe('AC3 — timeout', () => {
  it('1 client chờ ⇒ match_timeout, có thể enqueue lại', async () => {
    const a = await connect(A)
    try {
      const timeoutPromise = waitFor(a, 'match_timeout')
      send(a, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      expect((await timeoutPromise).type).toBe('match_timeout')

      const queuedAgain = waitFor(a, 'match_queued')
      send(a, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      expect((await queuedAgain).type).toBe('match_queued')
    } finally {
      await close(a)
    }
  })

  /**
   * ── LỖI 3 (sửa 2026-12-02) ───────────────────────────────────────────────
   * Bấm "Chơi ngay" 2 lần (mạng lag nên tưởng chưa ăn, hoặc bấm "Tiếp tục chờ"
   * sau khi đã queued) ⇒ nhánh enqueue chạy 2 lần. `matchQueue.add` đã tự ghi
   * đè entry cũ, nhưng `timeouts.set(playerId, timer)` ghi đè handle mà KHÔNG
   * clear timer cũ ⇒ timer thứ nhất vẫn sống và bắn `match_timeout` đúng theo
   * mốc ban đầu.
   *
   * Kịch bản thật: người chơi bấm 2 lần trong 1 giây đầu, chờ 15s, thấy
   * "không tìm thấy đối thủ" trong khi thực tế mới chờ 14s — và người ghép
   * được với họ (nếu có) lại bị báo timeout sai.
   */
  it('enqueue 2 lần không để timer cũ bắn match_timeout sớm', async () => {
    await gateway.close()
    await startGateway(600) // 600ms để test không phải chờ lâu
    const a = await connect(A)
    try {
      const first = waitFor(a, 'match_queued')
      send(a, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      await first

      // Bấm lại lần 2 sau 400ms ⇒ timer cũ (mốc 600ms) chỉ còn 200ms.
      await new Promise((resolve) => setTimeout(resolve, 400))
      const second = waitFor(a, 'match_queued')
      send(a, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      await second

      // Nếu timer cũ còn sống, `match_timeout` sẽ tới ở ~600ms (tức 200ms nữa).
      // Đúng thì phải chờ tới ~1000ms (600ms tính từ lần enqueue thứ 2).
      const early = await Promise.race([
        waitFor(a, 'match_timeout', 300).then(() => 'timeout-som').catch(() => 'ok'),
        new Promise<string>((resolve) => setTimeout(() => resolve('ok'), 320)),
      ])
      expect(early).toBe('ok')
    } finally {
      await close(a)
    }
  })

  it('match_cancel ⇒ match_cancelled, KHÔNG timeout', async () => {
    await gateway.close()
    await startGateway(60)
    const a = await connect(A)
    try {
      const queued = waitFor(a, 'match_queued')
      send(a, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      await queued
      const cancelled = waitFor(a, 'match_cancelled')
      send(a, { type: 'match_cancel' })
      expect((await cancelled).type).toBe('match_cancelled')
      const noTimeout = await Promise.race([
        waitFor(a, 'match_timeout', 120).then(() => 'timeout').catch(() => 'ok'),
        new Promise<string>((resolve) => setTimeout(() => resolve('ok'), 150)),
      ])
      expect(noTimeout).toBe('ok')
    } finally {
      await close(a)
    }
  })
})

/**
 * ── LỖI 2 (sửa 2026-12-02) ─────────────────────────────────────────────────
 * Ghép được nhưng `createMatchRoom` NÉM LỖI (DB đầy, mã phòng cạn, DB chập
 * chờn): khối catch chỉ gửi `error` cho người vừa bấm. Đối thủ đã bị
 * `takePair` GỠ KHỎI QUEUE từ trước ⇒ không còn trong queue, cũng không nhận
 * được tin gì. Họ ngồi chờ hết timeout rồi thấy "không tìm thấy đối thủ" —
 * dù thật ra đã tìm thấy.
 *
 * Với 200 người, đây là hỏng âm thầm tệ nhất: người dùng không biết vì sao.
 */
describe('tạo bàn thất bại không được bỏ rơi đối thủ', () => {
  it('khi INSERT game ném lỗi, CẢ HAI bên đều được thông báo', async () => {
    await gateway.close()

    // DB bọc: ném lỗi đúng một lần ở INSERT INTO games (bước tạo ván).
    // Đây là mô phỏng trung thực nhất "ghép xong nhưng tạo bàn hỏng".
    let thrown = false
    const realDb = ctx.db
    const flakyDb = {
      ...realDb,
      query: async (text: string, params?: readonly unknown[]) => {
        if (!thrown && /INSERT\s+INTO\s+games/i.test(text)) {
          thrown = true
          throw new Error('simulated: disk full')
        }
        return realDb.query(text as never, params as never)
      },
    } as unknown as typeof realDb

    await startGateway(5000, { db: flakyDb })

    const a = await connect(A)
    const b = await connect(B)
    try {
      const queuedA = waitFor(a, 'match_queued')
      send(a, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      await queuedA

      // B bấm ⇒ ghép được ⇒ tạo ván ném lỗi.
      const forA = nextOf(a, ['matched', 'error', 'match_queued', 'match_timeout'], 4000)
      const forB = nextOf(b, ['matched', 'error', 'match_queued', 'match_timeout'], 4000)
      send(b, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      const [ra, rb] = await Promise.all([forA, forB])

      expect(thrown).toBe(true) // đã thật sự kích hoạt nhánh lỗi
      // Cốt lõi: không ai bị treo không nhận gì.
      expect(ra).not.toBeNull()
      expect(rb).not.toBeNull()
      // Người bấm nhận `error`.
      expect(rb?.type).toBe('error')
      /**
       * Đối thủ phải được đưa TRỞ LẠI QUEUE (không phải chỉ báo lỗi). Đưa lại
       * queue là phương án tốt nhất: họ vẫn đang chờ, và một người khác có thể
       * ghép trong thời gian còn lại của họ. Báo lỗi rồi bỏ là tệ hơn.
       */
      expect(ra?.type).toBe('match_queued')
    } finally {
      await close(a)
      await close(b)
    }
  })
})

/**
 * ── LỖI 5 (sửa 2026-12-02) ─────────────────────────────────────────────────
 * `await playerStats(db, playerId)` nằm TRƯỚC `matchQueue.takePair`. Nghĩa là
 * giữa lúc đọc DB và lúc vào queue có một khoảng await — trong khoảng đó người
 * chơi chưa nằm trong queue.
 *
 * Bấm "Ghép người thật" hai lần (mạng lag, hoặc chuyển tab rồi bấm lại) tạo ra
 * hai handler chạy chồng. Cả hai cùng `takePair`, mỗi lần lấy một đối thủ KHÁC
 * NHAU ⇒ người chơi bị đưa vào 2 bàn cùng lúc. Mỗi bàn thấy họ, cả hai đối thủ
 * thấy "đã ghép", nhưng người đó chỉ chơi được một bàn — bàn còn lại là người
 * ngồi chờ vô vọng cho tới khi hết grace.
 *
 * Đo 2026-12-02 với 200 socket: một bàn chỉ có 1 người nhận `matched`, đối thủ
 * của họ đã bị đưa sang bàn khác.
 */
describe('bấm ghép hai lần không được vào hai bàn', () => {
  it('gửi `match` 2 lần liên tiếp ⇒ không bị treo trong queue sau khi đã matched', async () => {
    await gateway.close()
    await startGateway(5000)

    const a = await connect(A)
    const b = await connect(B)
    try {
      // B chờ sẵn — đối thủ DUY NHẤT của A.
      send(b, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      await waitFor(b, 'match_queued')

      // Gom TẤT CẢ tin A nhận, từ trước khi bấm — không bỏ sót frame nào.
      const allA: ServerMessage[] = []
      a.on('message', (raw: Buffer) => {
        allA.push(JSON.parse(raw.toString()) as ServerMessage)
      })

      // A bấm HAI lần trong cùng một tick — đúng kiểu double-tap.
      send(a, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      send(a, { type: 'match', ruleSet: 'vn', boardSize: 15 })

      await new Promise((resolve) => setTimeout(resolve, 2500))

      const matchedA = allA.filter((m) => m.type === 'matched')
      expect(matchedA).toHaveLength(1)
      const code = matchedA[0]?.type === 'matched' ? matchedA[0].code : ''
      expect(code).not.toBe('')

      /**
       * Cốt lõi của lỗi: handler thứ hai chạy `takePair` SAU khi handler thứ
       * nhất đã lấy B. Queue rỗng ⇒ nó `matchQueue.add(entry)` — đưa A vào
       * queue DÙ A ĐÃ Ở TRONG BÀN. A vừa matched vừa queued.
       *
       * Hệ quả: người tiếp theo bấm "Ghép" được ghép với A và nhận một mã
       * phòng KHÁC. Họ thấy "đã ghép", vào bàn, và ngồi chờ một đối thủ đang
       * chơi ở bàn khác — không bao giờ tới.
       */
      const c = await connect(C)
      try {
        const allC: ServerMessage[] = []
        c.on('message', (raw: Buffer) => {
          allC.push(JSON.parse(raw.toString()) as ServerMessage)
        })
        send(c, { type: 'match', ruleSet: 'vn', boardSize: 15 })
        await new Promise((resolve) => setTimeout(resolve, 2000))

        // C KHÔNG được ghép với A — A đã có bàn. C phải chờ trong queue.
        expect(allC.filter((m) => m.type === 'matched')).toHaveLength(0)
        expect(allC.some((m) => m.type === 'match_queued')).toBe(true)
      } finally {
        await close(c)
      }
    } finally {
      await close(a)
      await close(b)
    }
  })
})

describe('AC4 — random color injectable', () => {
  it('sau matched, 2 client đi được nước với đúng lượt (B Đen đi trước)', async () => {
    const a = await connect(A)
    const b = await connect(B)
    try {
      send(a, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      const matchedB = waitFor(b, 'matched')
      const snapshotB = waitFor(b, 'snapshot')
      const snapshotA = waitFor(a, 'snapshot')
      send(b, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      expect((await matchedB).type).toBe('matched')
      await snapshotB
      await snapshotA

      // A (Trắng) đi trước ⇒ bị từ chối not_your_turn.
      const errorPromise = waitFor(a, 'error')
      send(a, { type: 'move', col: 7, row: 7, expectedMoveCount: 0 })
      const error = await errorPromise
      if (error.type !== 'error') throw new Error('expected error')
      expect(error.code).toBe('MOVE_REJECTED')
      expect(error.reason).toBe('not_your_turn')

      // B (Đen) đi H08 ⇒ A nhận move.
      const movePromise = waitFor(a, 'move')
      send(b, { type: 'move', col: 7, row: 7, expectedMoveCount: 0 })
      const move = await movePromise
      if (move.type !== 'move') throw new Error('expected move')
      expect(move.player).toBe('black')
    } finally {
      await close(a)
      await close(b)
    }
  })
})
