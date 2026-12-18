/**
 * Hồi quy 2026-11-29 — phòng RIÊNG (cả realtime lẫn correspondence) phải
 * tạo được `games` khi người thứ 2 nhận ghế.
 *
 * Bug cũ: `/seat` chỉ nhận correspondence ⇒ phòng "Đánh ngay" tạo bằng link
 * KHÔNG BAO GIỜ có ván. Gateway 4-1 cố tình chỉ SELECT, matchmaking/AI tạo
 * phòng riêng của chúng — không ai lấp khoảng trống này. Phát hiện bằng E2E.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { joinRoomSeat, seatAvailability } from '../../src/server/repo/room-seat'
import { createAiGame } from '../../src/server/repo/ai-games'
import { createMatchRoom } from '../../src/server/repo/matches'
import { commitMove } from '../../src/server/repo/moves'
import { buildRoomView } from '../../src/server/repo/room-lookup'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const CREATOR = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const JOINER = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const STRANGER = '11111111-2222-4333-8444-555555555555'

let ctx: TestDb
let seq = 0

async function makeRoom(mode: 'realtime' | 'correspondence') {
  return createRoom(ctx.db, {
    mode, ruleSet: 'vn', opening: 'none', boardSize: 15,
    creatorId: CREATOR, codeGenerator: () => 300_000 + (++seq % 1000),
  })
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  for (const id of [CREATOR, JOINER, STRANGER]) await ensurePlayer(ctx.db, id)
})

afterEach(async () => {
  await ctx.close()
})

describe.each(['realtime', 'correspondence'] as const)('phòng %s', (mode) => {
  it('người thứ 2 nhận ghế ⇒ 1 ván playing, 2 slot, is_ai=false', async () => {
    const room = await makeRoom(mode)
    const seat = await joinRoomSeat(ctx.db, {
      code: room.code, playerId: JOINER, mode, joinerIsBlack: false,
    })
    expect(seat).not.toBeNull()
    expect(seat?.created).toBe(true)
    expect(seat?.blackPlayer).toBe(CREATOR)
    expect(seat?.whitePlayer).toBe(JOINER)

    const { rows } = await ctx.db.query<{ count: number; is_ai: boolean; status: string }>(
      `SELECT count(*)::int AS count,
              bool_and(is_ai) AS is_ai,
              min(status) AS status FROM games WHERE room_id = $1`,
      [room.id],
    )
    expect(rows[0]?.count).toBe(1)
    expect(rows[0]?.is_ai).toBe(false)
    expect(rows[0]?.status).toBe('playing')
  })

  it('nhận ghế lần 2 (refresh) idempotent — KHÔNG tạo ván thứ 2', async () => {
    const room = await makeRoom(mode)
    const first = await joinRoomSeat(ctx.db, {
      code: room.code, playerId: JOINER, mode, joinerIsBlack: false,
    })
    const again = await joinRoomSeat(ctx.db, {
      code: room.code, playerId: JOINER, mode, joinerIsBlack: true,
    })
    expect(again?.gameId).toBe(first?.gameId)
    expect(again?.created).toBe(false)
    const { rows } = await ctx.db.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM games WHERE room_id = $1', [room.id],
    )
    expect(rows[0]?.count).toBe(1)
  })

  it('người thứ 3 vào ⇒ spectator, KHÔNG chiếm slot, KHÔNG đi được', async () => {
    const room = await makeRoom(mode)
    const first = await joinRoomSeat(ctx.db, {
      code: room.code, playerId: JOINER, mode, joinerIsBlack: false,
    })
    const third = await joinRoomSeat(ctx.db, {
      code: room.code, playerId: STRANGER, mode, joinerIsBlack: true,
    })
    expect(third?.gameId).toBe(first?.gameId)
    expect(third?.created).toBe(false)
    expect(third?.blackPlayer).toBe(CREATOR)
    expect(third?.whitePlayer).toBe(JOINER)

    await expect(commitMove(ctx.db, {
      gameId: third?.gameId ?? '', playerId: STRANGER, col: 7, row: 7, expectedMoveCount: 0,
    })).rejects.toMatchObject({ info: { code: 'NOT_A_PLAYER' } })
  })

  it('sau khi có ván, SSR buildRoomView = playing cho cả 2', async () => {
    const room = await makeRoom(mode)
    await joinRoomSeat(ctx.db, {
      code: room.code, playerId: JOINER, mode, joinerIsBlack: false,
    })
    const view = await buildRoomView(ctx.db, room.code)
    expect(view.kind).toBe('playing')
  })
})

describe('creator tự ghế trước (chế độ realtime)', () => {
  it('creator vào link trước ⇒ game có 1 slot, bạn vào sau lấp slot trống', async () => {
    const room = await makeRoom('realtime')
    const first = await joinRoomSeat(ctx.db, {
      code: room.code, playerId: CREATOR, mode: 'realtime', joinerIsBlack: false,
    })
    expect(first?.created).toBe(true)
    expect(first?.blackPlayer).toBe(CREATOR)
    expect(first?.whitePlayer).toBeNull()

    const second = await joinRoomSeat(ctx.db, {
      code: room.code, playerId: JOINER, mode: 'realtime', joinerIsBlack: false,
    })
    expect(second?.gameId).toBe(first?.gameId)
    expect(second?.created).toBe(false)
    expect(second?.whitePlayer).toBe(JOINER)

    const view = await buildRoomView(ctx.db, room.code)
    expect(view.kind).toBe('playing')
  })
})

describe('ràng buộc chế độ', () => {
  it('joinRoomSeat sai mode ⇒ null (không tạo game)', async () => {
    const room = await makeRoom('realtime')
    expect(await joinRoomSeat(ctx.db, {
      code: room.code, playerId: JOINER, mode: 'correspondence', joinerIsBlack: false,
    })).toBeNull()
  })
})

// Hồi quy E2E thật: middleware chỉ sinh UUID + cookie, KHÔNG tạo row `players`.
// Lấp slot mà quên ensurePlayer ⇒ FK games_white_player_fkey ⇒ 500 seat_failed.
describe('người chơi chưa có row players', () => {
  it.each(['realtime', 'correspondence'] as const)(
    '%s — người vào link nhận ghế vẫn tự được tạo player row',
    async (mode) => {
      const freshId = '99999999-8888-4ccc-8ddd-777777777777'
      const { rows: before } = await ctx.db.query<{ count: number }>(
        'SELECT count(*)::int AS count FROM players WHERE id = $1', [freshId],
      )
      expect(before[0]?.count).toBe(0)

      const room = await makeRoom(mode)
      // Creator nhận ghế trước — tạo game có 1 slot trống
      await joinRoomSeat(ctx.db, {
        code: room.code, playerId: CREATOR, mode, joinerIsBlack: false,
      })
      // Người chưa có row players lấp slot ⇒ phải tựensurePlayer, không 500
      const seat = await joinRoomSeat(ctx.db, {
        code: room.code, playerId: freshId, mode, joinerIsBlack: false,
      })
      expect(seat?.whitePlayer).toBe(freshId)
      const { rows: after } = await ctx.db.query<{ count: number }>(
        'SELECT count(*)::int AS count FROM players WHERE id = $1', [freshId],
      )
      expect(after[0]?.count).toBe(1)
    },
  )
})

// Hồi quy E2E thứ 2: AI / matchmaking cũng tạo room bằng `creatorId` từ cookie
// mà quên ensurePlayer ⇒ `rooms_created_by_fkey` ⇒ "Không bắt đầu được ván AI".
describe('seatAvailability — một query LATERAL, giữ đúng thứ tự chọn phòng/ván', () => {
  it('mã không tồn tại ⇒ không ai nhận ghế', async () => {
    expect(await seatAvailability(ctx.db, '000000', JOINER)).toEqual({
      canSeat: false, openSlot: false,
    })
  })

  it('phòng waiting chưa có ván ⇒ người vào nhận ghế, chưa có slot trống trong ván', async () => {
    const room = await makeRoom('correspondence')
    expect(await seatAvailability(ctx.db, room.code, JOINER)).toEqual({
      canSeat: true, openSlot: false,
    })
    expect(await seatAvailability(ctx.db, room.code, null)).toEqual({
      canSeat: true, openSlot: false,
    })
  })

  it('ván 1 ghế: người ngoài/khán giả nhận ghế, người đã ngồi chỉ chờ', async () => {
    const room = await makeRoom('realtime')
    await joinRoomSeat(ctx.db, {
      code: room.code, playerId: CREATOR, mode: 'realtime', joinerIsBlack: false,
    })
    expect(await seatAvailability(ctx.db, room.code, JOINER)).toEqual({
      canSeat: true, openSlot: true,
    })
    expect(await seatAvailability(ctx.db, room.code, null)).toEqual({
      canSeat: true, openSlot: true,
    })
    expect(await seatAvailability(ctx.db, room.code, CREATOR)).toEqual({
      canSeat: false, openSlot: true,
    })
  })

  it('ván đủ 2 ghế ⇒ tất cả false,false', async () => {
    const room = await makeRoom('realtime')
    await joinRoomSeat(ctx.db, {
      code: room.code, playerId: CREATOR, mode: 'realtime', joinerIsBlack: false,
    })
    await joinRoomSeat(ctx.db, {
      code: room.code, playerId: JOINER, mode: 'realtime', joinerIsBlack: false,
    })
    for (const viewer of [CREATOR, JOINER, STRANGER, null]) {
      expect(await seatAvailability(ctx.db, room.code, viewer)).toEqual({
        canSeat: false, openSlot: false,
      })
    }
  })

  it('ván AI (1 slot trống nhưng is_ai) ⇒ không ai được nhận ghế', async () => {
    const game = await createAiGame(ctx.db, {
      humanId: CREATOR, ruleSet: 'vn', boardSize: 15,
    })
    expect(await seatAvailability(ctx.db, game.code, JOINER)).toEqual({
      canSeat: false, openSlot: false,
    })
    expect(await seatAvailability(ctx.db, game.code, CREATOR)).toEqual({
      canSeat: false, openSlot: false,
    })
  })

  it('ván playing + ván finished mới hơn ⇒ vẫn ưu tiên ván ĐANG CHƠI (ORDER BY readGame)', async () => {
    const room = await makeRoom('realtime')
    // Cố ý cho ván finished `started_at` MỚI HƠN ván playing: nếu bỏ nhánh
    // `CASE WHEN status = 'playing' THEN 0 ELSE 1 END` thì started_at DESC sẽ
    // chọn ván đã xong ⇒ test đỏ.
    await ctx.db.query(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                          board_size, status, started_at, ended_at, is_ai)
       VALUES ($1, $2, $3, 'vn', 'none', 15, 'black_win',
               now() - interval '2 minutes', now() - interval '1 minute', false)`,
      [room.id, CREATOR, JOINER],
    )
    await ctx.db.query(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                          board_size, status, started_at, is_ai)
       VALUES ($1, $2, NULL, 'vn', 'none', 15, 'playing',
               now() - interval '3 minutes', false)`,
      [room.id, CREATOR],
    )
    await ctx.db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [room.id])

    // Chọn nhầm ván cũ (đã xong) ⇒ false,false. Chọn đúng ván đang chơi ⇒
    // người ngoài nhận ghế, creator chỉ chờ.
    expect(await seatAvailability(ctx.db, room.code, JOINER)).toEqual({
      canSeat: true, openSlot: true,
    })
    expect(await seatAvailability(ctx.db, room.code, CREATOR)).toEqual({
      canSeat: false, openSlot: true,
    })
  })
})

describe('AI / matchmaking với người chơi mới (chưa có row players)', () => {
  it('createAiGame tự tạo player row, không FK violation', async () => {
    const freshId = '99999998-8888-4ccc-8ddd-777777777777'
    const game = await createAiGame(ctx.db, {
      humanId: freshId, ruleSet: 'vn', boardSize: 15,
    })
    expect(game.color).toBe('black')
    expect(game.code).toMatch(/^\d{6}$/)

    const { rows } = await ctx.db.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM players WHERE id = $1', [freshId],
    )
    expect(rows[0]?.count).toBe(1)
    const view = await buildRoomView(ctx.db, game.code)
    expect(view.kind).toBe('playing')
  })

  it('createMatchRoom tự tạo player row cho CẢ 2, không FK violation', async () => {
    const a = '99999997-8888-4ccc-8ddd-777777777777'
    const b = '99999996-8888-4ccc-8ddd-777777777777'
    const match = await createMatchRoom(ctx.db, {
      playerA: a, playerB: b, ruleSet: 'vn', boardSize: 15,
    })
    expect(match.room.code).toMatch(/^\d{6}$/)
    expect([match.blackPlayer, match.whitePlayer].sort()).toEqual([a, b].sort())

    const { rows } = await ctx.db.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM players WHERE id = ANY($1::uuid[])', [[a, b]],
    )
    expect(rows[0]?.count).toBe(2)
    const view = await buildRoomView(ctx.db, match.room.code)
    expect(view.kind).toBe('playing')
  })
})
