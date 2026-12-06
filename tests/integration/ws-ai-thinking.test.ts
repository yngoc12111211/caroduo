/**
 * `ai_thinking` phải tới TRƯỚC khi AI tính xong — nếu không, người chơi không
 * bao giờ thấy "AI đang suy nghĩ" trong lúc AI thật sự tính.
 *
 * ── Vì sao cần test riêng ──────────────────────────────────────────────────
 * Grep 2026-12-06: `ai_thinking` được định nghĩa ở `protocol.ts`, gửi ở
 * `gateway.ts`, xử lý ở `LiveRoom.tsx` — nhưng KHÔNG có test nào khoá nó.
 * Đó là lý do lỗi thứ tự sống sót: ai cũng thấy code "có broadcast" nên
 * tưởng đã xong.
 *
 * ── Cách đo TẤT ĐỊNH ──────────────────────────────────────────────────────
 * `aiCompute` được inject và BỊ CHẶN bằng một cổng do test mở. Nếu gateway
 * gửi `ai_thinking` trước khi chờ `aiCompute`, message tới trong lúc cổng còn
 * đóng. Nếu gateway chờ `aiCompute` xong mới gửi (lỗi gốc), message chỉ tới
 * sau khi test mở cổng ⇒ `waitFor('ai_thinking')` timeout. Không dựa vào
 * `setTimeout` để đo thời gian.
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

async function close(ws: WebSocket | undefined): Promise<void> {
  if (ws === undefined || ws.readyState === WebSocket.CLOSED) return
  await new Promise<void>((resolve) => {
    ws.once('close', () => resolve())
    ws.close()
  })
}

/** Cổng chặn `aiCompute`: test mở khi muốn AI "tính xong". */
function makeGate(): { wait: Promise<void>; open: () => void } {
  let openFn: () => void = () => undefined
  const wait = new Promise<void>((resolve) => {
    openFn = resolve
  })
  return { wait, open: () => openFn() }
}

let gate: ReturnType<typeof makeGate>
let computeCalls: number

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, HUMAN)
  seq = 0
  gate = makeGate()
  computeCalls = 0
  gateway = await createGateway({
    db: ctx.db, config: CONFIG, port: 0, host: '127.0.0.1',
    codeGenerator: () => ++seq % 1_000_000,
    // Chặn ở đây: `ai_thinking` phải được gửi TRƯỚC khi promise này resolve.
    aiCompute: async () => {
      computeCalls += 1
      await gate.wait
      return { row: 0, col: 0 }
    },
  })
  const address = gateway.httpServer.address()
  if (address === null || typeof address === 'string') throw new Error('no address')
  baseUrl = `ws://127.0.0.1:${address.port}`
})

afterEach(async () => {
  gate.open()
  await gateway.close()
  await ctx.close()
})

describe('ai_thinking — thứ tự so với tính toán', () => {
  it('client nhận ai_thinking TRONG KHI AI còn đang tính (chưa có nước đi)', async () => {
    const ws = await connect()
    try {
      const matched = waitFor(ws, 'matched')
      const snapshot = waitFor(ws, 'snapshot')
      send(ws, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })
      await matched
      await snapshot

      send(ws, { type: 'move', col: 7, row: 7, expectedMoveCount: 0 })

      /**
       * Cổng vẫn ĐÓNG ⇒ `aiCompute` chưa resolve ⇒ chưa có nước đi của AI.
       * Nếu gateway gửi `ai_thinking` sau `await aiCompute`, message này không
       * bao giờ tới trong 2s và test đỏ.
       */
      const thinking = await waitFor(ws, 'ai_thinking', 2000)
      expect(thinking.type).toBe('ai_thinking')
      expect(computeCalls).toBe(1)

      // Chưa được có nước Trắng khi AI còn "đang nghĩ".
      const earlyWhite = await Promise.race([
        waitFor(ws, 'move', 500).then((m) => (m.type === 'move' ? m.player : null)),
        Promise.resolve(null),
      ])
      expect(earlyWhite).toBeNull()

      // Mở cổng ⇒ AI đi nước Trắng.
      const aiMove = waitFor(ws, 'move', 3000)
      gate.open()
      const a = await aiMove
      if (a.type !== 'move') throw new Error('expected move')
      expect(a.player).toBe('white')
    } finally {
      await close(ws)
    }
  })
})
