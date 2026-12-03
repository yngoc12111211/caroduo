/**
 * Hồi quy 2026-12-03 — ván AI kết thúc phải ĐÓNG PHÒNG.
 *
 * ── Lỗi gốc ──────────────────────────────────────────────────────────────
 * Nhánh AI trong gateway (`aiTimers` → `commitAiMove`) khi `simulated.outcome`
 * khác `continue` chỉ `broadcast` `game_over` rồi thôi. Nhánh người đi thì gọi
 * `recordFinishedGame`, nhánh AI thì không.
 *
 * Hệ quả: `rooms.status` của mọi phòng ván AI thắng/thua/hòa kẹt ở `'playing'`
 * vĩnh viễn. Partial unique index `idx_rooms_code_active` chỉ nhả mã khi phòng
 * sang `finished`/`expired` ⇒ mã phòng ván AI bị giữ MÃI MÃI, dù ván đã xong và
 * không còn gì để chơi. Không có job nào dọn được: `expireStaleRooms` cố ý bỏ
 * qua ván AI (người chơi có thể quay lại), `abandonStaleGames` chỉ đụng ván
 * `playing`.
 *
 * Đo trên DB thật lúc phát hiện: 47 ván AI `playing` + phòng tương ứng, và chỉ
 * 1 ván AI từng đóng được phòng (nhờ đường REST khác).
 *
 * ── Điều KHÔNG được thay đổi ─────────────────────────────────────────────
 * Ván AI không tính leaderboard và không tính WCM (F-11 AC2 / F-14 AC4).
 * `applyGameFinished` tự lọc bằng `AI_EXCLUDED`, nên gọi nó cho ván AI là an
 * toàn — nhưng test dưới đây khoá luôn điều đó để không ai "sửa" bằng cách bỏ
 * bộ lọc is_ai.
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
import type { GameState, Position } from '../../src/shared/types'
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

function waitForPlayerMove(ws: WebSocket, player: 'black' | 'white'): Promise<ServerMessage> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.off('message', onMessage)
      reject(new Error(`không nhận move ${player}`))
    }, 5000)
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

/** Chờ DB tới trạng thái mong muốn (applyGameFinished chạy nền sau broadcast). */
async function poll<T>(
  read: () => Promise<T | null>,
  timeoutMs = 5000,
  stepMs = 50,
): Promise<T> {
  const deadline = Date.now() + timeoutMs
  for (;;) {
    const value = await read()
    if (value !== null) return value
    if (Date.now() > deadline) throw new Error('hết thời gian chờ DB')
    await new Promise((resolve) => setTimeout(resolve, stepMs))
  }
}

/**
 * AI đặt quân theo hàng 0, cột 0→4. Người chơi đặt cách quãng ở hàng 14
 * (cột 0,2,4,6,8) để KHÔNG tự tạo 5 quân liền.
 */
async function winForAi(state: GameState): Promise<Position | null> {
  let whiteStones = 0
  for (let row = 0; row < state.boardSize; row += 1) {
    for (let col = 0; col < state.boardSize; col += 1) {
      if (state.board[row]?.[col] === 'white') whiteStones += 1
    }
  }
  const target: Position = { row: 0, col: whiteStones }
  return state.board[target.row]?.[target.col] === null ? target : null
}

describe('ván AI kết thúc ⇒ phòng phải đóng (2026-12-03)', () => {
  beforeEach(async () => {
    ctx = await freshDb()
    await migrate(ctx.db, MIGRATIONS_DIR)
    await ensurePlayer(ctx.db, HUMAN)
    seq = 0
    gateway = await createGateway({
      db: ctx.db,
      config: CONFIG,
      port: 0,
      host: '127.0.0.1',
      codeGenerator: () => ++seq % 1_000_000,
      aiCompute: winForAi,
    })
    const address = gateway.httpServer.address()
    if (address === null || typeof address === 'string') throw new Error('no address')
    baseUrl = `ws://127.0.0.1:${address.port}`
  })

  afterEach(async () => {
    await gateway.close()
    await ctx.close()
  })

  it('AI thắng 5 quân ⇒ rooms.status=finished, game white_win, mã phòng dùng lại được', async () => {
    const ws = await connect()
    try {
      const matched = waitFor(ws, 'matched')
      const snapshot = waitFor(ws, 'snapshot')
      ws.send(JSON.stringify({ type: 'play_ai', ruleSet: 'vn', boardSize: 15 }))
      const m = await matched
      if (m.type !== 'matched') throw new Error('expected matched')
      const code = m.code
      await snapshot

      // Người đi 5 nước cách quãng; AI đi 5 nước liền hàng 0 ⇒ AI thắng ở nước 10.
      // `game_over` có thể tới NGAY sau nước AI cuối, nên listener phải đăng ký
      // TRƯỚC vòng lặp — đăng ký sau là mất message (race).
      const overPromise = waitFor(ws, 'game_over')
      const humanCols = [0, 2, 4, 6, 8]
      let moveNumber = 0
      for (let i = 0; i < humanCols.length; i += 1) {
        const humanMove = waitForPlayerMove(ws, 'black')
        const aiMove = waitForPlayerMove(ws, 'white')
        ws.send(JSON.stringify({
          type: 'move', col: humanCols[i], row: 14, expectedMoveCount: moveNumber,
        }))
        const h = await humanMove
        if (h.type !== 'move') throw new Error('expected human move')
        moveNumber = h.moveNumber
        const a = await aiMove
        if (a.type !== 'move') throw new Error('expected ai move')
        moveNumber = a.moveNumber
      }

      const over = await overPromise
      if (over.type !== 'game_over') throw new Error('expected game_over')
      expect(over.winner).toBe('white')
      expect(over.reason).toBe('five')

      // ĐÂY là thứ trước đây không bao giờ xảy ra với ván AI.
      const game = await poll(async () => {
        const { rows } = await ctx.db.query<{ status: string; room_id: string }>(
          'SELECT status, room_id FROM games WHERE is_ai = true ORDER BY started_at DESC LIMIT 1',
        )
        return rows[0]?.status === 'white_win' ? rows[0] : null
      })
      expect(game.status).toBe('white_win')

      const roomStatus = await poll(async () => {
        const { rows } = await ctx.db.query<{ status: string }>(
          'SELECT status FROM rooms WHERE id = $1', [game.room_id],
        )
        return rows[0]?.status === 'finished' ? rows[0].status : null
      })
      expect(roomStatus).toBe('finished')

      // Mã phòng đã nhả ⇒ dùng lại được cho phòng mới (partial unique index).
      const { rows: codeRows } = await ctx.db.query<{ code: string }>(
        'SELECT code FROM rooms WHERE id = $1', [game.room_id],
      )
      const reused = await ctx.db.query<{ id: string }>(
        `INSERT INTO rooms (code, mode, rule_set, opening_rule, board_size, status, created_by)
         VALUES ($1, 'realtime', 'vn', 'none', 15, 'waiting', $2) RETURNING id`,
        [codeRows[0]?.code, HUMAN],
      )
      expect(reused.rows).toHaveLength(1)
      expect(code).toBeTruthy()
    } finally {
      await close(ws)
    }
  })

  it('ván AI thắng KHÔNG ghi leaderboard và KHÔNG ghi WCM (F-11 AC2 / F-14 AC4)', async () => {
    const ws = await connect()
    try {
      const matched = waitFor(ws, 'matched')
      const snapshot = waitFor(ws, 'snapshot')
      ws.send(JSON.stringify({ type: 'play_ai', ruleSet: 'vn', boardSize: 15 }))
      await matched
      await snapshot

      let moveNumber = 0
      const overPromise = waitFor(ws, 'game_over')
      for (const col of [0, 2, 4, 6, 8]) {
        const humanMove = waitForPlayerMove(ws, 'black')
        const aiMove = waitForPlayerMove(ws, 'white')
        ws.send(JSON.stringify({ type: 'move', col, row: 14, expectedMoveCount: moveNumber }))
        const h = await humanMove
        if (h.type !== 'move') throw new Error('expected human move')
        moveNumber = h.moveNumber
        const a = await aiMove
        if (a.type !== 'move') throw new Error('expected ai move')
        moveNumber = a.moveNumber
      }
      await overPromise
      await poll(async () => {
        const { rows } = await ctx.db.query<{ n: number }>(
          "SELECT count(*)::int AS n FROM games WHERE is_ai = true AND status = 'white_win'",
        )
        return (rows[0]?.n ?? 0) > 0 ? true : null
      })

      const { rows: lb } = await ctx.db.query<{ n: number }>(
        'SELECT count(*)::int AS n FROM leaderboard_weekly',
      )
      expect(lb[0]?.n).toBe(0)

      const { rows: wcm } = await ctx.db.query<{ n: number }>(
        'SELECT count(*)::int AS n FROM wcm_daily',
      )
      expect(wcm[0]?.n).toBe(0)
    } finally {
      await close(ws)
    }
  })
})
