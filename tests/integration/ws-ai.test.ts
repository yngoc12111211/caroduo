/** Story 4-5 AC1/AC6 — E2E play_ai + AI tự trả lời sau move human. */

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
const HUMAN = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'

let ctx: TestDb
let gateway: GatewayHandle
let baseUrl: string
let seq = 0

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

/** Đợi move có player chỉ định (bỏ move của player kia). */
function waitForPlayerMove(ws: WebSocket, player: 'black' | 'white'): Promise<ServerMessage> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.off('message', onMessage)
      reject(new Error(`không nhận move ${player}`))
    }, 3000)
    function onMessage(data: Buffer) {
      const message = JSON.parse(data.toString()) as ServerMessage
      if (message.type !== 'move' || message.player !== player) return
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
  seq = 0
  gateway = await createGateway({
    db: ctx.db, config: CONFIG, port: 0, host: '127.0.0.1',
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

describe('AC1 — play_ai', () => {
  it('nhận matched + snapshot trong < 1s, DB is_ai=true', async () => {
    const ws = await connect()
    try {
      const matched = waitFor(ws, 'matched')
      const snapshot = waitFor(ws, 'snapshot')
      const started = Date.now()
      send(ws, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })
      const m = await matched
      const s = await snapshot
      expect(Date.now() - started).toBeLessThan(1000)
      if (m.type !== 'matched' || s.type !== 'snapshot') throw new Error('expected matched/snapshot')
      expect(m.color).toBe('black')
      expect(s.view.kind).toBe('playing')
      /**
       * Hồi quy 2026-12-09 — `is_ai` phải đi CẢ ĐƯỜNG tới wire.
       *
       * Đọc `is_ai` từ DB (dưới) chỉ chứng minh server ghi đúng; nó KHÔNG chứng
       * minh client biết. `createAiGame` tạo phòng `mode='realtime'` y hệt PvP
       * nên nếu `isAi` rơi khỏi `toWireView`, trình duyệt không có cách nào phân
       * biệt — banner "Đang chơi với AI" và `ai_thinking` thành vô nghĩa.
       */
      if (s.view.kind !== 'playing') throw new Error('expected playing view')
      expect(s.view.isAi).toBe(true)
      const { rows } = await ctx.db.query<{ is_ai: boolean }>(
        'SELECT is_ai FROM games ORDER BY started_at DESC LIMIT 1',
      )
      expect(rows[0]?.is_ai).toBe(true)
    } finally {
      await close(ws)
    }
  })
})

describe('AC6 — AI reply', () => {
  it('human đi H08 ⇒ nhận move black rồi move white (AI)', async () => {
    const ws = await connect()
    try {
      const matched = waitFor(ws, 'matched')
      const snapshot = waitFor(ws, 'snapshot')
      send(ws, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })
      const m = await matched
      if (m.type !== 'matched') throw new Error('expected matched')
      await snapshot

      const humanMove = waitForPlayerMove(ws, 'black')
      const aiMove = waitForPlayerMove(ws, 'white')
      send(ws, { type: 'move', col: 7, row: 7, expectedMoveCount: 0 })
      const h = await humanMove
      const a = await aiMove
      if (h.type !== 'move' || a.type !== 'move') throw new Error('expected moves')
      expect(h.col).toBe(7)
      expect(a.moveNumber).toBe(2)
      expect(a.col).toBeGreaterThanOrEqual(0)

      const { rows } = await ctx.db.query<{ move_log: string; move_count: number }>(
        'SELECT move_log, move_count FROM games ORDER BY started_at DESC LIMIT 1',
      )
      expect(rows[0]?.move_count).toBe(2)
      expect(rows[0]?.move_log?.length).toBe(6)
    } finally {
      await close(ws)
    }
  })
})
