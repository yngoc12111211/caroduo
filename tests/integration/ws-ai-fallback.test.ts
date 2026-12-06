/**
 * AI compute THẤT BẠI ⇒ ván phải sống tiếp, không treo ở lượt Trắng.
 *
 * ── Lỗi gốc (sửa 2026-12-06) ───────────────────────────────────────────────
 * Timer AI gọi `await deps.aiCompute(...)` trong một `try` chỉ có `catch` để
 * `logError`. Khi `aiCompute` reject — worker OOM, native crash, hoặc chính
 * `AiPoolClosedError` lúc shutdown — không có nước đi nào được ghi và không có
 * message nào tới client. Người chơi đã nhận `ai_thinking` nên thấy "AI đang
 * suy nghĩ…" MÃI MÃI; chỉ F5 mới thoát. Bàn cờ ở lượt Trắng, mọi nước đi của
 * người chơi sau đó bị từ chối (`not_your_turn`).
 *
 * ── Vì sao fallback inline là đúng ────────────────────────────────────────
 * `calibratedMove` là cùng hàm mà worker chạy, chỉ khác thread. Nếu worker
 * chết, chạy inline trên main thread chậm hơn nhưng ĐÚNG và ván tiếp tục. Một
 * nước đi hơi chậm tốt hơn một ván treo.
 *
 * ── Vì sao thu thập TẤT CẢ message thay vì `waitFor` từng cái ─────────────
 * Khi fallback chạy inline, `ai_thinking` và `move` của Trắng được gửi trong
 * CÙNG một tick ⇒ tới trong cùng segment TCP. `waitFor('ai_thinking')` xong rồi
 * mới gắn listener `waitFor('move')` sẽ bỏ lỡ `move` đã tới trong khe giữa hai
 * listener. Gom toàn bộ vào một listener từ đầu mới tất định.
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

/** Gom mọi message vào mảng cho tới khi `predicate` đúng (hoặc timeout). */
function collectUntil(
  ws: WebSocket,
  predicate: (seen: ServerMessage[]) => boolean,
  timeoutMs = 5000,
): Promise<ServerMessage[]> {
  return new Promise((resolve, reject) => {
    const seen: ServerMessage[] = []
    const timer = setTimeout(() => {
      ws.off('message', onMessage)
      reject(new Error(`timeout; đã nhận: ${seen.map((m) => m.type).join(',')}`))
    }, timeoutMs)
    function onMessage(data: Buffer) {
      seen.push(JSON.parse(data.toString()) as ServerMessage)
      if (!predicate(seen)) return
      clearTimeout(timer)
      ws.off('message', onMessage)
      resolve(seen)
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
    // Worker "chết": mọi lần tính đều reject.
    aiCompute: async () => {
      throw new Error('simulated: AI worker đã thoát (code 1)')
    },
  })
  const address = gateway.httpServer.address()
  if (address === null || typeof address === 'string') throw new Error('no address')
  baseUrl = `ws://127.0.0.1:${address.port}`
})

afterEach(async () => {
  await gateway.close()
  await ctx.close()
})

describe('aiCompute reject ⇒ ván vẫn tiếp tục', () => {
  it('worker chết ⇒ AI vẫn đi nước (fallback inline), ván không treo', async () => {
    const ws = await connect()
    try {
      const started = collectUntil(
        ws,
        (seen) =>
          seen.some((m) => m.type === 'matched') && seen.some((m) => m.type === 'snapshot'),
      )
      send(ws, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })
      await started

      /**
       * Gom từ lúc gửi nước đi của Đen tới khi thấy nước của TRẮNG. Đây là bất
       * biến thật: dù `aiCompute` reject, người chơi PHẢI nhận nước Trắng.
       * Trước bản sửa, chỉ có `move` của Đen rồi im lặng ⇒ timeout, ván treo.
       */
      const seen = collectUntil(
        ws,
        (messages) => messages.some((m) => m.type === 'move' && m.player === 'white'),
      )
      send(ws, { type: 'move', col: 7, row: 7, expectedMoveCount: 0 })
      const messages = await seen

      const types = messages.map((m) => m.type)
      expect(types).toContain('ai_thinking')

      const whiteMove = messages.find((m) => m.type === 'move' && m.player === 'white')
      if (whiteMove?.type !== 'move') throw new Error('expected white move')
      expect(whiteMove.moveNumber).toBe(2)

      // `ai_thinking` phải tới TRƯỚC nước của Trắng, không phải sau.
      const thinkingAt = messages.findIndex((m) => m.type === 'ai_thinking')
      const whiteAt = messages.findIndex((m) => m.type === 'move' && m.player === 'white')
      expect(thinkingAt).toBeGreaterThanOrEqual(0)
      expect(whiteAt).toBeGreaterThan(thinkingAt)

      // Ván thật sự tiến: DB có 2 nước.
      const { rows } = await ctx.db.query<{ move_count: number }>(
        'SELECT move_count FROM games ORDER BY started_at DESC LIMIT 1',
      )
      expect(rows[0]?.move_count).toBe(2)
    } finally {
      await close(ws)
    }
  })
})
