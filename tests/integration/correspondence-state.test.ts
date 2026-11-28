/**
 * Story 5-5 AC4 — GET /state trả state mới sau nước đi, KHÔNG ghi DB.
 * Route unit (mock) ở state-route.test.ts; ở đây dùng repo thật trên PGlite.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { commitMove } from '../../src/server/repo/moves'
import { joinCorrespondenceGame } from '../../src/server/repo/correspondence'
import { buildRoomView, findLastMoveAtMs } from '../../src/server/repo/room-lookup'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

let ctx: TestDb
let seq = 0

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, A)
  await ensurePlayer(ctx.db, B)
})

afterEach(async () => {
  await ctx.close()
})

describe('AC4 — poll state', () => {
  it('sau 2 nước, view trả đúng moves.length=2, turn=black, lastMoveAtMs có giá trị', async () => {
    const room = await createRoom(ctx.db, {
      mode: 'correspondence', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: A, codeGenerator: () => 600_000 + (++seq % 1000),
    })
    const game = await joinCorrespondenceGame(ctx.db, {
      code: room.code, playerId: B, joinerIsBlack: false,
    })

    const first = await commitMove(ctx.db, {
      gameId: game?.gameId ?? '', playerId: A, col: 7, row: 7, expectedMoveCount: 0,
    })
    expect(first.moveNumber).toBe(1)

    const between = await buildRoomView(ctx.db, room.code)
    expect(between.kind).toBe('playing')
    if (between.kind !== 'playing') throw new Error('expected playing')
    expect(between.state.moves).toHaveLength(1)
    expect(between.state.turn).toBe('white')
    expect(await findLastMoveAtMs(ctx.db, room.id)).not.toBeNull()

    const second = await commitMove(ctx.db, {
      gameId: game?.gameId ?? '', playerId: B, col: 9, row: 7, expectedMoveCount: 1,
    })
    expect(second.moveNumber).toBe(2)

    const final = await buildRoomView(ctx.db, room.code)
    expect(final.kind).toBe('playing')
    if (final.kind !== 'playing') throw new Error('expected playing')
    expect(final.state.moves).toHaveLength(2)
    expect(final.state.turn).toBe('black')
    expect(final.state.board[7]?.[7]).toBe('black')
    expect(final.state.board[7]?.[9]).toBe('white')
  })

  it('buildRoomView + findLastMoveAtMs KHÔNG ghi DB (SELECT-only)', async () => {
    const room = await createRoom(ctx.db, {
      mode: 'correspondence', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: A, codeGenerator: () => 610_000 + (++seq % 1000),
    })
    await joinCorrespondenceGame(ctx.db, {
      code: room.code, playerId: B, joinerIsBlack: false,
    })
    const before = await ctx.db.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM games WHERE room_id = $1', [room.id],
    )
    await buildRoomView(ctx.db, room.code)
    await findLastMoveAtMs(ctx.db, room.id)
    const after = await ctx.db.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM games WHERE room_id = $1', [room.id],
    )
    expect(after.rows[0]?.count).toBe(before.rows[0]?.count)
  })
})
