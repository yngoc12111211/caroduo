/**
 * Story 5-4 AC1–AC3/AC5 — phòng correspondence trên PGlite thật.
 *
 * Kiểm chứng: tạo game + 2 slot khi join; nước đi ghi qua commitMove KHÔNG cần
 * socket; replay đúng sau 24h / 7 ngày; expireStaleRooms KHÔNG đụng ván playing;
 * buildRoomView trả finished cho cả 2 playerId sau khi có người thắng.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom, expireStaleRooms } from '../../src/server/repo/rooms'
import { commitMove } from '../../src/server/repo/moves'
import {
  joinCorrespondenceGame,
  isCorrespondenceRoom,
} from '../../src/server/repo/correspondence'
import { buildRoomView, findLastMoveAtMs } from '../../src/server/repo/room-lookup'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const CREATOR = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const JOINER = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const STRANGER = '11111111-2222-4333-8444-555555555555'

let ctx: TestDb
let seq = 0

async function makeRoom(code: number) {
  return createRoom(ctx.db, {
    mode: 'correspondence',
    ruleSet: 'vn',
    opening: 'none',
    boardSize: 15,
    creatorId: CREATOR,
    codeGenerator: () => code,
  })
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, CREATOR)
  await ensurePlayer(ctx.db, JOINER)
  await ensurePlayer(ctx.db, STRANGER)
})

afterEach(async () => {
  await ctx.close()
})

describe('D1 — join tạo game + 2 slot', () => {
  it('joiner là Trắng ⇒ creator Đen, room playing, is_ai=false', async () => {
    const room = await makeRoom(100_000 + (++seq % 1000))
    const game = await joinCorrespondenceGame(ctx.db, {
      code: room.code,
      playerId: JOINER,
      joinerIsBlack: false,
    })

    expect(game).not.toBeNull()
    expect(game?.created).toBe(true)
    expect(game?.blackPlayer).toBe(CREATOR)
    expect(game?.whitePlayer).toBe(JOINER)
    expect(game?.status).toBe('playing')

    const { rows } = await ctx.db.query<{ is_ai: boolean; status: string }>(
      'SELECT is_ai, status FROM games WHERE id = $1',
      [game?.gameId],
    )
    expect(rows[0]?.is_ai).toBe(false)
    expect(rows[0]?.status).toBe('playing')
    const r = await ctx.db.query<{ status: string }>(
      'SELECT status FROM rooms WHERE id = $1',
      [room.id],
    )
    expect(r.rows[0]?.status).toBe('playing')
  })

  it('joiner là Đen ⇒ creator Trắng (random màu do server)', async () => {
    const room = await makeRoom(101_000 + (++seq % 1000))
    const game = await joinCorrespondenceGame(ctx.db, {
      code: room.code,
      playerId: JOINER,
      joinerIsBlack: true,
    })
    expect(game?.blackPlayer).toBe(JOINER)
    expect(game?.whitePlayer).toBe(CREATOR)
  })

  it('join lần 2 trả game cũ, KHÔNG tạo thêm, KHÔNG đổi màu', async () => {
    const room = await makeRoom(102_000 + (++seq % 1000))
    const first = await joinCorrespondenceGame(ctx.db, {
      code: room.code, playerId: JOINER, joinerIsBlack: false,
    })
    const second = await joinCorrespondenceGame(ctx.db, {
      code: room.code, playerId: STRANGER, joinerIsBlack: true,
    })
    expect(second?.gameId).toBe(first?.gameId)
    expect(second?.created).toBe(false)
    expect(second?.blackPlayer).toBe(CREATOR)
    expect(second?.whitePlayer).toBe(JOINER)
    const { rows } = await ctx.db.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM games WHERE room_id = $1',
      [room.id],
    )
    expect(rows[0]?.count).toBe(1)
  })

  it('phòng realtime / đã đóng ⇒ null (không tạo game)', async () => {
    const realtime = await createRoom(ctx.db, {
      mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: CREATOR, codeGenerator: () => 103_000 + (++seq % 1000),
    })
    expect(await joinCorrespondenceGame(ctx.db, {
      code: realtime.code, playerId: JOINER, joinerIsBlack: false,
    })).toBeNull()

    const closed = await makeRoom(104_000 + (++seq % 1000))
    await ctx.db.query("UPDATE rooms SET status = 'expired' WHERE id = $1", [closed.id])
    expect(await joinCorrespondenceGame(ctx.db, {
      code: closed.code, playerId: JOINER, joinerIsBlack: false,
    })).toBeNull()
  })
})

describe('AC1/AC4 — commitMove qua REST-style, KHÔNG cần socket', () => {
  it('Đen đi nước đầu ⇒ log H08, last_move_at được set, replay đúng', async () => {
    const room = await makeRoom(200_000 + (++seq % 1000))
    const game = await joinCorrespondenceGame(ctx.db, {
      code: room.code, playerId: JOINER, joinerIsBlack: false,
    })
    expect(game).not.toBeNull()

    const result = await commitMove(ctx.db, {
      gameId: game?.gameId ?? '', playerId: CREATOR, col: 7, row: 7, expectedMoveCount: 0,
    })
    expect(result.moveNumber).toBe(1)
    expect(result.player).toBe('black')
    expect(result.outcome).toBe('continue')

    const view = await buildRoomView(ctx.db, room.code)
    expect(view.kind).toBe('playing')
    if (view.kind !== 'playing') throw new Error('expected playing')
    expect(view.state.moves).toHaveLength(1)
    expect(view.state.board[7]?.[7]).toBe('black')
    expect(view.state.turn).toBe('white')

    expect(await findLastMoveAtMs(ctx.db, room.id)).not.toBeNull()
  })

  it('spectator đi nước ⇒ NOT_A_PLAYER', async () => {
    const room = await makeRoom(201_000 + (++seq % 1000))
    const game = await joinCorrespondenceGame(ctx.db, {
      code: room.code, playerId: JOINER, joinerIsBlack: false,
    })
    await expect(commitMove(ctx.db, {
      gameId: game?.gameId ?? '', playerId: STRANGER, col: 7, row: 7, expectedMoveCount: 0,
    })).rejects.toMatchObject({ info: { code: 'NOT_A_PLAYER' } })
  })

  it('sai lượt (Trắng đi trước) ⇒ not_your_turn, log không đổi', async () => {
    const room = await makeRoom(202_000 + (++seq % 1000))
    const game = await joinCorrespondenceGame(ctx.db, {
      code: room.code, playerId: JOINER, joinerIsBlack: false,
    })
    await expect(commitMove(ctx.db, {
      gameId: game?.gameId ?? '', playerId: JOINER, col: 7, row: 7, expectedMoveCount: 0,
    })).rejects.toMatchObject({ info: { code: 'MOVE_REJECTED', reason: 'not_your_turn' } })
    const view = await buildRoomView(ctx.db, room.code)
    if (view.kind !== 'playing') throw new Error('expected playing')
    expect(view.state.moves).toHaveLength(0)
  })
})

describe('AC2/AC3 — sống qua 24h / 7 ngày, không bị expire', () => {
  it.each([24, 24 * 7])('sau %s giờ vẫn playing, đi tiếp được', async (hours) => {
    const room = await makeRoom(300_000 + (++seq % 1000))
    const game = await joinCorrespondenceGame(ctx.db, {
      code: room.code, playerId: JOINER, joinerIsBlack: false,
    })
    await commitMove(ctx.db, {
      gameId: game?.gameId ?? '', playerId: CREATOR, col: 7, row: 7, expectedMoveCount: 0,
    })
    // Giả lập thời gian trôi qua bằng expireStaleRooms với now ở tương lai.
    const future = new Date(Date.now() + hours * 60 * 60_000)
    expect((await expireStaleRooms(ctx.db, future)).expired).toBe(0)

    const still = await buildRoomView(ctx.db, room.code)
    expect(still.kind).toBe('playing')
    if (still.kind !== 'playing') throw new Error('expected playing')
    expect(still.state.moves).toHaveLength(1)

    // Trắng đi nước thứ 2 — chứng minh ván chơi tiếp được sau nhiều ngày.
    const next = await commitMove(ctx.db, {
      gameId: game?.gameId ?? '', playerId: JOINER, col: 9, row: 7, expectedMoveCount: 1,
    })
    expect(next.moveNumber).toBe(2)
    expect(next.player).toBe('white')
  })
})

describe('AC5 — kết quả hiển thị cho cả 2 khi mở lại', () => {
  it('sau 5-in-row, buildRoomView = finished cho cả creator và joiner', async () => {
    const room = await makeRoom(400_000 + (++seq % 1000))
    const game = await joinCorrespondenceGame(ctx.db, {
      code: room.code, playerId: JOINER, joinerIsBlack: false,
    })
    // H08 A08 I08 B08 J08 C08 K08 D08 L08 — Đen thắng hàng 8 (A=0 … H=7 … L=11).
    const moves: Array<[string, number]> = [
      [CREATOR, 7], [JOINER, 0], [CREATOR, 8], [JOINER, 1],
      [CREATOR, 9], [JOINER, 2], [CREATOR, 10], [JOINER, 3], [CREATOR, 11],
    ]
    let expected = 0
    for (const [player, col] of moves) {
      const r = await commitMove(ctx.db, {
        gameId: game?.gameId ?? '', playerId: player, col, row: 7, expectedMoveCount: expected,
      })
      expected = r.moveNumber
    }
    const { rows } = await ctx.db.query<{ status: string }>(
      'SELECT status FROM games WHERE id = $1', [game?.gameId],
    )
    expect(rows[0]?.status).toBe('black_win')

    // buildRoomView KHÔNG nhận playerId — cùng một view finished cho mọi người.
    expect((await buildRoomView(ctx.db, room.code)).kind).toBe('finished')
    expect((await buildRoomView(ctx.db, room.code)).kind).toBe('finished')
  })
})

describe('D2/D6 — nhận diện chế độ', () => {
  it('isCorrespondenceRoom đúng', async () => {
    const room = await makeRoom(500_000 + (++seq % 1000))
    expect(await isCorrespondenceRoom(ctx.db, room.code)).toBe(true)
    const realtime = await createRoom(ctx.db, {
      mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: CREATOR, codeGenerator: () => 501_000 + (++seq % 1000),
    })
    expect(await isCorrespondenceRoom(ctx.db, realtime.code)).toBe(false)
    expect(await isCorrespondenceRoom(ctx.db, '999999')).toBe(false)
  })
})
