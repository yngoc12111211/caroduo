/** Story 5-1 AC4/AC5 — E2E reconnect: snapshot sau khi nối lại có đủ nước bị lỡ. */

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

/** Nước đi kèm chờ `move` broadcast rồi join lấy snapshot để chắc server đã ghi. */
async function playAndSync(
  ws: WebSocket,
  move: { col: number; row: number; expectedMoveCount: number },
): Promise<void> {
  const moved = waitFor(ws, 'move')
  send(ws, { type: 'move', ...move })
  await moved
  const synced = waitFor(ws, 'snapshot')
  send(ws, { type: 'join', code: roomCode })
  const snap = await synced
  if (snap.view.kind !== 'playing') throw new Error('snapshot không playing')
  expect(snap.view.state.moves.length).toBe(move.expectedMoveCount + 1)
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, A)
  await ensurePlayer(ctx.db, B)
  const room = await createRoom(ctx.db, {
    mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
    creatorId: A, codeGenerator: () => 222_333,
  })
  roomCode = room.code
  await ctx.db.query(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, board_size, status, started_at)
     VALUES ($1, $2, $3, 'vn', 15, 'playing', now())`,
    [room.id, B, A],
  )
  await ctx.db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [room.id])
  gateway = await createGateway({ db: ctx.db, config: CONFIG, port: 0, host: '127.0.0.1' })
  const address = gateway.httpServer.address()
  if (address === null || typeof address === 'string') throw new Error('no address')
  baseUrl = `ws://127.0.0.1:${address.port}`
})

afterEach(async () => {
  await gateway.close()
  await ctx.close()
})

describe('AC4/AC5 — resync sau khi mất kết nối', () => {
  it('A rớt, B đi tiếp, A nối lại ⇒ snapshot có đủ nước (kể cả của B)', async () => {
    const a = await connect(A)
    const b = await connect(B)
    let reconnected: WebSocket | undefined
    try {
      // Cả hai join.
      const joinA = waitFor(a, 'snapshot')
      send(a, { type: 'join', code: roomCode })
      await joinA
      const joinB = waitFor(b, 'snapshot')
      send(b, { type: 'join', code: roomCode })
      await joinB

      // B (Đen) đi H08, A (Trắng) đi J08 — 2 nước.
      await playAndSync(b, { col: 7, row: 7, expectedMoveCount: 0 })
      await playAndSync(a, { col: 9, row: 7, expectedMoveCount: 1 })

      // A mất kết nối.
      await close(a)

      // B đi nước thứ 3 trong lúc A offline.
      await playAndSync(b, { col: 5, row: 7, expectedMoveCount: 2 })

      // A nối lại → join → snapshot phải có 3 nước.
      reconnected = await connect(A)
      const resync = waitFor(reconnected, 'snapshot')
      send(reconnected, { type: 'join', code: roomCode })
      const snapshot = await resync
      if (snapshot.view.kind !== 'playing') throw new Error('snapshot không playing')
      expect(snapshot.view.state.moves.length).toBe(3)
      expect(snapshot.view.state.moves.map((m) => [m.row, m.col])).toEqual([
        [7, 7], [7, 9], [7, 5],
      ])
      // Lượt đúng: 3 nước ⇒ Trắng (A) đi tiếp.
      expect(snapshot.view.state.turn).toBe('white')

      const { rows } = await ctx.db.query<{ move_log: string; move_count: number }>(
        'SELECT move_log, move_count FROM games LIMIT 1',
      )
      expect(rows[0]?.move_count).toBe(3)
      expect(rows[0]?.move_log).toBe('H08J08F08')
    } finally {
      await close(a)
      await close(b)
      await close(reconnected)
    }
  })

  it('nối lại bằng socket mới thay thế socket cũ — không 2 stream', async () => {
    const a = await connect(A)
    let second: WebSocket | undefined
    try {
      const joinA = waitFor(a, 'snapshot')
      send(a, { type: 'join', code: roomCode })
      await joinA

      second = await connect(A)
      const joinSecond = waitFor(second, 'snapshot')
      send(second, { type: 'join', code: roomCode })
      await joinSecond

      // Registry chỉ giữ 1 socket/player ⇒ count 1.
      expect(gateway.registry.count(roomCode)).toBe(1)
    } finally {
      await close(a)
      await close(second)
    }
  })
})
