/**
 * T3/PRD R5 — giới hạn 1 kết nối WebSocket / playerId.
 * Connection mới thay thế cũ; socket cũ bị terminate, phiên mới vẫn sống.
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

function connect(playerId = P1): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(baseUrl, {
      headers: { Cookie: `${COOKIE_NAME}=${signPlayerId(CONFIG, playerId)}` },
    })
    ws.once('open', () => resolve(ws))
    ws.once('error', reject)
  })
}

function waitClose(ws: WebSocket, timeoutMs = 2000): Promise<number> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('close timeout')), timeoutMs)
    ws.once('close', (code) => {
      clearTimeout(timer)
      resolve(code)
    })
  })
}

function waitPong(ws: WebSocket, timeoutMs = 2000): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('pong timeout')), timeoutMs)
    const onMessage = (data: Buffer) => {
      const msg = JSON.parse(data.toString()) as { type?: string }
      if (msg.type !== 'pong') return
      clearTimeout(timer)
      ws.off('message', onMessage)
      resolve()
    }
    ws.on('message', onMessage)
    ws.send(JSON.stringify({ type: 'ping' }))
  })
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, P1)
  gateway = await createGateway({ db: ctx.db, config: CONFIG, port: 0, host: '127.0.0.1' })
  const address = gateway.httpServer.address()
  if (address === null || typeof address === 'string') throw new Error('no address')
  baseUrl = `ws://127.0.0.1:${address.port}`
})

afterEach(async () => {
  await gateway.close()
  await ctx.close()
})

describe('T3/PRD R5 — 1 kết nối WS / ID', () => {
  it('connection mới cùng playerId thay socket cũ; socket cũ bị đóng, socket mới còn sống', async () => {
    const first = await connect(P1)
    await waitPong(first)

    const firstClosed = waitClose(first)
    const second = await connect(P1)

    // Socket cũ bị terminate/close.
    await expect(firstClosed).resolves.toEqual(expect.any(Number))

    // Socket mới vẫn ping/pong được.
    await waitPong(second)
    expect(second.readyState).toBe(WebSocket.OPEN)

    second.close()
  })
})
