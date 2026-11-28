/**
 * Story 6-3 AC5 — gateway gọi `aiCompute` (không gọi chooseMove trực tiếp),
 * AI vẫn trả lời đúng sau nước của người.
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

function waitFor(ws: WebSocket, type: string, timeoutMs = 4000): Promise<ServerMessage> {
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
    }, 4000)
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

describe('AC5 — gateway dùng aiCompute', () => {
  let computeCalls = 0
  let lastRuleset = ''

  beforeEach(async () => {
    computeCalls = 0
    lastRuleset = ''
    ctx = await freshDb()
    await migrate(ctx.db, MIGRATIONS_DIR)
    await ensurePlayer(ctx.db, HUMAN)
    seq = 0
    gateway = await createGateway({
      db: ctx.db, config: CONFIG, port: 0, host: '127.0.0.1',
      codeGenerator: () => ++seq % 1_000_000,
      aiCompute: async (state: GameState, ruleset) => {
        computeCalls += 1
        lastRuleset = ruleset
        // Trả ô trống xa quân human — đủ để gateway commit được.
        for (let row = 0; row < state.boardSize; row += 1) {
          for (let col = 0; col < state.boardSize; col += 1) {
            if (state.board[row]?.[col] === null) {
              return { row, col } as Position
            }
          }
        }
        return null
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

  it('aiCompute được gọi 1 lần sau nước human; AI commit vào move_log', async () => {
    const ws = await connect()
    try {
      const matched = waitFor(ws, 'matched')
      const snapshot = waitFor(ws, 'snapshot')
      ws.send(JSON.stringify({ type: 'play_ai', ruleSet: 'vn', boardSize: 15 }))
      await matched
      await snapshot

      const humanMove = waitForPlayerMove(ws, 'black')
      const aiMove = waitForPlayerMove(ws, 'white')
      ws.send(JSON.stringify({ type: 'move', col: 7, row: 7, expectedMoveCount: 0 }))
      await humanMove
      const ai = await aiMove
      if (ai.type !== 'move') throw new Error('expected move')

      expect(computeCalls).toBe(1)
      expect(lastRuleset).toBe('vn')
      expect(ai.moveNumber).toBe(2)

      const { rows } = await ctx.db.query<{ move_count: number }>(
        'SELECT move_count FROM games ORDER BY started_at DESC LIMIT 1',
      )
      expect(rows[0]?.move_count).toBe(2)
    } finally {
      await close(ws)
    }
  })
})
