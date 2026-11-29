/**
 * P0 "Chơi ngay" — handoff SOCKET khi chuyển từ launcher sang LiveRoom.
 *
 * Regression cần chặn: launcher đóng socket sau `matched` ⇒ gateway mark rớt,
 * đối thủ thấy banner "mất kết nối" dù người chơi vừa vào bàn. Luật đúng là
 * DÙNG LẠI CÙNG SOCKET, gửi `join` tiếp — registry.attach thấy previous === socket
 * nên không terminate, không markDisconnected.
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
const HUMAN = '9a14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a22'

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

function waitForPlayerMove(ws: WebSocket, player: 'black' | 'white', timeoutMs = 3000): Promise<ServerMessage> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.off('message', onMessage)
      reject(new Error(`không nhận move ${player}`))
    }, timeoutMs)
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

describe('quick-play socket handoff', () => {
  it('play_ai ⇒ matched ⇒ CÙNG socket join ⇒ snapshot + đi nước được', async () => {
    const ws = await connect()
    try {
      const matched = waitFor(ws, 'matched')
      send(ws, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })
      const m = await matched
      if (m.type !== 'matched') throw new Error('expected matched')
      const code = m.code

      // Launcher KHÔNG close — LiveRoom nhận lại socket và join tiếp.
      const snapshot = waitFor(ws, 'snapshot')
      send(ws, { type: 'join', code })
      const s = await snapshot
      if (s.type !== 'snapshot') throw new Error('expected snapshot')
      expect(s.view.kind).toBe('playing')

      // Registry vẫn giữ đúng 1 subscriber cho player (không duplicate stream).
      expect(gateway.registry.get(code)?.players.size).toBe(1)

      const blackMove = waitFor(ws, 'move')
      send(ws, { type: 'move', col: 7, row: 7, expectedMoveCount: 0 })
      const moved = await blackMove
      if (moved.type !== 'move') throw new Error('expected move')
      expect(moved.player).toBe('black')
      // Đợi AI reply (trắng) xong mới close — tránh timer 80ms chạy sau ctx.close().
      const whiteMove = waitForPlayerMove(ws, 'white')
      const ai = await whiteMove
      if (ai.type !== 'move') throw new Error('expected AI move')
    } finally {
      await close(ws)
    }
  })

  it('socket MỚI join cùng player ⇒ old socket bị terminate (D4), không duplicate', async () => {
    const launcher = await connect()
    const matched = waitFor(launcher, 'matched')
    send(launcher, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })
    const m = await matched
    if (m.type !== 'matched') throw new Error('expected matched')

    const live = await connect()
    const closed = new Promise<void>((resolve) => launcher.once('close', () => resolve()))
    const snapshot = waitFor(live, 'snapshot')
    send(live, { type: 'join', code: m.code })

    const s = await snapshot
    if (s.type !== 'snapshot') throw new Error('expected snapshot')
    await closed // registry.attach terminate socket cũ → đúng D4
    // registry giữ ENDPOINT server (khác object với `live` ở client) — chỉ
    // kiểm số subscriber, không so sánh identity WebSocket qua wire.
    expect(gateway.registry.get(m.code)?.players.size).toBe(1)
    expect(gateway.registry.get(m.code)?.players.has(HUMAN)).toBe(true)

    // Đợi AI reply timer (80ms) chạy xong trước khi đóng DB — nếu không,
    // timer còn chạy sau `ctx.close()` ⇒ "PGlite is closed" lúc teardown.
    const humanMove = waitForPlayerMove(live, 'black')
    const aiReply = waitForPlayerMove(live, 'white')
    send(live, { type: 'move', col: 7, row: 7, expectedMoveCount: 0 })
    await humanMove
    await aiReply
    await close(live)
    await close(launcher)
  })
})
