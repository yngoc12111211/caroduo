/** Story 4-6 AC1/AC4 — E2E: 11 move/5s ⇒ MOVE_RATE_LIMITED, ping vẫn sống. */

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
const HUMAN = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'

let ctx: TestDb
let gateway: GatewayHandle
let baseUrl: string

function connect(): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(baseUrl, {
      headers: { Cookie: `${COOKIE_NAME}=${signPlayerId(CONFIG, HUMAN)}` },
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

async function close(ws: WebSocket | undefined): Promise<void> {
  if (ws === undefined || ws.readyState === WebSocket.CLOSED) return
  await new Promise<void>((resolve) => {
    ws.once('close', () => resolve())
    ws.close()
  })
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, HUMAN)
  let seq = 0
  const room = await createRoom(ctx.db, {
    mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
    creatorId: HUMAN, codeGenerator: () => ++seq % 1_000_000,
  })
  await ctx.db.query(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, board_size, status, started_at)
     VALUES ($1, $2, $2, 'vn', 15, 'playing', now())`,
    [room.id, HUMAN],
  )
  gateway = await createGateway({
    db: ctx.db, config: CONFIG, port: 0, host: '127.0.0.1',
    // Window dài để test không bị reset quota khi máy tải cao (full verify).
    moveRateLimitWindowMs: 60_000,
  })
  const address = gateway.httpServer.address()
  if (address === null || typeof address === 'string') throw new Error('no address')
  baseUrl = `ws://127.0.0.1:${address.port}`
})

afterEach(async () => {
  await gateway.close()
  await ctx.close()
})

describe('AC1 — giới hạn 10 move/5s', () => {
  it('nước thứ 11 ⇒ MOVE_RATE_LIMITED, DB move_count không đổi', async () => {
    const ws = await connect()
    try {
      const snapshot = waitFor(ws, 'snapshot')
      send(ws, { type: 'join', code: '000001' })
      await snapshot

      const errors: ServerMessage[] = []
      ws.on('message', (data) => {
        const message = JSON.parse(data.toString()) as ServerMessage
        if (message.type === 'error') errors.push(message)
      })
      // Chờ ĐÚNG lỗi rate limit thay vì sleep cố định — dưới tải full verify
      // 300ms không đủ và test flaky. Các nước 2..10 trả lỗi khác (conflict),
      // nên phải poll tới khi MOVE_RATE_LIMITED xuất hiện.
      const limitedPromise = (async () => {
        const deadline = Date.now() + 10_000
        while (Date.now() < deadline) {
          const hit = errors.find((e) => e.type === 'error' && e.code === 'MOVE_RATE_LIMITED')
          if (hit !== undefined) return hit
          await new Promise((resolve) => setTimeout(resolve, 25))
        }
        return undefined
      })()
      // Gửi 11 move liên tiếp; chỉ nước hợp lệ đầu (H08) được commit.
      for (let i = 0; i < 11; i += 1) {
        send(ws, { type: 'move', col: 7, row: 7, expectedMoveCount: 0 })
      }
      const limited = await limitedPromise
      expect(limited).toBeDefined()

      const { rows } = await ctx.db.query<{ move_count: number }>(
        'SELECT move_count FROM games LIMIT 1',
      )
      expect(rows[0]?.move_count).toBe(1)
    } finally {
      await close(ws)
    }
  })
})

describe('AC4 — ping vẫn chạy khi bị chặn', () => {
  it('sau khi spam ⇒ ping vẫn trả pong', async () => {
    const ws = await connect()
    try {
      for (let i = 0; i < 12; i += 1) {
        send(ws, { type: 'move', col: 7, row: 7, expectedMoveCount: 0 })
      }
      const pong = waitFor(ws, 'pong', 10_000)
      send(ws, { type: 'ping' })
      expect((await pong).type).toBe('pong')
    } finally {
      await close(ws)
    }
  })
})
