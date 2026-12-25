/**
 * Turn timer qua WebSocket — gateway thật + PGlite.
 *
 * Bất biến:
 *  - PvP realtime bật `turn_seconds` quá hạn ⇒ sweep tự kết thúc ván:
 *    `move_count` chẵn ⇒ Trắng thắng (`white_win`), `end_reason='timeout'`,
 *    cả hai người chơi nhận `game_over {code, winner, reason:'timeout'}`,
 *    phòng đóng + leaderboard/WCM ghi qua cửa chung `applyGameFinished`.
 *  - Nước đi mới ghi `last_move_at` ⇒ đẩy hạn lên `turn_seconds` kể từ nước
 *    đó (không còn tính từ `started_at`).
 *  - `turn_seconds = 0` ⇒ không bao giờ hết giờ.
 *  - Sweep lúc startup (trước `listen`, registry rỗng) vẫn ghi sổ + đóng
 *    phòng cho ván đã quá hạn trong lúc gateway tắt.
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
const SWEEP_MS = 50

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

function waitFor(ws: WebSocket, type: string, timeoutMs = 5000): Promise<ServerMessage> {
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

async function openGateway(): Promise<GatewayHandle> {
  const handle = await createGateway({
    db: ctx.db,
    config: CONFIG,
    port: 0,
    host: '127.0.0.1',
    matchTimeoutMs: 2000,
    randomInt: () => 1, // A = Trắng, B = Đen
    codeGenerator: () => ++codeSeq % 1_000_000,
    aiCompute: (state, ruleset) => aiCompute(state, ruleset),
    turnSweepIntervalMs: SWEEP_MS,
  })
  const address = handle.httpServer.address()
  if (address === null || typeof address === 'string') throw new Error('no address')
  baseUrl = `ws://127.0.0.1:${address.port}`
  return handle
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, A)
  await ensurePlayer(ctx.db, B)
  codeSeq = 0
  aiCompute.mockReset()
  gateway = await openGateway()
})

afterEach(async () => {
  await gateway.close()
  await ctx.close()
})

/** Ghép A (Trắng) + B (Đen) vào một bàn PvP realtime thật, trả code phòng. */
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
    game_id: string
    status: string
    end_reason: string | null
    ended_at: Date | null
    move_count: number
  }>(
    `SELECT g.id AS game_id, g.status, g.end_reason, g.ended_at, g.move_count
       FROM games g JOIN rooms r ON r.id = g.room_id
      WHERE r.code = $1`,
    [code],
  )
  return rows[0]
}

async function roomStatus(code: string) {
  const { rows } = await ctx.db.query<{ status: string }>(
    'SELECT status FROM rooms WHERE code = $1',
    [code],
  )
  return rows[0]?.status
}

describe('sweep hết giờ lượt qua gateway', () => {
  it('PvP realtime quá hạn ⇒ cả hai nhận game_over reason=timeout, Trắng thắng, ghi sổ + đóng phòng', async () => {
    const a = await connect(A)
    const b = await connect(B)
    try {
      const code = await matchPvp(a, b)

      const overA = waitFor(a, 'game_over')
      const overB = waitFor(b, 'game_over')
      await ctx.db.query(
        `UPDATE rooms SET turn_seconds = 15 WHERE code = $1`, [code],
      )
      await ctx.db.query(
        `UPDATE games SET started_at = now() - interval '20 seconds'
          WHERE room_id = (SELECT id FROM rooms WHERE code = $1)`,
        [code],
      )

      const [oa, ob] = await Promise.all([overA, overB])
      expect(oa).toMatchObject({ type: 'game_over', code, winner: 'white', reason: 'timeout' })
      expect(ob).toMatchObject({ type: 'game_over', code, winner: 'white', reason: 'timeout' })

      const row = await poll(async () => {
        const r = await gameRow(code)
        return r?.status === 'white_win' ? r : null
      })
      expect(row).toMatchObject({ status: 'white_win', end_reason: 'timeout', move_count: 0 })
      expect(row?.ended_at).not.toBeNull()

      const closed = await poll(async () => {
        const s = await roomStatus(code)
        return s === 'finished' ? s : null
      })
      expect(closed).toBe('finished')

      // Leaderboard + WCM ghi qua cửa chung (F-08 AC2 / F-18 AC4).
      const lb = await poll(async () => {
        const { rows } = await ctx.db.query<{ player_id: string; wins: number; games: number }>(
          'SELECT player_id, wins, games FROM leaderboard_weekly ORDER BY player_id',
        )
        return rows.length === 2 ? rows : null
      })
      expect(lb.find((r) => r.player_id === A)).toMatchObject({ wins: 1, games: 1 })
      expect(lb.find((r) => r.player_id === B)).toMatchObject({ wins: 0, games: 1 })
      const wcm = await poll(async () => {
        const { rows } = await ctx.db.query<{ matches: number }>('SELECT matches FROM wcm_daily')
        return rows[0]?.matches === 1 ? rows[0] : null
      })
      expect(wcm.matches).toBe(1)
    } finally {
      await close(a)
      await close(b)
    }
  })

  it('nước đi mới reset hạn: started_at cũ 1 giờ vẫn không hết giờ khi last_move_at mới', async () => {
    const a = await connect(A)
    const b = await connect(B)
    const seenByA: ServerMessage[] = []
    const seenByB: ServerMessage[] = []
    try {
      const code = await matchPvp(a, b)
      a.on('message', (data: Buffer) => seenByA.push(JSON.parse(data.toString()) as ServerMessage))
      b.on('message', (data: Buffer) => seenByB.push(JSON.parse(data.toString()) as ServerMessage))

      // Bật 15 giây nhưng ván mới chỉ mới bắt đầu ⇒ chưa hết.
      await ctx.db.query(`UPDATE rooms SET turn_seconds = 15 WHERE code = $1`, [code])

      // Đen (B) đi nước đầu ⇒ ghi last_move_at = now().
      const echo = waitFor(b, 'move')
      send(b, { type: 'move', col: 7, row: 7, expectedMoveCount: 0 })
      await echo

      // started_at lùi 1 giờ: nếu hạn vẫn tính từ started_at thì đã hết giờ oan.
      await ctx.db.query(
        `UPDATE games SET started_at = now() - interval '1 hour'
          WHERE room_id = (SELECT id FROM rooms WHERE code = $1)`,
        [code],
      )
      await new Promise((resolve) => setTimeout(resolve, SWEEP_MS * 4))
      expect(await gameRow(code)).toMatchObject({ status: 'playing', move_count: 1 })
      expect(seenByA.filter((m) => m.type === 'game_over')).toEqual([])
      expect(seenByB.filter((m) => m.type === 'game_over')).toEqual([])

      // Giờ đẩy nước cuối lùi 20 giây ⇒ tới lượt Trắng (move_count lẻ) ⇒ Đen thắng.
      const overA = waitFor(a, 'game_over')
      const overB = waitFor(b, 'game_over')
      await ctx.db.query(
        `UPDATE games SET last_move_at = now() - interval '20 seconds'
          WHERE room_id = (SELECT id FROM rooms WHERE code = $1)`,
        [code],
      )
      const [oa, ob] = await Promise.all([overA, overB])
      expect(oa).toMatchObject({ code, winner: 'black', reason: 'timeout' })
      expect(ob).toMatchObject({ code, winner: 'black', reason: 'timeout' })
      expect(await gameRow(code)).toMatchObject({
        status: 'black_win', end_reason: 'timeout', move_count: 1,
      })
    } finally {
      await close(a)
      await close(b)
    }
  })

  it('turn_seconds = 0 (tắt) ⇒ không bao giờ hết giờ dù ván đã mở 1 giờ', async () => {
    const a = await connect(A)
    const b = await connect(B)
    try {
      const code = await matchPvp(a, b)
      await ctx.db.query(
        `UPDATE games SET started_at = now() - interval '1 hour'
          WHERE room_id = (SELECT id FROM rooms WHERE code = $1)`,
        [code],
      )
      await new Promise((resolve) => setTimeout(resolve, SWEEP_MS * 4))
      expect(await gameRow(code)).toMatchObject({ status: 'playing', end_reason: null })
      expect(await roomStatus(code)).toBe('playing')
    } finally {
      await close(a)
      await close(b)
    }
  })

  it('sweep lúc startup (chưa có socket): ván quá hạn từ lần chạy trước vẫn được ghi sổ + đóng phòng', async () => {
    await gateway.close()
    // A mở phòng realtime có đồng hồ 15 giây, ván Đen đi trước đã quá hạn.
    const { rows } = await ctx.db.query<{ id: string }>(
      `INSERT INTO rooms (code, mode, rule_set, opening_rule, board_size, status,
                          created_by, turn_seconds)
       VALUES ('654321', 'realtime', 'vn', 'none', 15, 'playing', $1, 15)
       RETURNING id`,
      [A],
    )
    const roomId = rows[0]?.id
    if (roomId === undefined) throw new Error('expected room')
    await ctx.db.query(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, board_size,
                          status, started_at, move_count, is_ai)
       VALUES ($1, $2, $3, 'vn', 15, 'playing', now() - interval '30 seconds', 0, false)`,
      [roomId, B, A],
    )

    gateway = await openGateway()

    const row = await poll(async () => {
      const r = await gameRow('654321')
      return r?.status === 'white_win' ? r : null
    })
    expect(row).toMatchObject({ status: 'white_win', end_reason: 'timeout' })
    const closed = await poll(async () => {
      const s = await roomStatus('654321')
      return s === 'finished' ? s : null
    })
    expect(closed).toBe('finished')
    const lb = await poll(async () => {
      const { rows: lbRows } = await ctx.db.query<{ player_id: string; wins: number; games: number }>(
        'SELECT player_id, wins, games FROM leaderboard_weekly ORDER BY player_id',
      )
      return lbRows.length === 2 ? lbRows : null
    })
    expect(lb.find((r) => r.player_id === A)).toMatchObject({ wins: 1, games: 1 })
  })
})
