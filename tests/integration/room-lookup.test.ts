/**
 * Story 3-3 AC1/AC3–AC7 — buildRoomView trên PGlite thật.
 * Kiểm luôn AC6: GET /r/... KHÔNG tự tạo game/join (SQL read-only).
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { buildRoomView } from '../../src/server/repo/room-lookup'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const CREATOR = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'

let ctx: TestDb
let seq = 0

async function makeRoom(overrides: {
  code?: number
  ruleSet?: 'vn' | 'freestyle' | 'standard' | 'renju'
  opening?: 'none' | 'swap2'
  size?: 15 | 19
  status?: 'waiting' | 'playing' | 'expired'
} = {}) {
  const room = await createRoom(ctx.db, {
    mode: 'realtime',
    ruleSet: overrides.ruleSet ?? 'vn',
    opening: overrides.opening ?? 'none',
    boardSize: overrides.size ?? 15,
    creatorId: CREATOR,
    codeGenerator: () => overrides.code ?? (++seq % 1_000_000),
  })
  if (overrides.status !== undefined && overrides.status !== 'waiting') {
    await ctx.db.query('UPDATE rooms SET status = $1 WHERE id = $2', [overrides.status, room.id])
  }
  return room
}

async function makeGame(roomId: string, overrides: {
  moveLog?: string
  ruleSet?: string
  opening?: string
  status?: string
  size?: 15 | 19
  isAi?: boolean
} = {}) {
  await ctx.db.query(
    `INSERT INTO games (room_id, rule_set, opening_rule, board_size, move_log, status, is_ai, ended_at)
     VALUES ($1, $2, $3, $6, $4, $5, $7, CASE WHEN $5 IN ('black_win','white_win','draw') THEN now() ELSE NULL END)`,
    [
      roomId,
      overrides.ruleSet ?? 'vn',
      overrides.opening ?? 'none',
      overrides.moveLog ?? '',
      overrides.status ?? 'playing',
      overrides.size ?? 15,
      overrides.isAi === true,
    ],
  )
}

async function gameCount(roomId: string): Promise<number> {
  const { rows } = await ctx.db.query<{ count: number }>(
    'SELECT count(*)::int AS count FROM games WHERE room_id = $1',
    [roomId],
  )
  return rows[0]?.count ?? -1
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, CREATOR)
})

afterEach(async () => {
  await ctx.close()
})

describe('AC1 — link vào thẳng', () => {
  it('room waiting, chưa có game ⇒ view waiting, KHÔNG tự join', async () => {
    const room = await makeRoom({ code: 111_111 })
    const view = await buildRoomView(ctx.db, '111111')
    expect(view.kind).toBe('waiting')
    if (view.kind !== 'waiting') throw new Error('expected waiting')
    expect(view.room.code).toBe('111111')
    expect(await gameCount(room.id)).toBe(0)
    const status = await ctx.db.query<{ status: string }>('SELECT status FROM rooms WHERE id = $1', [room.id])
    expect(status.rows[0]?.status).toBe('waiting')
  })
})

describe('AC3 — lỗi rõ', () => {
  it('mã không tồn tại ⇒ not_found', async () => {
    expect((await buildRoomView(ctx.db, '999999')).kind).toBe('not_found')
  })

  it('mã sai định dạng gọi trực tiếp ⇒ not_found (server validate ở route)', async () => {
    expect((await buildRoomView(ctx.db, 'abc')).kind).toBe('not_found')
  })

  it('room expired ⇒ expired', async () => {
    await makeRoom({ code: 222_222, status: 'expired' })
    expect((await buildRoomView(ctx.db, '222222')).kind).toBe('expired')
  })

  it('game log cụt ⇒ corrupt_log', async () => {
    const room = await makeRoom({ code: 333_333 })
    await makeGame(room.id, { moveLog: 'H08J0' })
    expect((await buildRoomView(ctx.db, '333333')).kind).toBe('corrupt_log')
  })

  it('rule renju ⇒ unsupported_rule', async () => {
    const room = await makeRoom({ code: 444_444, ruleSet: 'renju' })
    await makeGame(room.id, { ruleSet: 'renju' })
    expect((await buildRoomView(ctx.db, '444444')).kind).toBe('unsupported_rule')
  })
})

describe('AC4/AC5 — spectator & board size', () => {
  it('game playing replay đúng quân, view=playing', async () => {
    const room = await makeRoom({ code: 555_555 })
    await makeGame(room.id, { moveLog: 'H08J08' })
    const view = await buildRoomView(ctx.db, '555555')
    expect(view.kind).toBe('playing')
    if (view.kind !== 'playing') throw new Error('expected playing')
    expect(view.state.board[7]?.[7]).toBe('black')
    expect(view.state.board[7]?.[9]).toBe('white')
    expect(view.state.moves).toHaveLength(2)
  })

  it('bàn 19×19 ⇒ board.length=19', async () => {
    const room = await makeRoom({ code: 666_666, size: 19 })
    await makeGame(room.id, { moveLog: 'S19', size: 19 })
    const view = await buildRoomView(ctx.db, '666666')
    expect(view.kind).toBe('playing')
    if (view.kind !== 'playing') throw new Error('expected playing')
    expect(view.state.boardSize).toBe(19)
    expect(view.state.board).toHaveLength(19)
    expect(view.state.board[18]?.[18]).toBe('black')
  })

  it('game đã kết thúc ⇒ finished', async () => {
    const room = await makeRoom({ code: 777_777 })
    await makeGame(room.id, { status: 'draw', moveLog: '' })
    expect((await buildRoomView(ctx.db, '777777')).kind).toBe('finished')
  })

  it('có 2 game (1 playing, 1 cũ) ⇒ ưu tiên playing', async () => {
    const room = await makeRoom({ code: 888_888 })
    await makeGame(room.id, { status: 'abandoned', moveLog: '' })
    await makeGame(room.id, { status: 'playing', moveLog: 'H08' })
    const view = await buildRoomView(ctx.db, '888888')
    expect(view.kind).toBe('playing')
    if (view.kind !== 'playing') throw new Error('expected playing')
    expect(view.state.moves).toHaveLength(1)
  })
})

/**
 * Hồi quy 2026-12-09 — `is_ai` phải đọc được từ DB thật tới view.
 *
 * `createAiGame` tạo phòng `mode='realtime'` y hệt PvP, nên `is_ai` là tín hiệu
 * DUY NHẤT. Test thuần (`room-view.test.ts`) chỉ kiểm `viewFor` với object tự
 * dựng — nó không bắt được lỗi SELECT thiếu cột, đúng lớp lỗi đã xảy ra.
 */
describe('ván AI — is_ai từ DB tới view', () => {
  it('games.is_ai=true ⇒ view.playing.isAi=true', async () => {
    const room = await makeRoom({ code: 919_191 })
    await makeGame(room.id, { isAi: true, moveLog: 'H08' })
    const view = await buildRoomView(ctx.db, '919191')
    expect(view.kind).toBe('playing')
    if (view.kind !== 'playing') throw new Error('expected playing')
    expect(view.isAi).toBe(true)
  })

  it('games.is_ai=false ⇒ view.playing.isAi=false', async () => {
    const room = await makeRoom({ code: 929_292 })
    await makeGame(room.id, { isAi: false, moveLog: 'H08J08' })
    const view = await buildRoomView(ctx.db, '929292')
    expect(view.kind).toBe('playing')
    if (view.kind !== 'playing') throw new Error('expected playing')
    expect(view.isAi).toBe(false)
  })
})
