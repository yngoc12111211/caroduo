/**
 * F-20 AC2 — quota tạo phòng phải áp cho MỌI đường tạo phòng.
 *
 * ── Lỗ thật (2026-12-04) ────────────────────────────────────────────────────
 * `POST /api/rooms` đếm quota bằng `roomRateStatus` (20 phòng/giờ/ID). Nhưng từ
 * story 4-4/4-5, phòng VÀ ván còn được tạo qua WebSocket:
 *
 *   - `play_ai`  ⇒ `createAiGame`  ⇒ INSERT rooms + games
 *   - `match`    ⇒ `createMatchRoom` ⇒ INSERT rooms + games
 *
 * Hai đường này KHÔNG đi qua `roomRateStatus`. Một client chỉ cần bắn
 * `{"type":"play_ai"}` liên tiếp là tạo được phòng KHÔNG GIỚI HẠN: mỗi lần một
 * row `rooms` + một row `games`, và mã phòng bị giữ tới khi ván kết thúc. PRD
 * F-20 AC2 không phân biệt REST hay WS — "một ID tạo > 20 phòng trong 1 giờ thì
 * rate limit". Đây đúng loại lỗi "đường ghi thứ hai không đi qua cửa kiểm soát
 * đã có", đã lặp lại vài lần trong dự án.
 *
 * Test khoá: sau 20 phòng, phòng thứ 21 bị từ chối và KHÔNG có row mới.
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
import { createRoom } from '../../src/server/repo/rooms'
import { ROOM_RATE_LIMIT } from '../../src/shared/rate-limit'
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
  it(`play_ai ${ROOM_RATE_LIMIT} lần ⇒ phòng thứ ${ROOM_RATE_LIMIT + 1} bị từ chối`, async () => {
    const ws = await connect(A)
    try {
      for (let i = 0; i < ROOM_RATE_LIMIT; i += 1) await playAi(ws)
      expect(await roomCount(A)).toBe(ROOM_RATE_LIMIT)

      // Phòng thứ 21 (index 20) phải bị chặn.
      const blocked = waitFor(ws, 'error')
      send(ws, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })
      const err = await blocked
      if (err.type !== 'error') throw new Error('expected error')
      expect(err.code).toBe('ROOM_RATE_LIMITED')

      // …và KHÔNG được tạo thêm row nào.
      expect(await roomCount(A)).toBe(ROOM_RATE_LIMIT)
      const games = await ctx.db.query<{ n: number }>(
        'SELECT count(*)::int AS n FROM games WHERE black_player = $1',
        [A],
      )
      expect(games.rows[0]?.n).toBe(ROOM_RATE_LIMIT)
    } finally {
      await close(ws)
    }
  })

  it('ID khác không bị quota của người kia ảnh hưởng', async () => {
    const a = await connect(A)
    const b = await connect(B)
    try {
      for (let i = 0; i < ROOM_RATE_LIMIT; i += 1) await playAi(a)
      // A đã cạn quota, B vẫn chơi AI bình thường.
      await playAi(b)
      expect(await roomCount(B)).toBe(1)
    } finally {
      await close(a)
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

      /**
       * B tiêu hết quota bằng ván AI trong lúc vẫn nằm trong queue. Từ đây
       * `createMatchRoom` (ghi `created_by` = người vào queue trước = B) không
       * được phép tạo thêm phòng nào dưới tên B nữa.
       */
      for (let i = 0; i < ROOM_RATE_LIMIT; i += 1) await playAi(b)
      expect(await roomCount(B)).toBe(ROOM_RATE_LIMIT)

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
      expect(await roomCount(B)).toBe(ROOM_RATE_LIMIT)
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
    const b = await connect(B)
    try {
      // B tự tiêu hết quota bằng ván AI trước.
      for (let i = 0; i < ROOM_RATE_LIMIT; i += 1) await playAi(b)
      expect(await roomCount(B)).toBe(ROOM_RATE_LIMIT)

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
        // Không có phòng/ván mới nào được tạo.
        expect(await roomCount(B)).toBe(ROOM_RATE_LIMIT)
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
