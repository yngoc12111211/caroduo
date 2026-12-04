/** Story 4-4 AC5 + D3 — stats derived + createMatchRoom ghi DB. */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createMatchRoom, playerStats } from '../../src/server/repo/matches'
import { buildRoomView } from '../../src/server/repo/room-lookup'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

let ctx: TestDb
let seq = 0

async function seedGame(status: string, black: string, white: string) {
  await ctx.db.query(
    `INSERT INTO games (black_player, white_player, rule_set, board_size, status, started_at, ended_at)
     VALUES ($1, $2, 'vn', 15, $3, now(),
             CASE WHEN $3 IN ('black_win','white_win','draw') THEN now() ELSE NULL END)`,
    [black, white, status],
  )
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, A)
  await ensurePlayer(ctx.db, B)
  seq = 0
})

afterEach(async () => {
  await ctx.close()
})

describe('playerStats — AC5', () => {
  it('chưa có ván ⇒ 0/0/0', async () => {
    expect(await playerStats(ctx.db, A)).toEqual({ wins: 0, losses: 0, draws: 0 })
  })

  it('đếm đúng thắng / thua theo màu', async () => {
    await seedGame('black_win', A, B) // A thắng
    await seedGame('white_win', B, A) // A thua
    await seedGame('white_win', A, B) // A thắng
    await seedGame('black_win', A, B)
    await seedGame('draw', A, B)
    expect(await playerStats(ctx.db, A)).toEqual({ wins: 3, losses: 1, draws: 1 })
    expect(await playerStats(ctx.db, B)).toEqual({ wins: 1, losses: 3, draws: 1 })
  })

  /**
   * Bug đợt 4: `draws` trước đây dùng `count(*) FILTER (WHERE status = 'draw')`
   * mà WHERE ngoài chỉ có `is_ai = false` ⇒ MỌI ván hòa của TOÀN HỆ THỐNG được
   * cộng vào `draws` của từng người. Hai người chơi chưa từng hòa ván nào vẫn
   * thấy `draws` tăng mỗi khi người lạ hòa nhau.
   */
  it('ván hòa của NGƯỜI KHÁC không cộng vào draws của mình', async () => {
    const C = 'cccccccc-1111-4222-8333-444444444444'
    const D = 'dddddddd-1111-4222-8333-444444444444'
    await ensurePlayer(ctx.db, C)
    await ensurePlayer(ctx.db, D)

    await seedGame('draw', C, D)
    await seedGame('draw', C, D)
    await seedGame('draw', A, B)

    // A chỉ có 1 ván hòa (của chính A) — 2 ván hòa của C/D không được tính.
    expect(await playerStats(ctx.db, A)).toEqual({ wins: 0, losses: 0, draws: 1 })
    expect(await playerStats(ctx.db, B)).toEqual({ wins: 0, losses: 0, draws: 1 })
    // C không có ván hòa nào với A/B.
    expect(await playerStats(ctx.db, C)).toEqual({ wins: 0, losses: 0, draws: 2 })
  })

  it('ván hòa có A là người chơi được đếm dù A ở bên nào', async () => {
    await seedGame('draw', B, A)
    expect(await playerStats(ctx.db, A)).toEqual({ wins: 0, losses: 0, draws: 1 })
  })
})

describe('createMatchRoom — AC4/D3', () => {
  it('randomInt=0 ⇒ A là Đen; randomInt=1 ⇒ B là Đen', async () => {
    const first = await createMatchRoom(ctx.db, {
      playerA: A, playerB: B, ruleSet: 'vn', boardSize: 15,
      randomInt: () => 0, codeGenerator: () => ++seq % 1_000_000,
    })
    expect(first.blackPlayer).toBe(A)
    expect(first.whitePlayer).toBe(B)

    const second = await createMatchRoom(ctx.db, {
      playerA: A, playerB: B, ruleSet: 'vn', boardSize: 15,
      randomInt: () => 1, codeGenerator: () => ++seq % 1_000_000,
    })
    expect(second.blackPlayer).toBe(B)
    expect(second.whitePlayer).toBe(A)
  })

  it('room status playing + view.kind=playing, move_log rỗng', async () => {
    const match = await createMatchRoom(ctx.db, {
      playerA: A, playerB: B, ruleSet: 'vn', boardSize: 15,
      randomInt: () => 0, codeGenerator: () => 123_456,
    })
    expect(match.room.status).toBe('playing')
    const view = await buildRoomView(ctx.db, match.room.code)
    expect(view.kind).toBe('playing')
    if (view.kind !== 'playing') throw new Error('expected playing')
    expect(view.state.moves).toHaveLength(0)
    expect(view.state.turn).toBe('black')
  })

  it('ghi đúng 1 room + 1 game (SELECT-only của join không bị vi phạm)', async () => {
    const before = await ctx.db.query<{ rooms: number; games: number }>(
      'SELECT (SELECT count(*)::int FROM rooms) AS rooms, (SELECT count(*)::int FROM games) AS games',
    )
    await createMatchRoom(ctx.db, {
      playerA: A, playerB: B, ruleSet: 'vn', boardSize: 15,
      randomInt: () => 0, codeGenerator: () => 555_555,
    })
    const after = await ctx.db.query<{ rooms: number; games: number }>(
      'SELECT (SELECT count(*)::int FROM rooms) AS rooms, (SELECT count(*)::int FROM games) AS games',
    )
    expect(after.rows[0]?.rooms).toBe((before.rows[0]?.rooms ?? 0) + 1)
    expect(after.rows[0]?.games).toBe((before.rows[0]?.games ?? 0) + 1)
  })

  it('mã active trùng ⇒ createRoom thử mã kế tiếp (partial index 004)', async () => {
    let code = 111_110
    const generator = () => ++code
    const first = await createMatchRoom(ctx.db, {
      playerA: A, playerB: B, ruleSet: 'vn', boardSize: 15,
      randomInt: () => 0, codeGenerator: generator,
    })
    // Generator cố tình trả lại mã đã dùng ⇒ retry lấy mã kế tiếp.
    code = 111_110
    const second = await createMatchRoom(ctx.db, {
      playerA: A, playerB: B, ruleSet: 'vn', boardSize: 15,
      randomInt: () => 0, codeGenerator: generator,
    })
    expect(first.room.code).toBe('111111')
    expect(second.room.code).toBe('111112')
    const { rows } = await ctx.db.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM rooms WHERE code = '111111' AND status = 'playing'",
    )
    expect(rows[0]?.count).toBe(1)
  })
})
