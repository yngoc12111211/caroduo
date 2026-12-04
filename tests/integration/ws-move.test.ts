/**
 * Story 4-2 AC1/AC3 — E2E move qua WS thật + PGlite.
 * Đo latency A→B (tham chiếu; p95 thật cần CX22/AQ1).
 */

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
const BLACK = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const WHITE = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const CODE = '123456'

let ctx: TestDb
let gateway: GatewayHandle
let baseUrl: string

async function setup() {
  const room = await createRoom(ctx.db, {
    mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
    creatorId: BLACK, codeGenerator: () => 123_456,
  })
  await ctx.db.query(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, board_size, status, started_at)
     VALUES ($1, $2, $3, 'vn', 15, 'playing', now())`,
    [room.id, BLACK, WHITE],
  )
}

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

function waitFor(ws: WebSocket, type: string, timeoutMs = 4000): Promise<ServerMessage> {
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

async function join(ws: WebSocket) {
  const snapshot = waitFor(ws, 'snapshot')
  send(ws, { type: 'join', code: CODE })
  await snapshot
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
  await ensurePlayer(ctx.db, BLACK)
  await ensurePlayer(ctx.db, WHITE)
  await setup()
  gateway = await createGateway({ db: ctx.db, config: CONFIG, port: 0, host: '127.0.0.1' })
  const address = gateway.httpServer.address()
  if (address === null || typeof address === 'string') throw new Error('no address')
  baseUrl = `ws://127.0.0.1:${address.port}`
})

afterEach(async () => {
  await gateway.close()
  await ctx.close()
})

describe('AC1 — broadcast move tới đối thủ', () => {
  it('A đi H08 ⇒ B nhận move đúng payload, broadcast không bị hoãn', async () => {
    const a = await connect(BLACK)
    const b = await connect(WHITE)
    try {
      await join(a)
      await join(b)
      // Bỏ qua peer_joined của B bằng listener riêng; chỉ chờ `move`.
      const received = waitFor(b, 'move')
      const sentAt = Date.now()
      send(a, { type: 'move', col: 7, row: 7, expectedMoveCount: 0 })
      const message = await received
      const latency = Date.now() - sentAt
      expect(message.type).toBe('move')
      if (message.type !== 'move') throw new Error('expected move')
      expect(message).toMatchObject({
        code: CODE, col: 7, row: 7, player: 'black', moveNumber: 1, outcome: 'continue',
      })
      // ── Ngưỡng: chống HỒI QUY, không phải benchmark ────────────────────────
      // Bản cũ khoá 200ms. Chạy riêng thì đạt (~30–60ms), nhưng trong full
      // suite (1500+ test song song, cùng 1 Postgres) đo được 231ms ⇒ đỏ ngẫu
      // nhiên dù code không đổi. Số p95 thật phải đo trên CX22 bằng
      // `scripts/load-200.mjs` / `capacity-probe` (AQ1), không đo trong unit
      // test chạy chung CPU.
      //
      // Giữ 1000ms vì nó vẫn bắt đúng lỗi cần bắt: nếu broadcast bị đẩy sang
      // timer/poll (hỏng kiểu "chỉ gửi khi có snapshot kế tiếp"), độ trễ nhảy
      // lên hàng giây và test này đỏ ngay.
      expect(latency, `broadcast tới đối thủ mất ${latency}ms`).toBeLessThan(1000)
    } finally {
      await close(a)
      await close(b)
    }
  })

  it('move sai lượt (Trắng đi trước) ⇒ error MOVE_REJECTED not_your_turn', async () => {
    const b = await connect(WHITE)
    try {
      await join(b)
      const errorPromise = waitFor(b, 'error')
      send(b, { type: 'move', col: 7, row: 7, expectedMoveCount: 0 })
      const error = await errorPromise
      if (error.type !== 'error') throw new Error('expected error')
      expect(error.code).toBe('MOVE_REJECTED')
      expect(error.reason).toBe('not_your_turn')
    } finally {
      await close(b)
    }
  })
})

describe('AC3 — concurrent move', () => {
  it('2 client cùng gửi move expected=0 ⇒ chỉ 1 thành công', async () => {
    const a = await connect(BLACK)
    const b = await connect(WHITE)
    try {
      await join(a)
      await join(b)
      // A (Đen) đi trước — hợp lệ. B (Trắng) cùng expected=0 ⇒ conflict.
      const movePromise = waitFor(b, 'move')
      const conflictPromise = waitFor(b, 'error')
      send(a, { type: 'move', col: 7, row: 7, expectedMoveCount: 0 })
      await movePromise
      send(b, { type: 'move', col: 9, row: 7, expectedMoveCount: 0 })
      const conflict = await conflictPromise
      if (conflict.type !== 'error') throw new Error('expected error')
      expect(conflict.code).toBe('MOVE_CONFLICT')
      expect(conflict.message).toContain('đồng bộ lại')

      const { rows } = await ctx.db.query<{ move_count: number; move_log: string }>(
        'SELECT move_count, move_log FROM games LIMIT 1',
      )
      expect(rows[0]?.move_count).toBe(1)
      expect(rows[0]?.move_log).toBe('H08')
    } finally {
      await close(a)
      await close(b)
    }
  })
})

describe('AC4 — game_over', () => {
  it('5-in-row ⇒ broadcast move outcome=win + game_over', async () => {
    const a = await connect(BLACK)
    const b = await connect(WHITE)
    try {
      await join(a)
      await join(b)
      // Seed: Đen H,I,J,K (col 7-10, row 7), Trắng xen kẽ hàng 8,
      // rồi Đen đi L08 (col 11) ⇒ 5 hàng liên tiếp ⇒ win.
      await ctx.db.query(
        "UPDATE games SET move_log = 'H08A08I08B08J08C08K08D08', move_count = 8 WHERE id = (SELECT id FROM games LIMIT 1)",
      )
      const overPromise = waitFor(b, 'game_over')
      const winMovePromise = waitFor(b, 'move')
      send(a, { type: 'move', col: 11, row: 7, expectedMoveCount: 8 }) // L08
      const winMove = await winMovePromise
      if (winMove.type !== 'move') throw new Error('expected move')
      expect(winMove.outcome).toBe('win')
      const over = await overPromise
      if (over.type !== 'game_over') throw new Error('expected game_over')
      expect(over.winner).toBe('black')
      expect(over.reason).toBe('five')
    } finally {
      await close(a)
      await close(b)
    }
  })
})
