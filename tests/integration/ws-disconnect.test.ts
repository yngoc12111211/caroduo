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
