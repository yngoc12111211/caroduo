/** Story 5-2 AC1/AC2/AC3/AC5 — E2E: peer_disconnected, claim_win, quay lại. */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { WebSocket } from 'ws'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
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
/** Grace ngắn để E2E không phải chờ 60s thật. */
const GRACE_MS = 120

let ctx: TestDb
let gateway: GatewayHandle
let baseUrl: string
let roomCode: string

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

function waitFor<T extends ServerMessage['type']>(
  ws: WebSocket,
  type: T,
  timeoutMs = 3000,
): Promise<Extract<ServerMessage, { type: T }>> {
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
      resolve(message as Extract<ServerMessage, { type: T }>)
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

async function join(ws: WebSocket): Promise<void> {
  const snapshot = waitFor(ws, 'snapshot')
  send(ws, { type: 'join', code: roomCode })
  await snapshot
}

/** Lùi disconnected_at để vượt grace mà không phải chờ. */
async function backdate(ms: number): Promise<void> {
  await ctx.db.query(
    `UPDATE games SET disconnected_at = now() - ($1::int * interval '1 millisecond')`,
    [ms],
  )
}

/**
 * Chờ một giá trị "có dần" — ghi sổ kết thúc ván là fire-and-forget
 * (`applyGameFinished` không `await`), nên assert ngay sau `game_over` sẽ flaky.
 * Poll tối đa `timeoutMs`; hết giờ trả `null` để assert báo lỗi rõ ràng.
 */
async function waitForValue<T>(
  read: () => Promise<T | null>,
  timeoutMs = 2000,
): Promise<T | null> {
  const deadline = Date.now() + timeoutMs
  for (;;) {
    const value = await read()
    if (value !== null) return value
    if (Date.now() >= deadline) return null
    await new Promise((resolve) => setTimeout(resolve, 25))
  }
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, A)
  await ensurePlayer(ctx.db, B)
  const room = await createRoom(ctx.db, {
    mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
    creatorId: A, codeGenerator: () => 333_444,
  })
  roomCode = room.code
  await ctx.db.query(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, board_size, status, started_at)
     VALUES ($1, $2, $3, 'vn', 15, 'playing', now())`,
    [room.id, A, B],
  )
  await ctx.db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [room.id])
  gateway = await createGateway({
    db: ctx.db, config: CONFIG, port: 0, host: '127.0.0.1',
    disconnectGraceMs: GRACE_MS,
    sweepIntervalMs: 3_600_000, // tắt sweep trong test
  })
  const address = gateway.httpServer.address()
  if (address === null || typeof address === 'string') throw new Error('no address')
  baseUrl = `ws://127.0.0.1:${address.port}`
})

afterEach(async () => {
  await gateway.close()
  await ctx.close()
})

describe('AC1 — peer_disconnected', () => {
  it('B rớt ⇒ A nhận peer_disconnected với graceMs', async () => {
    const a = await connect(A)
    const b = await connect(B)
    try {
      await join(a)
      await join(b)

      const disconnected = waitFor(a, 'peer_disconnected')
      await close(b)
      const message = await disconnected
      expect(message.graceMs).toBe(GRACE_MS)

      const state = await ctx.db.query<{ disconnected_player: string | null }>(
        'SELECT disconnected_player FROM games LIMIT 1',
      )
      expect(state.rows[0]?.disconnected_player).toBe(B)
    } finally {
      await close(a)
    }
  })
})

describe('AC5 — claim quá sớm', () => {
  it('claim ngay sau khi rớt ⇒ CLAIM_TOO_EARLY, DB vẫn playing', async () => {
    const a = await connect(A)
    const b = await connect(B)
    try {
      await join(a)
      await join(b)
      const disconnected = waitFor(a, 'peer_disconnected')
      await close(b)
      await disconnected

      const error = waitFor(a, 'error')
      send(a, { type: 'claim_win' })
      const message = await error
      expect(message.code).toBe('CLAIM_TOO_EARLY')

      const { rows } = await ctx.db.query<{ status: string }>('SELECT status FROM games LIMIT 1')
      expect(rows[0]?.status).toBe('playing')
    } finally {
      await close(a)
    }
  })
})

describe('AC2 — claim thành công', () => {
  it('quá grace ⇒ game_over winner=black, DB black_win + disconnect', async () => {
    const a = await connect(A)
    const b = await connect(B)
    try {
      await join(a)
      await join(b)
      const disconnected = waitFor(a, 'peer_disconnected')
      await close(b)
      await disconnected
      await backdate(GRACE_MS + 500)

      const over = waitFor(a, 'game_over')
      send(a, { type: 'claim_win' })
      const message = await over
      expect(message.winner).toBe('black')
      expect(message.reason).toBe('disconnect')

      const { rows } = await ctx.db.query<{ status: string; end_reason: string }>(
        'SELECT status, end_reason FROM games LIMIT 1',
      )
      expect(rows[0]).toMatchObject({ status: 'black_win', end_reason: 'disconnect' })
    } finally {
      await close(a)
    }
  })

  /**
   * Hồi quy 2026-12-03 (bug #1) — thắng do đối thủ rớt KHÔNG được ghi sổ.
   *
   * `finishByDisconnect()` chỉ broadcast `game_over` rồi thôi; 3 lời gọi
   * leaderboard/WCM/cờ bất thường chỉ tồn tại ở nhánh thắng 5 quân. Vì leaderboard
   * KHÔNG có job backfill, số liệu đó mất vĩnh viễn ⇒ F-08 AC2 / F-18 AC4 hỏng.
   *
   * Ghi sổ là fire-and-forget nên phải chờ có điều kiện, không assert ngay.
   */
  it('claim thành công ⇒ cộng leaderboard_weekly + WCM (F-08 AC2)', async () => {
    const a = await connect(A)
    const b = await connect(B)
    try {
      await join(a)
      await join(b)
      const disconnected = waitFor(a, 'peer_disconnected')
      await close(b)
      await disconnected
      await backdate(GRACE_MS + 500)

      const over = waitFor(a, 'game_over')
      send(a, { type: 'claim_win' })
      await over

      // A = Đen thắng ⇒ leaderboard tuần của A: 1 thắng.
      const row = await waitForValue(async () => {
        const { rows } = await ctx.db.query<{ wins: number; games: number }>(
          'SELECT wins, games FROM leaderboard_weekly WHERE player_id = $1',
          [A],
        )
        return rows[0] ?? null
      })
      expect(row).toMatchObject({ wins: 1, games: 1 })

      const wcm = await waitForValue(async () => {
        const { rows } = await ctx.db.query<{ matches: number }>(
          'SELECT matches FROM wcm_daily',
        )
        return rows[0]?.matches ?? null
      })
      expect(wcm).toBe(1)
    } finally {
      await close(a)
    }
  })

  it('claim thành công ⇒ đóng phòng (rooms.status = finished)', async () => {
    const a = await connect(A)
    const b = await connect(B)
    try {
      await join(a)
      await join(b)
      const disconnected = waitFor(a, 'peer_disconnected')
      await close(b)
      await disconnected
      await backdate(GRACE_MS + 500)

      const over = waitFor(a, 'game_over')
      send(a, { type: 'claim_win' })
      await over

      const status = await waitForValue(async () => {
        const { rows } = await ctx.db.query<{ status: string }>(
          'SELECT status FROM rooms LIMIT 1',
        )
        const value = rows[0]?.status
        return value === 'finished' ? value : null
      })
      expect(status).toBe('finished')
    } finally {
      await close(a)
    }
  })
})

describe('AC3 — đối thủ quay lại', () => {
  it('B join lại ⇒ dấu rớt xoá, claim bị từ chối, ván đi tiếp được', async () => {
    const a = await connect(A)
    let b: WebSocket | undefined = await connect(B)
    try {
      await join(a)
      await join(b)
      const disconnected = waitFor(a, 'peer_disconnected')
      await close(b)
      await disconnected
      await backdate(GRACE_MS + 500)

      // B quay lại — clearDisconnected + peer_joined.
      const back = waitFor(a, 'peer_joined')
      b = await connect(B)
      await join(b)
      await back

      const state = await ctx.db.query<{ disconnected_player: string | null }>(
        'SELECT disconnected_player FROM games LIMIT 1',
      )
      expect(state.rows[0]?.disconnected_player).toBeNull()

      const error = waitFor(a, 'error')
      send(a, { type: 'claim_win' })
      expect((await error).code).toBe('CLAIM_REJECTED')

      // Ván tiếp tục: A (Đen) đi được.
      const moved = waitFor(a, 'move')
      send(a, { type: 'move', col: 7, row: 7, expectedMoveCount: 0 })
      expect((await moved).type).toBe('move')
    } finally {
      await close(a)
      await close(b)
    }
  })
})

/**
 * ── Cả hai đóng tab (sửa 2026-12-13) ────────────────────────────────────────
 * `games.disconnected_player` chỉ giữ được MỘT người, nên khi cả hai rời phòng
 * người đóng SAU không được ghi. Nếu người đóng TRƯỚC quay lại, `clearDisconnected`
 * xoá nốt dấu duy nhất ⇒ DB sạch trong khi đối thủ đã biến mất: không
 * "Nhận thắng", không WCM/leaderboard, sweep 10 phút không đụng
 * (`disconnected_at` NULL) ⇒ ván treo `playing` tới hạn 7 ngày.
 *
 * Đã thấy thật trong trình duyệt: mở lại `/r/<mã>` sau khi đối thủ bỏ đi chỉ
 * hiện ván "đang chơi". Test khoá: người quay lại phải nhận `peer_disconnected`
 * và claim được sau grace.
 */
describe('AC1b — cả hai rời phòng rồi một người quay lại', () => {
  it('đối thủ vắng mặt vẫn được đánh dấu ⇒ người quay lại claim được', async () => {
    const a = await connect(A)
    const b = await connect(B)
    try {
      await join(a)
      await join(b)

      // A rời trước (phòng còn B) ⇒ A bị đánh dấu.
      const aGone = waitFor(b, 'peer_disconnected')
      await close(a)
      await aGone

      // B rời sau ⇒ phòng RỖNG. Ô `disconnected_player` đã bị A chiếm.
      await close(b)

      // A quay lại: dấu của chính A bị xoá, nhưng B vẫn vắng ⇒ phải đánh dấu B.
      const back = await connect(A)
      try {
        const disconnected = waitFor(back, 'peer_disconnected')
        await join(back)
        const message = await disconnected
        // Grace CÒN LẠI (5-3 D3), không phải grace đầy: B rớt trước đó một nhịp
        // nên giá trị nhận được nhỏ hơn hoặc bằng GRACE_MS.
        expect(message.graceMs).toBeGreaterThan(0)
        expect(message.graceMs).toBeLessThanOrEqual(GRACE_MS)

        const state = await ctx.db.query<{ disconnected_player: string | null }>(
          'SELECT disconnected_player FROM games LIMIT 1',
        )
        expect(state.rows[0]?.disconnected_player).toBe(B)

        // Và claim được thật sau grace — không chỉ có banner.
        await backdate(GRACE_MS + 500)
        const over = waitFor(back, 'game_over')
        send(back, { type: 'claim_win' })
        expect((await over).winner).toBe('black')
      } finally {
        await close(back)
      }
    } finally {
      await close(a)
      await close(b)
    }
  })
})
