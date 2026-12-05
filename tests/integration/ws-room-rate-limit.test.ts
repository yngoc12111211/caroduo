/**
 * F-20 AC2 — quota tạo phòng phải áp cho MỌI đường tạo phòng.
 *
 * ── Lỗ thật (2026-12-04, đợt 5) ─────────────────────────────────────────────
 * `POST /api/rooms` đếm quota bằng `roomRateStatus`. Nhưng từ story 4-4/4-5,
 * phòng VÀ ván còn được tạo qua WebSocket:
 *
 *   - `play_ai`  ⇒ `createAiGame`   ⇒ INSERT rooms + games
 *   - `match`    ⇒ `createMatchRoom` ⇒ INSERT rooms + games
 *
 * Hai đường này KHÔNG đi qua `roomRateStatus`. Một client chỉ cần bắn
 * `{"type":"play_ai"}` liên tiếp là tạo được phòng KHÔNG GIỚI HẠN: mỗi lần một
 * row `rooms` + một row `games`, và mã phòng bị giữ tới khi ván kết thúc. Đây
 * đúng loại lỗi "đường ghi thứ hai không đi qua cửa kiểm soát đã có".
 *
 * ── Ngưỡng tách theo nguồn (sửa tiếp 2026-12-04) ────────────────────────────
 * Bản sửa đầu áp CÙNG ngưỡng 20 cho cả ba đường. Đo trên DB thật: không ID nào
 * vượt 2 phòng/giờ, nhưng người luyện AI rất dễ vượt 20 ván/giờ, và bấm "Chơi
 * ngay" 25 lần/giờ (mỗi ván 2–3 phút) là bình thường. Nay:
 *
 *   invite (POST /api/rooms)   → 20/giờ   ← vector "cạn 900.000 mã phòng"
 *   ai + match (hệ thống tạo)  → 120/giờ, CHUNG một bộ đếm
 *
 * `ai` và `match` phải chung bộ đếm: nếu mỗi nguồn đếm riêng thì trần thật gấp
 * đôi ngưỡng khai báo.
 *
 * Các test dưới đây seed thẳng `rooms` cho tới ngưỡng (thay vì đốt 120 ván AI
 * qua WS) để vừa nhanh vừa khoá đúng hành vi: "khi đã cạn quota thì đường này
 * bị chặn và KHÔNG có row mới".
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
import { roomRateStatus } from '../../src/server/repo/room-rate-limit'
import { ROOM_RATE_LIMIT, SYSTEM_ROOM_RATE_LIMIT } from '../../src/shared/rate-limit'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const CONFIG = createSessionConfig({
  NODE_ENV: 'test',
  COOKIE_HMAC_SECRET: 'dev-secret-at-least-32-bytes-long-caroduo-2026',
})
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

let ctx: TestDb
let gateway: GatewayHandle
let baseUrl: string
let seq = 0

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

function waitFor(ws: WebSocket, type: string, timeoutMs = 3000): Promise<ServerMessage> {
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

/** Đợi tin ĐẦU TIÊN thuộc một trong các loại cho trước, hoặc `null` khi hết hạn. */
function nextOf(
  ws: WebSocket,
  types: readonly string[],
  timeoutMs = 1500,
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
    ws.once('error', () => resolve())
    ws.close()
  })
}

async function roomCount(creator: string): Promise<number> {
  const { rows } = await ctx.db.query<{ n: number }>(
    'SELECT count(*)::int AS n FROM rooms WHERE created_by = $1',
    [creator],
  )
  return rows[0]?.n ?? 0
}

/**
 * Đẩy một người chơi tới ĐÚNG ngưỡng nhóm "hệ thống tạo hộ" bằng SQL.
 *
 * Chia đều giữa `ai` và `match` để khoá luôn điều quan trọng nhất: hai nguồn
 * dùng CHUNG bộ đếm. Nếu ai đó đổi sang mỗi nguồn một bộ đếm, hàm này sẽ không
 * đạt ngưỡng và test sẽ đỏ ngay.
 */
async function exhaustSystemQuota(playerId: string): Promise<void> {
  const half = Math.floor(SYSTEM_ROOM_RATE_LIMIT / 2)
  for (const [via, count, base] of [
    ['ai', half, 100_000],
    ['match', SYSTEM_ROOM_RATE_LIMIT - half, 200_000],
  ] as const) {
    await ctx.db.query(
      `INSERT INTO rooms (code, mode, rule_set, opening_rule, board_size, created_by, created_via)
       SELECT lpad(($3 + i)::text, 6, '0'), 'realtime', 'vn', 'none', 15, $1, $2
         FROM generate_series(1, $4) AS i`,
      [playerId, via, base + ++seq * 1_000, count],
    )
  }
  const status = await roomRateStatus(ctx.db, playerId, 'match')
  if (!status.limited) throw new Error('exhaustSystemQuota: chưa đạt ngưỡng')
}

async function playAi(ws: WebSocket): Promise<void> {
  const matched = waitFor(ws, 'matched')
  send(ws, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })
  await matched
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, A)
  await ensurePlayer(ctx.db, B)
  seq = 0
  gateway = await createGateway({
    db: ctx.db, config: CONFIG, port: 0, host: '127.0.0.1',
    matchTimeoutMs: 5000,
    randomInt: () => 1,
    codeGenerator: () => ++seq % 1_000_000,
  })
  const address = gateway.httpServer.address()
  if (address === null || typeof address === 'string') throw new Error('no address')
  baseUrl = `ws://127.0.0.1:${address.port}`
})

afterEach(async () => {
  await gateway.close()
  await ctx.close()
})

describe('F-20 AC2 — quota áp cho phòng tạo qua WS', () => {
  it('ván AI tạo qua WS được ĐẾM vào nhóm hệ thống (không đốt quota invite)', async () => {
    const ws = await connect(A)
    try {
      for (let i = 0; i < 3; i += 1) await playAi(ws)

      // Đếm đúng 3 phòng, và chúng thuộc nhóm `ai` chứ không phải `invite`.
      expect(await roomCount(A)).toBe(3)
      expect((await roomRateStatus(ctx.db, A, 'ai')).count).toBe(3)
      expect((await roomRateStatus(ctx.db, A, 'invite')).count).toBe(0)
      // Ngưỡng 20 của phòng mời bạn KHÔNG bị đụng tới.
      expect((await roomRateStatus(ctx.db, A, 'invite')).limit).toBe(ROOM_RATE_LIMIT)
      const tagged = await ctx.db.query<{ n: number }>(
        `SELECT count(*)::int AS n FROM rooms WHERE created_by = $1 AND created_via = 'ai'`,
        [A],
      )
      expect(tagged.rows[0]?.n).toBe(3)
    } finally {
      await close(ws)
    }
  })

  it('phòng GHÉP TRẬN ghi `created_via=match`, không rơi vào quota 20 của invite', async () => {
    const a = await connect(A)
    const b = await connect(B)
    try {
      const matchedA = waitFor(a, 'matched')
      const queuedA = waitFor(a, 'match_queued')
      send(a, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      await Promise.race([queuedA, matchedA])

      const matchedB = waitFor(b, 'matched')
      send(b, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      await matchedB
      await matchedA

      const via = await ctx.db.query<{ created_via: string }>(
        `SELECT created_via FROM rooms WHERE created_by = $1 AND created_via = 'match'`,
        [A],
      )
      expect(via.rows).toHaveLength(1)
      // Không đụng quota phòng mời bạn của cả hai người.
      expect((await roomRateStatus(ctx.db, A, 'invite')).count).toBe(0)
      expect((await roomRateStatus(ctx.db, B, 'invite')).count).toBe(0)
    } finally {
      await close(a)
      await close(b)
    }
  })

  it(`play_ai khi đã cạn ${SYSTEM_ROOM_RATE_LIMIT} phòng/giờ ⇒ bị từ chối, KHÔNG tạo row`, async () => {
    await exhaustSystemQuota(A)
    const before = await roomCount(A)
    const gamesBefore = await ctx.db.query<{ n: number }>(
      'SELECT count(*)::int AS n FROM games WHERE black_player = $1',
      [A],
    )

    const ws = await connect(A)
    try {
      const blocked = waitFor(ws, 'error')
      send(ws, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })
      const err = await blocked
      if (err.type !== 'error') throw new Error('expected error')
      expect(err.code).toBe('ROOM_RATE_LIMITED')

      expect(await roomCount(A)).toBe(before)
      const gamesAfter = await ctx.db.query<{ n: number }>(
        'SELECT count(*)::int AS n FROM games WHERE black_player = $1',
        [A],
      )
      expect(gamesAfter.rows[0]?.n).toBe(gamesBefore.rows[0]?.n)
    } finally {
      await close(ws)
    }
  })

  it('ID khác không bị quota của người kia ảnh hưởng', async () => {
    await exhaustSystemQuota(A)
    const b = await connect(B)
    try {
      await playAi(b)
      expect(await roomCount(B)).toBe(1)
      expect((await roomRateStatus(ctx.db, B, 'ai')).limited).toBe(false)
    } finally {
      await close(b)
    }
  })

  it('đối thủ đã nằm trong queue nhưng cạn quota ⇒ KHÔNG bị kéo vào bàn', async () => {
    const a = await connect(A)
    const b = await connect(B)
    try {
      // B vào queue khi còn quota.
      const queuedB = waitFor(b, 'match_queued')
      send(b, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      await queuedB

      // B cạn quota trong lúc vẫn nằm trong queue.
      await exhaustSystemQuota(B)
      const before = await roomCount(B)

      const errorB = waitFor(b, 'error')
      const forA = nextOf(a, ['matched', 'match_queued'], 1500)
      send(a, { type: 'match', ruleSet: 'vn', boardSize: 15 })

      // B bị gỡ khỏi queue + báo lỗi; A không được ghép với B.
      const err = await errorB
      if (err.type !== 'error') throw new Error('expected error')
      expect(err.code).toBe('ROOM_RATE_LIMITED')

      const aMsg = await forA
      expect(aMsg?.type).toBe('match_queued')

      // Không có phòng/ván PvP nào được tạo.
      expect(await roomCount(B)).toBe(before)
      const pvp = await ctx.db.query<{ n: number }>(
        'SELECT count(*)::int AS n FROM games WHERE is_ai = false',
      )
      expect(pvp.rows[0]?.n).toBe(0)
    } finally {
      await close(a)
      await close(b)
    }
  })

  it('match khi đã cạn quota ⇒ báo lỗi, đối thủ KHÔNG bị ghép và vẫn chờ', async () => {
    await exhaustSystemQuota(B)
    const before = await roomCount(B)

    const b = await connect(B)
    try {
      const a = await connect(A)
      try {
        const queuedA = waitFor(a, 'match_queued')
        send(a, { type: 'match', ruleSet: 'vn', boardSize: 15 })
        await queuedA

        // A phải KHÔNG nhận `matched` — B bị chặn nên cặp không được tạo.
        const forA = nextOf(a, ['matched', 'snapshot'], 1200)
        const forB = nextOf(b, ['matched', 'error'], 1200)
        send(b, { type: 'match', ruleSet: 'vn', boardSize: 15 })
        const [ra, rb] = await Promise.all([forA, forB])

        expect(rb?.type).toBe('error')
        if (rb?.type === 'error') expect(rb.code).toBe('ROOM_RATE_LIMITED')
        expect(ra).toBeNull()
        expect(await roomCount(B)).toBe(before)
        const games = await ctx.db.query<{ n: number }>(
          'SELECT count(*)::int AS n FROM games WHERE is_ai = false',
        )
        expect(games.rows[0]?.n).toBe(0)
      } finally {
        await close(a)
      }
    } finally {
      await close(b)
    }
  })
})
