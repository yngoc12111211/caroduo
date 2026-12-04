/**
 * T3 — đóng kết nối WS im lặng > 5 phút (idle timeout).
 * Dùng idleTimeoutMs ngắn để test không phải chờ thật.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { WebSocket } from 'ws'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createGateway, type GatewayHandle } from '../../src/server/ws/gateway'
import { COOKIE_NAME, createSessionConfig, signPlayerId } from '../../src/server/session'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const CONFIG = createSessionConfig({
  NODE_ENV: 'test',
  COOKIE_HMAC_SECRET: 'dev-secret-at-least-32-bytes-long-caroduo-2026',
})
const P1 = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'

let ctx: TestDb
let gateway: GatewayHandle
let baseUrl: string

function connect(cookie: string): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(baseUrl, { headers: { Cookie: `${COOKIE_NAME}=${cookie}` } })
    ws.once('open', () => resolve(ws))
    ws.once('error', reject)
  })
}

function waitClose(ws: WebSocket, timeoutMs = 3000): Promise<{ code: number; reason: string }> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('close timeout')), timeoutMs)
    ws.once('close', (code, reason) => {
      clearTimeout(timer)
      resolve({ code, reason: reason.toString() })
    })
  })
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, P1)
  gateway = await createGateway({
    db: ctx.db,
    config: CONFIG,
    port: 0,
    host: '127.0.0.1',
    idleTimeoutMs: 1200,
    sweepIntervalMs: 100,
  })
  const address = gateway.httpServer.address()
  if (address === null || typeof address === 'string') throw new Error('no address')
  baseUrl = `ws://127.0.0.1:${address.port}`
})

afterEach(async () => {
  await gateway.close()
  await ctx.close()
})

describe('T3 — WS idle timeout 5 phút', () => {
  it('socket im lặng quá idleTimeoutMs bị server đóng với code 4008', async () => {
    const ws = await connect(signPlayerId(CONFIG, P1))
    const closed = await waitClose(ws, 5000)
    expect(closed.code).toBe(4008)
    expect(closed.reason).toContain('Idle')
  })

  it('ping trong cửa sổ idle giữ kết nối sống', async () => {
    const ws = await connect(signPlayerId(CONFIG, P1))
    let closed = false
    ws.once('close', () => { closed = true })

    // Ping mỗi 100ms trong 1.5s; idleTimeoutMs=1200ms nên phải ping đủ dày.
    // Ngưỡng rộng có chủ đích: full suite chạy song song làm `setTimeout`
    // trượt, ngưỡng 80ms/20ms cũ đỏ ngẫu nhiên dù sản phẩm không lỗi.
    for (let i = 0; i < 15; i += 1) {
      await new Promise((r) => setTimeout(r, 100))
      if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'ping' }))
    }
    expect(closed).toBe(false)
    ws.close()
  })
})
