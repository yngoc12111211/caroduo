/**
 * Xin thua — repo `resignGame` + hệ quả qua cửa chung `applyGameFinished`.
 *
 * Bất biến:
 *  - Chỉ người THAM GIA ván mới xin thua được; khán giả / người dưng ⇒
 *    `not_a_player`, DB không đổi.
 *  - `status` + `end_reason='resign'` + `ended_at` nằm trong CÙNG một UPDATE
 *    có điều kiện `status='playing'` ⇒ đua 2 lệnh chỉ một bên thắng.
 *  - Ván PvP xin thua ⇒ ghi leaderboard + WCM; ván AI xin thua ⇒ Trắng thắng,
 *    phòng đóng, KHÔNG leaderboard/WCM (F-11 AC2 / F-14 AC4).
 *  - Sau khi người xin thua, `commitAiMove` của AI KHÔNG ghi thêm nước nào.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { commitAiMove } from '../../src/server/repo/ai-games'
import { applyGameFinished } from '../../src/server/repo/game-finish'
import { resignGame } from '../../src/server/repo/resign'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const C = 'cccccccc-dddd-4eee-8fff-000000000000'

let ctx: TestDb
let seq = 0
let roomId: string
let gameId: string

async function seed(options: { isAi?: boolean; mode?: 'realtime' | 'correspondence' } = {}): Promise<void> {
  const isAi = options.isAi === true
  const room = await createRoom(ctx.db, {
    mode: options.mode ?? 'realtime',
    ruleSet: 'vn',
    opening: 'none',
    boardSize: 15,
    creatorId: A,
    codeGenerator: () => 500_000 + (++seq % 1000),
  })
  roomId = room.id
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games
       (room_id, black_player, white_player, rule_set, board_size, status, started_at, is_ai)
     VALUES ($1, $2, $3, 'vn', 15, 'playing', now(), $4)
     RETURNING id`,
    [room.id, A, isAi ? null : B, isAi],
  )
  gameId = rows[0]?.id ?? ''
  await ctx.db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [room.id])
}

async function gameRow(id = gameId) {
  const { rows } = await ctx.db.query<{
    status: string; end_reason: string | null; ended_at: Date | null; move_count: number
  }>(
    'SELECT status, end_reason, ended_at, move_count FROM games WHERE id = $1',
    [id],
  )
  return rows[0]
}

async function roomStatus(): Promise<string> {
  const { rows } = await ctx.db.query<{ status: string }>(
    'SELECT status FROM rooms WHERE id = $1', [roomId],
  )
  return rows[0]?.status ?? ''
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, A)
  await ensurePlayer(ctx.db, B)
  await ensurePlayer(ctx.db, C)
})

afterEach(async () => {
  await ctx.close()
})

describe('resignGame — ghi DB nguyên tử', () => {
  it('PvP: Đen xin thua ⇒ Trắng thắng + end_reason=resign + ended_at', async () => {
    await seed()
    const result = await resignGame(ctx.db, gameId, A)
    expect(result).toEqual({ ok: true, winner: 'white' })
    const row = await gameRow()
    expect(row?.status).toBe('white_win')
    expect(row?.end_reason).toBe('resign')
    expect(row?.ended_at).not.toBeNull()
  })

  it('PvP: Trắng xin thua ⇒ Đen thắng', async () => {
    await seed()
    const result = await resignGame(ctx.db, gameId, B)
    expect(result).toEqual({ ok: true, winner: 'black' })
    expect((await gameRow())?.status).toBe('black_win')
  })

  it('correspondence: cùng luật, cùng cột', async () => {
    await seed({ mode: 'correspondence' })
    const result = await resignGame(ctx.db, gameId, B)
    expect(result).toEqual({ ok: true, winner: 'black' })
    const row = await gameRow()
    expect(row?.status).toBe('black_win')
    expect(row?.end_reason).toBe('resign')
  })

  it('người dưng ⇒ not_a_player, ván còn nguyên playing', async () => {
    await seed()
    expect(await resignGame(ctx.db, gameId, C)).toEqual({ ok: false, error: 'not_a_player' })
    const row = await gameRow()
    expect(row?.status).toBe('playing')
    expect(row?.end_reason).toBeNull()
    expect(row?.ended_at).toBeNull()
  })

  it('xin thua lần hai ⇒ game_over (không ghi đè kết quả)', async () => {
    await seed()
    expect((await resignGame(ctx.db, gameId, A)).ok).toBe(true)
    expect(await resignGame(ctx.db, gameId, B)).toEqual({ ok: false, error: 'game_over' })
    expect((await gameRow())?.status).toBe('white_win')
  })

  it('hai lệnh xin thua song song ⇒ chỉ một lệnh thắng, kết quả không đổi', async () => {
    await seed()
    const [first, second] = await Promise.all([
      resignGame(ctx.db, gameId, A),
      resignGame(ctx.db, gameId, B),
    ])
    const wins = [first, second].filter((r) => r.ok)
    expect(wins).toHaveLength(1)
    const row = await gameRow()
    expect(row?.status).toBe(wins[0]?.ok && wins[0].winner === 'white' ? 'white_win' : 'black_win')
    expect(row?.end_reason).toBe('resign')
  })

  it('game không tồn tại ⇒ game_not_started', async () => {
    const result = await resignGame(ctx.db, '00000000-0000-4000-8000-000000000000', A)
    expect(result).toEqual({ ok: false, error: 'game_not_started' })
  })
})

describe('hệ quả của ván xin thua — qua applyGameFinished', () => {
  it('PvP xin thua ⇒ leaderboard ghi Trắng thắng + WCM + đóng phòng', async () => {
    await seed()
    const result = await resignGame(ctx.db, gameId, A)
    if (!result.ok) throw new Error('expected ok')
    const effects = await applyGameFinished(ctx.db, gameId, result.winner)
    expect(effects).toMatchObject({ leaderboard: true, wcm: true, roomClosed: true })
    expect(await roomStatus()).toBe('finished')

    const lb = await ctx.db.query<{ player_id: string; wins: number; games: number }>(
      'SELECT player_id, wins, games FROM leaderboard_weekly ORDER BY player_id',
    )
    const b = lb.rows.find((r) => r.player_id === B)
    const a = lb.rows.find((r) => r.player_id === A)
    expect(b).toMatchObject({ wins: 1, games: 1 })
    expect(a).toMatchObject({ wins: 0, games: 1 })

    const wcm = await ctx.db.query<{ matches: number }>('SELECT matches FROM wcm_daily')
    expect(wcm.rows[0]?.matches).toBe(1)
  })

  it('ván AI: người (Đen) xin thua ⇒ Trắng thắng, đóng phòng, KHÔNG leaderboard/WCM', async () => {
    await seed({ isAi: true })
    const result = await resignGame(ctx.db, gameId, A)
    expect(result).toEqual({ ok: true, winner: 'white' })
    const effects = await applyGameFinished(ctx.db, gameId, 'white')
    expect(effects).toMatchObject({ leaderboard: false, wcm: false, roomClosed: true })
    expect(await roomStatus()).toBe('finished')

    const row = await gameRow()
    expect(row?.status).toBe('white_win')
    expect(row?.end_reason).toBe('resign')
    expect((await ctx.db.query('SELECT 1 FROM leaderboard_weekly')).rows).toHaveLength(0)
    expect((await ctx.db.query('SELECT 1 FROM wcm_daily')).rows).toHaveLength(0)
  })

  it('AI không ghi được nước nào sau khi người xin thua (UPDATE đòi status=playing)', async () => {
    await seed({ isAi: true })
    expect((await resignGame(ctx.db, gameId, A)).ok).toBe(true)
    const committed = await commitAiMove(ctx.db, {
      gameId, col: 7, row: 7, boardSize: 15, expectedMoveCount: 0, status: 'playing',
    })
    expect(committed).toBe(false)
    const row = await gameRow()
    expect(row?.move_count).toBe(0)
    expect(row?.status).toBe('white_win')
    expect(row?.end_reason).toBe('resign')
  })
})
