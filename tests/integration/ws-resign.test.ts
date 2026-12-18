/**
 * Xin thua qua WebSocket — gateway thật + PGlite.
 *
 * Bất biến:
 *  - PvP: người xin thua thua ngay, đối thủ thắng; cả hai nhận `game_over`
 *    `reason='resign'`; DB `status` + `end_reason='resign'` + `ended_at`;
 *    phòng đóng + leaderboard/WCM ghi qua cửa chung (F-08 AC2 / F-18 AC4).
 *  - Khán giả (không phải người chơi) ⇒ `NOT_A_PLAYER`, ván còn nguyên.
 *  - Không ở phòng ⇒ `NOT_IN_ROOM`; phòng chưa có ván ⇒ `GAME_NOT_STARTED`;
 *    ván đã xong ⇒ `GAME_OVER` (KHÔNG phải "chưa bắt đầu").
 *  - Ván AI: người (Đen) xin thua ⇒ Trắng thắng, phòng đóng, KHÔNG
 *    leaderboard/WCM, AI không đi thêm nước nào.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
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
const C = 'cccccccc-dddd-4eee-8fff-000000000000'
const D = 'dddddddd-eeee-4fff-8000-111111111111'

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

async function close(ws: WebSocket | undefined): Promise<void> {
  if (ws === undefined || ws.readyState === WebSocket.CLOSED) return
  await new Promise<void>((resolve) => {
    ws.once('close', () => resolve())
    ws.close()
  })
}

async function poll<T>(read: () => Promise<T | null>, timeoutMs = 5000, stepMs = 40): Promise<T> {
  const deadline = Date.now() + timeoutMs
  for (;;) {
    const value = await read()
    if (value !== null) return value
    if (Date.now() > deadline) throw new Error('hết thời gian chờ DB')
    await new Promise((resolve) => setTimeout(resolve, stepMs))
  }
}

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
    await new Promise((resolve) => setTimeout(resolve, 30))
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

async function gameRow(code: string) {
  const { rows } = await ctx.db.query<{
    game_id: string; status: string; end_reason: string | null; ended_at: Date | null; move_count: number
  }>(
    `SELECT g.id AS game_id, g.status, g.end_reason, g.ended_at, g.move_count
       FROM games g JOIN rooms r ON r.id = g.room_id
      WHERE r.code = $1
      ORDER BY g.started_at DESC LIMIT 1`,
    [code],
  )
  return rows[0]
}

describe('Xin thua — PvP qua WS', () => {
  it('B (Đen) xin thua ⇒ Trắng thắng, cả hai nhận game_over reason=resign, ghi sổ + đóng phòng', async () => {
    const a = await connect(A)
    const b = await connect(B)
    try {
      const code = await matchPvp(a, b)
      const overA = waitFor(a, 'game_over')
      const overB = waitFor(b, 'game_over')
      send(b, { type: 'resign' })
      const [oa, ob] = await Promise.all([overA, overB])
      if (oa.type !== 'game_over' || ob.type !== 'game_over') throw new Error('expected game_over')
      expect(oa).toMatchObject({ code, winner: 'white', reason: 'resign' })
      expect(ob).toMatchObject({ code, winner: 'white', reason: 'resign' })

      const game = await gameRow(code)
      expect(game).toMatchObject({ status: 'white_win', end_reason: 'resign' })
      expect(game?.ended_at).not.toBeNull()

      const roomStatus = await poll(async () => {
        const { rows } = await ctx.db.query<{ status: string }>(
          'SELECT status FROM rooms WHERE code = $1', [code],
        )
        return rows[0]?.status === 'finished' ? rows[0].status : null
      })
      expect(roomStatus).toBe('finished')

      // Leaderboard: Trắng (A) thắng 1, Đen (B) 0 thắng / 1 ván; WCM đếm ván.
      const lb = await poll(async () => {
        const { rows } = await ctx.db.query<{ player_id: string; wins: number; games: number }>(
          'SELECT player_id, wins, games FROM leaderboard_weekly ORDER BY player_id',
        )
        return rows.length === 2 ? rows : null
      })
      expect(lb.find((r) => r.player_id === A)).toMatchObject({ wins: 1, games: 1 })
      expect(lb.find((r) => r.player_id === B)).toMatchObject({ wins: 0, games: 1 })
      const wcm = await ctx.db.query<{ matches: number }>('SELECT matches FROM wcm_daily')
      expect(wcm.rows[0]?.matches).toBe(1)

      // Ván đã xong ⇒ xin thua nữa nhận GAME_OVER (không phải "chưa bắt đầu").
      const err = waitFor(a, 'error')
      send(a, { type: 'resign' })
      const e = await err
      if (e.type !== 'error') throw new Error('expected error')
      expect(e.code).toBe('GAME_OVER')
    } finally {
      await close(a)
      await close(b)
    }
  })

  it('khán giả (không phải người chơi) xin thua ⇒ NOT_A_PLAYER, ván còn playing', async () => {
    const a = await connect(A)
    const b = await connect(B)
    const c = await connect(C)
    try {
      const code = await matchPvp(a, b)
      const snapC = waitFor(c, 'snapshot')
      send(c, { type: 'join', code })
      await snapC

      const err = waitFor(c, 'error')
      send(c, { type: 'resign' })
      const e = await err
      if (e.type !== 'error') throw new Error('expected error')
      expect(e.code).toBe('NOT_A_PLAYER')

      const game = await gameRow(code)
      expect(game?.status).toBe('playing')
      expect(game?.end_reason).toBeNull()
    } finally {
      await close(a)
      await close(b)
      await close(c)
    }
  })

  it('chưa vào phòng ⇒ NOT_IN_ROOM', async () => {
    const d = await connect(D)
    try {
      const err = waitFor(d, 'error')
      send(d, { type: 'resign' })
      const e = await err
      if (e.type !== 'error') throw new Error('expected error')
      expect(e.code).toBe('NOT_IN_ROOM')
    } finally {
      await close(d)
    }
  })

  it('phòng chưa có ván ⇒ GAME_NOT_STARTED', async () => {
    await ctx.db.query(
      `INSERT INTO rooms (code, mode, rule_set, opening_rule, board_size, status, created_by)
       VALUES ('777777', 'realtime', 'vn', 'none', 15, 'waiting', $1)`,
      [D],
    )
    const d = await connect(D)
    try {
      const snap = waitFor(d, 'snapshot')
      send(d, { type: 'join', code: '777777' })
      await snap
      const err = waitFor(d, 'error')
      send(d, { type: 'resign' })
      const e = await err
      if (e.type !== 'error') throw new Error('expected error')
      expect(e.code).toBe('GAME_NOT_STARTED')
    } finally {
      await close(d)
    }
  })
})

describe('Xin thua — ván AI qua WS', () => {
  async function startAi(ws: WebSocket): Promise<string> {
    const matched = waitFor(ws, 'matched')
    const snap = waitFor(ws, 'snapshot')
    send(ws, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })
    const m = await matched
    if (m.type !== 'matched') throw new Error('expected matched')
    await snap
    return m.code
  }

  it('người xin thua ngay ⇒ Trắng thắng reason=resign, phòng đóng, không leaderboard/WCM', async () => {
    const a = await connect(A)
    try {
      const code = await startAi(a)
      const over = waitFor(a, 'game_over')
      send(a, { type: 'resign' })
      const o = await over
      if (o.type !== 'game_over') throw new Error('expected game_over')
      expect(o).toMatchObject({ code, winner: 'white', reason: 'resign' })

      const game = await gameRow(code)
      expect(game).toMatchObject({ status: 'white_win', end_reason: 'resign', move_count: 0 })

      const roomStatus = await poll(async () => {
        const { rows } = await ctx.db.query<{ status: string }>(
          'SELECT status FROM rooms WHERE code = $1', [code],
        )
        return rows[0]?.status === 'finished' ? rows[0].status : null
      })
      expect(roomStatus).toBe('finished')
      expect((await ctx.db.query('SELECT 1 FROM leaderboard_weekly')).rows).toHaveLength(0)
      expect((await ctx.db.query('SELECT 1 FROM wcm_daily')).rows).toHaveLength(0)
    } finally {
      await close(a)
    }
  })

  it('đi 1 nước rồi xin thua trước khi AI trả lời ⇒ AI không đi thêm nước nào', async () => {
    const a = await connect(A)
    try {
      const code = await startAi(a)
      const moveEcho = waitFor(a, 'move')
      send(a, { type: 'move', col: 0, row: 14, expectedMoveCount: 0 })
      const echo = await moveEcho
      if (echo.type !== 'move') throw new Error('expected move')
      expect(echo.player).toBe('black')

      // Theo dõi mọi tin sau game_over để bắt "nước đi ma" của AI.
      const after: ServerMessage[] = []
      a.on('message', (data: Buffer) => {
        after.push(JSON.parse(data.toString()) as ServerMessage)
      })
      const over = waitFor(a, 'game_over')
      send(a, { type: 'resign' })
      const o = await over
      if (o.type !== 'game_over') throw new Error('expected game_over')
      expect(o).toMatchObject({ code, winner: 'white', reason: 'resign' })

      // Chờ quá mốc 80ms (timer AI) + 30ms compute + biên an toàn.
      await new Promise((resolve) => setTimeout(resolve, 350))
      const ghostMoves = after.filter((m) => m.type === 'move')
      expect(ghostMoves).toHaveLength(0)

      const game = await gameRow(code)
      expect(game).toMatchObject({ status: 'white_win', end_reason: 'resign', move_count: 1 })
      const roomStatus = await poll(async () => {
        const { rows } = await ctx.db.query<{ status: string }>(
          'SELECT status FROM rooms WHERE code = $1', [code],
        )
        return rows[0]?.status === 'finished' ? rows[0].status : null
      })
      expect(roomStatus).toBe('finished')
      expect((await ctx.db.query('SELECT 1 FROM leaderboard_weekly')).rows).toHaveLength(0)
      expect((await ctx.db.query('SELECT 1 FROM wcm_daily')).rows).toHaveLength(0)
    } finally {
      await close(a)
    }
  })
})
