/**
 * Chat nhanh qua WebSocket — gateway thật + PGlite.
 *
 * Bất biến:
 *   - PvP: câu chat của người chơi tới MỌI thành viên phòng (2 người + khán
 *     giả) với `id` + MÀU quân; khung gửi đi KHÔNG chứa UUID nào.
 *   - `id` lạ bị parser từ chối, không broadcast; văn bản tự do không đi đâu.
 *   - Khán giả đọc được nhưng gửi ⇒ NOT_A_PLAYER; chưa vào phòng ⇒ NOT_IN_ROOM.
 *   - Ván AI ⇒ INVALID_MESSAGE (không có người ở đầu bên kia).
 *   - Quá CHAT_LIMIT câu/10s ⇒ CHAT_RATE_LIMITED, câu vượt không broadcast.
 *   - Ván đã xong ⇒ GAME_OVER (không phải "chưa bắt đầu"); phòng chờ không ván
 *     ⇒ GAME_NOT_STARTED.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { WebSocket } from 'ws'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { CHAT_LIMIT, createGateway, type GatewayHandle } from '../../src/server/ws/gateway'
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
const C = 'cccccccc-dddd-4eee-8fff-000000000000'
const D = 'dddddddd-eeee-4fff-8000-111111111111'
const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i

let ctx: TestDb
let gateway: GatewayHandle
let baseUrl: string
let codeSeq = 0
const aiCompute = vi.fn()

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

function closeWs(ws: WebSocket | undefined): Promise<void> {
  if (ws === undefined || ws.readyState === WebSocket.CLOSED) return Promise.resolve()
  return new Promise<void>((resolve) => {
    ws.once('close', () => resolve())
    ws.close()
  })
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, A)
  await ensurePlayer(ctx.db, B)
  await ensurePlayer(ctx.db, C)
  await ensurePlayer(ctx.db, D)
  codeSeq = 0
  aiCompute.mockReset()
  aiCompute.mockImplementation(async () => {
    await sleep(20)
    return { row: 0, col: 0 }
  })
  gateway = await createGateway({
    db: ctx.db,
    config: CONFIG,
    port: 0,
    host: '127.0.0.1',
    matchTimeoutMs: 2000,
    randomInt: () => 1, // A = Trắng, B = Đen
    codeGenerator: () => ++codeSeq % 1_000_000,
    aiCompute: (state, ruleset) => aiCompute(state, ruleset),
  })
  const address = gateway.httpServer.address()
  if (address === null || typeof address === 'string') throw new Error('no address')
  baseUrl = `ws://127.0.0.1:${address.port}`
})

afterEach(async () => {
  await gateway.close()
  await ctx.close()
})

/** Ghép A (Trắng) + B (Đen) vào một bàn PvP thật, trả code phòng. */
async function matchPvp(a: WebSocket, b: WebSocket): Promise<string> {
  const queued = waitFor(a, 'match_queued')
  send(a, { type: 'match', ruleSet: 'vn', boardSize: 15 })
  await queued
  const matchedA = waitFor(a, 'matched')
  const matchedB = waitFor(b, 'matched')
  const snapA = waitFor(a, 'snapshot')
  const snapB = waitFor(b, 'snapshot')
  send(b, { type: 'match', ruleSet: 'vn', boardSize: 15 })
  const [ma, mb] = await Promise.all([matchedA, matchedB])
  if (ma.type !== 'matched' || mb.type !== 'matched') throw new Error('expected matched')
  expect(ma.color).toBe('white')
  expect(mb.color).toBe('black')
  await Promise.all([snapA, snapB])
  return ma.code
}

describe('Chat nhanh — PvP qua WS', () => {
  it('câu của A tới cả A, B và khán giả C; chỉ có id + màu quân, không UUID', async () => {
    const a = await connect(A)
    const b = await connect(B)
    const c = await connect(C)
    try {
      const code = await matchPvp(a, b)
      const snapC = waitFor(c, 'snapshot')
      send(c, { type: 'join', code })
      await snapC

      // Bắt khung THÔ tới C để chắc chắn không có UUID nào trong payload.
      const rawFrames: string[] = []
      c.on('message', (data: Buffer) => rawFrames.push(data.toString()))

      const gotA = waitFor(a, 'chat')
      const gotB = waitFor(b, 'chat')
      const gotC = waitFor(c, 'chat')
      send(a, { type: 'chat', id: 'nice_move' }) // A là Trắng
      const [ca, cb, cc] = await Promise.all([gotA, gotB, gotC])
      for (const msg of [ca, cb, cc]) {
        if (msg.type !== 'chat') throw new Error('expected chat')
        expect(msg).toEqual({ type: 'chat', code, id: 'nice_move', player: 'white' })
      }
      const rawChat = rawFrames.find((frame) => frame.includes('"type":"chat"'))
      expect(rawChat).toBeDefined()
      expect(rawChat).not.toMatch(UUID_RE)
      expect(rawChat).not.toContain(A)
      expect(rawChat).not.toContain(B)

      // B (Đen) trả lời.
      const gotA2 = waitFor(a, 'chat')
      const gotC2 = waitFor(c, 'chat')
      send(b, { type: 'chat', id: 'good_game' })
      const [ca2, cc2] = await Promise.all([gotA2, gotC2])
      if (ca2.type !== 'chat' || cc2.type !== 'chat') throw new Error('expected chat')
      expect(ca2).toEqual({ type: 'chat', code, id: 'good_game', player: 'black' })
      expect(cc2).toEqual({ type: 'chat', code, id: 'good_game', player: 'black' })
    } finally {
      await closeWs(a)
      await closeWs(b)
      await closeWs(c)
    }
  })

  it('id lạ ⇒ INVALID_MESSAGE và không ai nhận chat', async () => {
    const a = await connect(A)
    const b = await connect(B)
    try {
      await matchPvp(a, b)
      const framesOnB: ServerMessage[] = []
      b.on('message', (data: Buffer) => framesOnB.push(JSON.parse(data.toString()) as ServerMessage))

      const err = waitFor(a, 'error')
      send(a, { type: 'chat', id: '<script>alert(1)</script>', text: 'chào' })
      const e = await err
      if (e.type !== 'error') throw new Error('expected error')
      expect(e.code).toBe('INVALID_MESSAGE')

      await sleep(150)
      expect(framesOnB.filter((m) => m.type === 'chat')).toHaveLength(0)
    } finally {
      await closeWs(a)
      await closeWs(b)
    }
  })

  it('khán giả gửi ⇒ NOT_A_PLAYER; chưa vào phòng ⇒ NOT_IN_ROOM; phòng chờ ⇒ GAME_NOT_STARTED', async () => {
    const a = await connect(A)
    const b = await connect(B)
    const c = await connect(C)
    const d = await connect(D)
    try {
      const code = await matchPvp(a, b)
      const snapC = waitFor(c, 'snapshot')
      send(c, { type: 'join', code })
      await snapC

      const framesOnB: ServerMessage[] = []
      b.on('message', (data: Buffer) => framesOnB.push(JSON.parse(data.toString()) as ServerMessage))

      const errC = waitFor(c, 'error')
      send(c, { type: 'chat', id: 'hello' })
      const ec = await errC
      if (ec.type !== 'error') throw new Error('expected error')
      expect(ec.code).toBe('NOT_A_PLAYER')

      const errD = waitFor(d, 'error')
      send(d, { type: 'chat', id: 'hello' })
      const ed = await errD
      if (ed.type !== 'error') throw new Error('expected error')
      expect(ed.code).toBe('NOT_IN_ROOM')

      await sleep(100)
      expect(framesOnB.filter((m) => m.type === 'chat')).toHaveLength(0)

      // Phòng chờ (chưa có ván) ⇒ GAME_NOT_STARTED.
      await ctx.db.query(
        `INSERT INTO rooms (code, mode, rule_set, opening_rule, board_size, status, created_by)
         VALUES ('777777', 'realtime', 'vn', 'none', 15, 'waiting', $1)`,
        [D],
      )
      const snapD = waitFor(d, 'snapshot')
      send(d, { type: 'join', code: '777777' })
      await snapD
      const errD2 = waitFor(d, 'error')
      send(d, { type: 'chat', id: 'hello' })
      const ed2 = await errD2
      if (ed2.type !== 'error') throw new Error('expected error')
      expect(ed2.code).toBe('GAME_NOT_STARTED')
    } finally {
      await closeWs(a)
      await closeWs(b)
      await closeWs(c)
      await closeWs(d)
    }
  })

  it('ván đã xong (xin thua) ⇒ chat nhận GAME_OVER, không phải "chưa bắt đầu"', async () => {
    const a = await connect(A)
    const b = await connect(B)
    try {
      await matchPvp(a, b)
      const overA = waitFor(a, 'game_over')
      const overB = waitFor(b, 'game_over')
      send(b, { type: 'resign' })
      await Promise.all([overA, overB])

      const err = waitFor(b, 'error')
      send(b, { type: 'chat', id: 'good_game' })
      const e = await err
      if (e.type !== 'error') throw new Error('expected error')
      expect(e.code).toBe('GAME_OVER')
    } finally {
      await closeWs(a)
      await closeWs(b)
    }
  })

  it(`quá ${CHAT_LIMIT} câu / 10s ⇒ CHAT_RATE_LIMITED, câu vượt không broadcast`, async () => {
    const a = await connect(A)
    const b = await connect(B)
    try {
      await matchPvp(a, b)
      const framesOnB: ServerMessage[] = []
      b.on('message', (data: Buffer) => framesOnB.push(JSON.parse(data.toString()) as ServerMessage))

      for (let i = 0; i < CHAT_LIMIT; i += 1) {
        const gotB = waitFor(b, 'chat')
        send(a, { type: 'chat', id: 'hello' })
        await gotB
      }
      expect(framesOnB.filter((m) => m.type === 'chat')).toHaveLength(CHAT_LIMIT)

      const err = waitFor(a, 'error')
      send(a, { type: 'chat', id: 'hello' })
      const e = await err
      if (e.type !== 'error') throw new Error('expected error')
      expect(e.code).toBe('CHAT_RATE_LIMITED')

      await sleep(150)
      expect(framesOnB.filter((m) => m.type === 'chat')).toHaveLength(CHAT_LIMIT)
    } finally {
      await closeWs(a)
      await closeWs(b)
    }
  })
})

describe('Chat nhanh — ván AI', () => {
  it('gửi chat trong ván AI ⇒ INVALID_MESSAGE, không broadcast', async () => {
    const a = await connect(A)
    try {
      const matched = waitFor(a, 'matched')
      const snap = waitFor(a, 'snapshot')
      send(a, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })
      await matched
      await snap

      const err = waitFor(a, 'error')
      send(a, { type: 'chat', id: 'hello' })
      const e = await err
      if (e.type !== 'error') throw new Error('expected error')
      expect(e.code).toBe('INVALID_MESSAGE')
    } finally {
      await closeWs(a)
    }
  })
})
