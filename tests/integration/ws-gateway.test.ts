/**
 * Story 4-1 AC1–AC6 — E2E WebSocket thật + PGlite thật.
 *
 * Gateway nhận Db inject (D6) — KHÔNG cần Docker. Cookie được ký bằng
 * `signPlayerId` (3-1), gửi qua header upgrade như browser.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { WebSocket } from 'ws'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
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
const P1 = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const P2 = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const CODE = '123456'

let ctx: TestDb
let gateway: GatewayHandle
let baseUrl: string

async function makeRoom(ruleSet = 'vn', opening = 'none') {
  return createRoom(ctx.db, {
    mode: 'realtime',
    ruleSet: ruleSet as 'vn' | 'freestyle',
    opening: opening as 'none',
    boardSize: 15,
    creatorId: P1,
    codeGenerator: () => 123_456,
  })
}

async function makeGame(roomId: string, moveLog: string) {
  await ctx.db.query(
    `INSERT INTO games (room_id, rule_set, opening_rule, board_size, move_log, status, started_at)
     VALUES ($1, 'vn', 'none', 15, $2, 'playing', now())`,
    [roomId, moveLog],
  )
}

async function count(table: string): Promise<number> {
  const { rows } = await ctx.db.query<{ count: number }>(
    `SELECT count(*)::int AS count FROM ${table}`,
  )
  return rows[0]?.count ?? -1
}

/** Mở socket với cookie đã ký. cookie=null ⇒ handshake KHÔNG cookie. */
function connect(cookie: string | null): Promise<WebSocket> {
  const headers = cookie === null ? {} : { Cookie: `${COOKIE_NAME}=${cookie}` }
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(baseUrl, { headers })
    ws.once('open', () => resolve(ws))
    ws.once('error', reject)
  })
}

function send(ws: WebSocket, payload: unknown): void {
  ws.send(JSON.stringify(payload))
}

/** Đợi message có `type` chỉ định, bỏ qua các message khác (peer_joined...). */
function waitFor(ws: WebSocket, type: string, timeoutMs = 4000): Promise<ServerMessage> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.off('message', onMessage)
      reject(new Error(`không nhận được ${type} trong ${timeoutMs}ms`))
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

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, P1)
  await ensurePlayer(ctx.db, P2)
  gateway = await createGateway({ db: ctx.db, config: CONFIG, port: 0, host: '127.0.0.1' })
  const address = gateway.httpServer.address()
  if (address === null || typeof address === 'string') throw new Error('no address')
  baseUrl = `ws://127.0.0.1:${address.port}`
})

afterEach(async () => {
  await gateway.close()
  await ctx.close()
})

describe('AC1 — handshake auth cookie', () => {
  it('KHÔNG cookie ⇒ handshake bị từ chối', async () => {
    await expect(connect(null)).rejects.toThrow()
  })

  it('cookie chữ ký sai ⇒ handshake bị từ chối', async () => {
    await expect(connect(`${P1}.deadbeef`)).rejects.toThrow()
  })

  it('cookie hợp lệ ⇒ kết nối + ping/pong vẫn chạy (1-1)', async () => {
    const ws = await connect(signPlayerId(CONFIG, P1))
    try {
      const pong = waitFor(ws, 'pong')
      send(ws, { type: 'ping' })
      expect((await pong).type).toBe('pong')
    } finally {
      await close(ws)
    }
  })
})

describe('AC2/AC3 — hydrate từ DB, kể cả registry rỗng', () => {
  it('game playing replay đúng H08J08', async () => {
    const room = await makeRoom()
    await makeGame(room.id, 'H08J08')
    expect(gateway.registry.size).toBe(0)

    const ws = await connect(signPlayerId(CONFIG, P1))
    try {
      const snapshotPromise = waitFor(ws, 'snapshot')
      send(ws, { type: 'join', code: CODE })
      const snapshot = await snapshotPromise
      expect(snapshot.type).toBe('snapshot')
      if (snapshot.type !== 'snapshot') throw new Error('expected snapshot')
      expect(snapshot.code).toBe(CODE)
      expect(snapshot.view.kind).toBe('playing')
      if (snapshot.view.kind !== 'playing') throw new Error('expected playing view')
      expect(snapshot.view.state.board[7]?.[7]).toBe('black')
      expect(snapshot.view.state.board[7]?.[9]).toBe('white')
      expect(snapshot.view.state.moves).toHaveLength(2)
    } finally {
      await close(ws)
    }
  })

  it('simulate restart: gateway mới registry rỗng vẫn hydrate đúng', async () => {
    const room = await makeRoom()
    await makeGame(room.id, 'H08')
    await gateway.close()

    gateway = await createGateway({ db: ctx.db, config: CONFIG, port: 0, host: '127.0.0.1' })
    const address = gateway.httpServer.address()
    if (address === null || typeof address === 'string') throw new Error('no address')
    baseUrl = `ws://127.0.0.1:${address.port}`
    expect(gateway.registry.size).toBe(0)

    const ws = await connect(signPlayerId(CONFIG, P2))
    try {
      const snapshotPromise = waitFor(ws, 'snapshot')
      send(ws, { type: 'join', code: CODE })
      const snapshot = await snapshotPromise
      if (snapshot.type !== 'snapshot' || snapshot.view.kind !== 'playing') {
        throw new Error('expected playing snapshot')
      }
      expect(snapshot.view.state.moves).toHaveLength(1)
      expect(snapshot.view.state.board[7]?.[7]).toBe('black')
    } finally {
      await close(ws)
    }
  })
})

describe('AC4 — 2 client, peer count, KHÔNG lộ UUID', () => {
  it('join lần lượt ⇒ mỗi bên thấy peer_joined count=2; close ⇒ peer_left count=1', async () => {
    await makeRoom()
    const a = await connect(signPlayerId(CONFIG, P1))
    const b = await connect(signPlayerId(CONFIG, P2))
    try {
      const aSnap = waitFor(a, 'snapshot')
      const aJoined = waitFor(a, 'peer_joined')
      send(a, { type: 'join', code: CODE })
      await aSnap
      const first = await aJoined
      if (first.type !== 'peer_joined') throw new Error('expected peer_joined')
      expect(first.count).toBe(1)

      // B join: broadcast peer_joined count=2 cho CẢ a và b.
      const aSecond = waitFor(a, 'peer_joined')
      const bJoined = waitFor(b, 'peer_joined')
      const bSnap = waitFor(b, 'snapshot')
      send(b, { type: 'join', code: CODE })
      await bSnap
      const second = await aSecond
      if (second.type !== 'peer_joined') throw new Error('expected peer_joined')
      expect(second.count).toBe(2)
      const bView = await bJoined
      if (bView.type !== 'peer_joined') throw new Error('expected peer_joined')
      expect(bView.count).toBe(2)
      expect(gateway.registry.count(CODE)).toBe(2)

      // A đóng ⇒ B nhận peer_left count=1.
      const leftPromise = waitFor(b, 'peer_left')
      await close(a)
      const left = await leftPromise
      if (left.type !== 'peer_left') throw new Error('expected peer_left')
      expect(left.count).toBe(1)
    } finally {
      await close(a)
      await close(b)
    }
  })

  it('payload peer KHÔNG chứa UUID của player', async () => {
    await makeRoom()
    const a = await connect(signPlayerId(CONFIG, P1))
    const b = await connect(signPlayerId(CONFIG, P2))
    try {
      const messages: ServerMessage[] = []
      b.on('message', (data) => messages.push(JSON.parse(data.toString()) as ServerMessage))
      send(a, { type: 'join', code: CODE })
      await new Promise((resolve) => setTimeout(resolve, 100))
      send(b, { type: 'join', code: CODE })
      await new Promise((resolve) => setTimeout(resolve, 100))
      expect(JSON.stringify(messages)).not.toContain(P1)
      expect(JSON.stringify(messages)).not.toContain(P2)
      for (const msg of messages) {
        if (msg.type === 'peer_joined' || msg.type === 'peer_left') {
          expect(Object.keys(msg).sort()).toEqual(['count', 'type'])
        }
      }
    } finally {
      await close(a)
      await close(b)
    }
  })
})

describe('AC5 — lỗi rõ, socket vẫn sống', () => {
  it('mã sai ⇒ ROOM_NOT_FOUND, ping vẫn trả pong', async () => {
    const ws = await connect(signPlayerId(CONFIG, P1))
    try {
      const errorPromise = waitFor(ws, 'error')
      send(ws, { type: 'join', code: '999999' })
      const error = await errorPromise
      expect(error.type).toBe('error')
      if (error.type !== 'error') throw new Error('expected error')
      expect(error.code).toBe('ROOM_NOT_FOUND')
      expect(error.message).toContain('Không tìm thấy phòng')

      const pongPromise = waitFor(ws, 'pong')
      send(ws, { type: 'ping' })
      expect((await pongPromise).type).toBe('pong')
    } finally {
      await close(ws)
    }
  })

  it('payload sai ⇒ INVALID_JSON / INVALID_MESSAGE', async () => {
    const ws = await connect(signPlayerId(CONFIG, P1))
    try {
      const e1 = waitFor(ws, 'error')
      ws.send('{')
      expect((await e1).type).toBe('error')
      const e2 = waitFor(ws, 'error')
      send(ws, { type: 'join', code: 'abc' })
      const second = await e2
      if (second.type !== 'error') throw new Error('expected error')
      expect(second.code).toBe('INVALID_MESSAGE')
    } finally {
      await close(ws)
    }
  })
})

describe('AC6 — SELECT-only', () => {
  it('join không đổi rooms / games', async () => {
    await makeRoom()
    const roomsBefore = await count('rooms')
    const gamesBefore = await count('games')
    const ws = await connect(signPlayerId(CONFIG, P1))
    try {
      const snapshotPromise = waitFor(ws, 'snapshot')
      send(ws, { type: 'join', code: CODE })
      await snapshotPromise
    } finally {
      await close(ws)
    }
    expect(await count('rooms')).toBe(roomsBefore)
    expect(await count('games')).toBe(gamesBefore)
  })
})
