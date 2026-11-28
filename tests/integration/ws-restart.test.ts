/** Story 5-3 AC4/AC5 — E2E: restart gateway reconcile + join grace còn lại. */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { WebSocket } from 'ws'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { DISCONNECT_ABANDON_MS, markDisconnected } from '../../src/server/repo/disconnects'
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

let ctx: TestDb
let gateway: GatewayHandle | null = null
let baseUrl = ''
let roomCode = ''
let gameId = ''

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

/** Khẳng định KHÔNG nhận được message trong khoảng chờ (bắt cả trường hợp reject). */
async function expectNoMessage<T extends ServerMessage['type']>(
  ws: WebSocket,
  type: T,
  waitMs = 250,
): Promise<void> {
  const got = await Promise.race([
    waitFor(ws, type, waitMs).then(() => true).catch(() => false),
    new Promise<boolean>((resolve) => setTimeout(() => resolve(false), waitMs + 150)),
  ])
  expect(got).toBe(false)
}

async function close(ws: WebSocket | undefined): Promise<void> {
  if (ws === undefined || ws.readyState === WebSocket.CLOSED) return
  await new Promise<void>((resolve) => {
    ws.once('close', () => resolve())
    ws.close()
  })
}

async function startGateway(): Promise<void> {
  gateway = await createGateway({
    db: ctx.db, config: CONFIG, port: 0, host: '127.0.0.1',
    disconnectGraceMs: 60_000,
    sweepIntervalMs: 3_600_000, // tắt sweep định kỳ — chỉ test reconcile startup
  })
  const address = gateway.httpServer.address()
  if (address === null || typeof address === 'string') throw new Error('no address')
  baseUrl = `ws://127.0.0.1:${address.port}`
}

async function stopGateway(): Promise<void> {
  if (gateway === null) return
  await gateway.close()
  gateway = null
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, A)
  await ensurePlayer(ctx.db, B)
  const room = await createRoom(ctx.db, {
    mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
    creatorId: A, codeGenerator: () => 555_666,
  })
  roomCode = room.code
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, board_size, status, started_at)
     VALUES ($1, $2, $3, 'vn', 15, 'playing', now()) RETURNING id`,
    [room.id, A, B],
  )
  gameId = rows[0]?.id ?? ''
  await ctx.db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [room.id])
})

afterEach(async () => {
  await stopGateway()
  await ctx.close()
})

describe('AC4 — reconcile ngay khi gateway start', () => {
  it('ván bỏ 11 phút ⇒ đã finished trong DB ngay sau khi gateway lên', async () => {
    await markDisconnected(ctx.db, gameId, B)
    await ctx.db.query(
      `UPDATE games SET disconnected_at = now() - ($2::int * interval '1 millisecond')
        WHERE id = $1`,
      [gameId, DISCONNECT_ABANDON_MS + 60_000],
    )
    // Chưa start gateway — ván vẫn playing.
    const before = await ctx.db.query<{ status: string }>(
      'SELECT status FROM games WHERE id = $1', [gameId],
    )
    expect(before.rows[0]?.status).toBe('playing')

    await startGateway()

    const after = await ctx.db.query<{ status: string; end_reason: string }>(
      'SELECT status, end_reason FROM games WHERE id = $1', [gameId],
    )
    expect(after.rows[0]).toMatchObject({ status: 'black_win', end_reason: 'disconnect' })
  })

  it('restart (close + create) reconcile ván mới bỏ hoang trong lúc down', async () => {
    await startGateway()
    await stopGateway()

    // Trong lúc gateway down, đối thủ rớt và ván bị bỏ.
    await markDisconnected(ctx.db, gameId, A)
    await ctx.db.query(
      `UPDATE games SET disconnected_at = now() - interval '15 minutes' WHERE id = $1`,
      [gameId],
    )

    await startGateway()
    const { rows } = await ctx.db.query<{ status: string }>(
      'SELECT status FROM games WHERE id = $1', [gameId],
    )
    expect(rows[0]?.status).toBe('white_win')
  })
})

describe('AC5 — join sau restart gửi grace còn lại', () => {
  it('B rớt 2 phút ⇒ A join nhận peer_disconnected với graceMs 0', async () => {
    await markDisconnected(ctx.db, gameId, B)
    await ctx.db.query(
      `UPDATE games SET disconnected_at = now() - interval '2 minutes' WHERE id = $1`,
      [gameId],
    )
    await startGateway()

    const a = await connect(A)
    try {
      const snapshot = waitFor(a, 'snapshot')
      const disconnected = waitFor(a, 'peer_disconnected')
      send(a, { type: 'join', code: roomCode })
      await snapshot
      const message = await disconnected
      expect(message.graceMs).toBe(0)
    } finally {
      await close(a)
    }
  })

  it('B rớt 20s ⇒ grace còn lại dương, KHÔNG reset 60s', async () => {
    await markDisconnected(ctx.db, gameId, B)
    await ctx.db.query(
      `UPDATE games SET disconnected_at = now() - interval '20 seconds' WHERE id = $1`,
      [gameId],
    )
    await startGateway()

    const a = await connect(A)
    try {
      const snapshot = waitFor(a, 'snapshot')
      const disconnected = waitFor(a, 'peer_disconnected')
      send(a, { type: 'join', code: roomCode })
      await snapshot
      const message = await disconnected
      expect(message.graceMs).toBeGreaterThan(30_000)
      expect(message.graceMs).toBeLessThanOrEqual(40_000)
    } finally {
      await close(a)
    }
  })

  it('không ai rớt ⇒ KHÔNG gửi peer_disconnected', async () => {
    await startGateway()
    const a = await connect(A)
    try {
      const snapshot = waitFor(a, 'snapshot')
      send(a, { type: 'join', code: roomCode })
      await snapshot

      await expectNoMessage(a, 'peer_disconnected')
    } finally {
      await close(a)
    }
  })

  it('B (người đang rớt) join lại ⇒ không nhận peer_disconnected của chính mình', async () => {
    await markDisconnected(ctx.db, gameId, B)
    await ctx.db.query(
      `UPDATE games SET disconnected_at = now() - interval '2 minutes' WHERE id = $1`,
      [gameId],
    )
    await startGateway()

    const b = await connect(B)
    try {
      const snapshot = waitFor(b, 'snapshot')
      send(b, { type: 'join', code: roomCode })
      await snapshot

      await expectNoMessage(b, 'peer_disconnected')

      // Dấu rớt đã bị xoá.
      const { rows } = await ctx.db.query<{ disconnected_player: string | null }>(
        'SELECT disconnected_player FROM games WHERE id = $1', [gameId],
      )
      expect(rows[0]?.disconnected_player).toBeNull()
    } finally {
      await close(b)
    }
  })
})
