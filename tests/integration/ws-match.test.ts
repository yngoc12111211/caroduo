/**
 * Story 4-4 AC1/AC3/AC4 — E2E ghép trận WS thật + PGlite.
 * Timeout injectable 60ms để test nhanh; random/cđề generator injectable.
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
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

let ctx: TestDb
let gateway: GatewayHandle
let baseUrl: string
let codeSeq = 0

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

async function startGateway(matchTimeoutMs = 60) {
  gateway = await createGateway({
    db: ctx.db, config: CONFIG, port: 0, host: '127.0.0.1',
    matchTimeoutMs,
    randomInt: () => 1, // flip ⇒ black=playerB=B, white=playerA=A
    codeGenerator: () => ++codeSeq % 1_000_000,
  })
  const address = gateway.httpServer.address()
  if (address === null || typeof address === 'string') throw new Error('no address')
  baseUrl = `ws://127.0.0.1:${address.port}`
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, A)
  await ensurePlayer(ctx.db, B)
  codeSeq = 0
  await startGateway()
})

afterEach(async () => {
  await gateway.close()
  await ctx.close()
})

describe('AC1 — ghép 2 client', () => {
  it('cả hai nhận matched cùng code, A=white/B=black, snapshot playing', async () => {
    const a = await connect(A)
    const b = await connect(B)
    try {
      const queuedA = waitFor(a, 'match_queued')
      const started = Date.now()
      send(a, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      expect((await queuedA).type).toBe('match_queued')

      const matchedA = waitFor(a, 'matched')
      const matchedB = waitFor(b, 'matched')
      const snapshotA = waitFor(a, 'snapshot')
      const snapshotB = waitFor(b, 'snapshot')
      send(b, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      const [ma, mb] = await Promise.all([matchedA, matchedB])
      const elapsed = Date.now() - started
      expect(elapsed).toBeLessThan(15_000)
      if (ma.type !== 'matched' || mb.type !== 'matched') throw new Error('expected matched')
      expect(ma.code).toBe(mb.code)
      expect(ma.color).toBe('white')
      expect(mb.color).toBe('black')

      const [sa, sb] = await Promise.all([snapshotA, snapshotB])
      if (sa.type !== 'snapshot' || sb.type !== 'snapshot') throw new Error('expected snapshot')
      expect(sa.view.kind).toBe('playing')
      expect(sb.view.kind).toBe('playing')
      expect(sa.code).toBe(ma.code)
    } finally {
      await close(a)
      await close(b)
    }
  })
})

describe('AC3 — timeout', () => {
  it('1 client chờ ⇒ match_timeout, có thể enqueue lại', async () => {
    const a = await connect(A)
    try {
      const timeoutPromise = waitFor(a, 'match_timeout')
      send(a, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      expect((await timeoutPromise).type).toBe('match_timeout')

      const queuedAgain = waitFor(a, 'match_queued')
      send(a, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      expect((await queuedAgain).type).toBe('match_queued')
    } finally {
      await close(a)
    }
  })

  it('match_cancel ⇒ match_cancelled, KHÔNG timeout', async () => {
    await gateway.close()
    await startGateway(60)
    const a = await connect(A)
    try {
      const queued = waitFor(a, 'match_queued')
      send(a, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      await queued
      const cancelled = waitFor(a, 'match_cancelled')
      send(a, { type: 'match_cancel' })
      expect((await cancelled).type).toBe('match_cancelled')
      const noTimeout = await Promise.race([
        waitFor(a, 'match_timeout', 120).then(() => 'timeout').catch(() => 'ok'),
        new Promise<string>((resolve) => setTimeout(() => resolve('ok'), 150)),
      ])
      expect(noTimeout).toBe('ok')
    } finally {
      await close(a)
    }
  })
})

describe('AC4 — random color injectable', () => {
  it('sau matched, 2 client đi được nước với đúng lượt (B Đen đi trước)', async () => {
    const a = await connect(A)
    const b = await connect(B)
    try {
      send(a, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      const matchedB = waitFor(b, 'matched')
      const snapshotB = waitFor(b, 'snapshot')
      const snapshotA = waitFor(a, 'snapshot')
      send(b, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      expect((await matchedB).type).toBe('matched')
      await snapshotB
      await snapshotA

      // A (Trắng) đi trước ⇒ bị từ chối not_your_turn.
      const errorPromise = waitFor(a, 'error')
      send(a, { type: 'move', col: 7, row: 7, expectedMoveCount: 0 })
      const error = await errorPromise
      if (error.type !== 'error') throw new Error('expected error')
      expect(error.code).toBe('MOVE_REJECTED')
      expect(error.reason).toBe('not_your_turn')

      // B (Đen) đi H08 ⇒ A nhận move.
      const movePromise = waitFor(a, 'move')
      send(b, { type: 'move', col: 7, row: 7, expectedMoveCount: 0 })
      const move = await movePromise
      if (move.type !== 'move') throw new Error('expected move')
      expect(move.player).toBe('black')
    } finally {
      await close(a)
      await close(b)
    }
  })
})
