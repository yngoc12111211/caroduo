/** Story 5-2 AC2/AC4/AC5 — repo disconnects: mark, clear, claim, sweep. */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import {
  DISCONNECT_ABANDON_MS,
  DISCONNECT_GRACE_MS,
  claimDisconnectWin,
  clearDisconnected,
  getDisconnectState,
  markDisconnected,
  sweepAbandonedGames,
} from '../../src/server/repo/disconnects'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

let ctx: TestDb
let gameId: string

/** Tạo ván playing: A = Đen, B = Trắng. */
async function seedGame(options: { isAi?: boolean } = {}): Promise<string> {
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (black_player, white_player, rule_set, board_size, status, started_at, is_ai)
     VALUES ($1, $2, 'vn', 15, 'playing', now(), $3) RETURNING id`,
    [A, B, options.isAi === true],
  )
  const id = rows[0]?.id
  if (id === undefined) throw new Error('seed game failed')
  return id
}

/** Lùi `disconnected_at` về quá khứ để mô phỏng đã trôi bao lâu. */
async function backdateDisconnect(id: string, ms: number): Promise<void> {
  await ctx.db.query(
    `UPDATE games
        SET disconnected_at = now() - ($2::int * interval '1 millisecond')
      WHERE id = $1`,
    [id, ms],
  )
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, A)
  await ensurePlayer(ctx.db, B)
  gameId = await seedGame()
})

afterEach(async () => {
  await ctx.close()
})

describe('markDisconnected / clearDisconnected', () => {
  it('đánh dấu đúng người, đọc lại được', async () => {
    expect(await markDisconnected(ctx.db, gameId, A)).toBe(true)
    const state = await getDisconnectState(ctx.db, gameId)
    expect(state?.disconnectedPlayer).toBe(A)
    expect(state?.disconnectedAt).not.toBeNull()
  })

  it('đánh dấu lần 2 không ghi đè (giữ người rớt đầu tiên)', async () => {
    expect(await markDisconnected(ctx.db, gameId, A)).toBe(true)
    expect(await markDisconnected(ctx.db, gameId, B)).toBe(false)
    expect((await getDisconnectState(ctx.db, gameId))?.disconnectedPlayer).toBe(A)
  })

  it('người ngoài ván không đánh dấu được', async () => {
    expect(await markDisconnected(ctx.db, gameId, B.replace('aaaa', 'ffff'))).toBe(false)
  })

  it('ván AI không đánh dấu', async () => {
    const aiGame = await seedGame({ isAi: true })
    expect(await markDisconnected(ctx.db, aiGame, A)).toBe(false)
  })

  it('clear chỉ xoá dấu của CHÍNH người join lại', async () => {
    await markDisconnected(ctx.db, gameId, A)
    expect(await clearDisconnected(ctx.db, gameId, B)).toBe(false)
    expect((await getDisconnectState(ctx.db, gameId))?.disconnectedPlayer).toBe(A)
    expect(await clearDisconnected(ctx.db, gameId, A)).toBe(true)
    expect((await getDisconnectState(ctx.db, gameId))?.disconnectedPlayer).toBeNull()
  })
})

describe('claimDisconnectWin — AC2/AC5', () => {
  it('quá grace ⇒ claimer thắng, end_reason disconnect', async () => {
    await markDisconnected(ctx.db, gameId, B)
    await backdateDisconnect(gameId, DISCONNECT_GRACE_MS + 1_000)

    const claim = await claimDisconnectWin(ctx.db, gameId, A)
    expect(claim).toEqual({ ok: true, winner: 'black' })

    const { rows } = await ctx.db.query<{ status: string; end_reason: string; ended_at: string | null }>(
      'SELECT status, end_reason, ended_at FROM games WHERE id = $1',
      [gameId],
    )
    expect(rows[0]?.status).toBe('black_win')
    expect(rows[0]?.end_reason).toBe('disconnect')
    expect(rows[0]?.ended_at).not.toBeNull()
  })

  it('chưa đủ grace ⇒ too_early, DB không đổi', async () => {
    await markDisconnected(ctx.db, gameId, B)
    const claim = await claimDisconnectWin(ctx.db, gameId, A)
    expect(claim).toEqual({ ok: false, reason: 'too_early' })
    const { rows } = await ctx.db.query<{ status: string }>(
      'SELECT status FROM games WHERE id = $1', [gameId],
    )
    expect(rows[0]?.status).toBe('playing')
  })

  it('đối thủ đã quay lại ⇒ opponent_present', async () => {
    await markDisconnected(ctx.db, gameId, B)
    await backdateDisconnect(gameId, DISCONNECT_GRACE_MS + 1_000)
    await clearDisconnected(ctx.db, gameId, B)
    expect(await claimDisconnectWin(ctx.db, gameId, A)).toEqual({
      ok: false, reason: 'opponent_present',
    })
  })

  it('người đang rớt tự nhận thắng ⇒ opponent_present (không tự thắng)', async () => {
    await markDisconnected(ctx.db, gameId, B)
    await backdateDisconnect(gameId, DISCONNECT_GRACE_MS + 1_000)
    // B đang rớt, không được claim.
    expect(await claimDisconnectWin(ctx.db, gameId, B)).toEqual({
      ok: false, reason: 'opponent_present',
    })
  })

  it('người ngoài ván ⇒ not_a_player', async () => {
    await markDisconnected(ctx.db, gameId, B)
    await backdateDisconnect(gameId, DISCONNECT_GRACE_MS + 1_000)
    expect(await claimDisconnectWin(ctx.db, gameId, '00000000-0000-4000-8000-000000000000')).toEqual({
      ok: false, reason: 'not_a_player',
    })
  })

  it('ván đã kết thúc ⇒ not_playing', async () => {
    await ctx.db.query(
      "UPDATE games SET status = 'draw', ended_at = now() WHERE id = $1", [gameId],
    )
    expect(await claimDisconnectWin(ctx.db, gameId, A)).toEqual({
      ok: false, reason: 'not_playing',
    })
  })
})

describe('sweepAbandonedGames — AC4', () => {
  it('quá 10 phút ⇒ xử thắng cho người còn lại', async () => {
    await markDisconnected(ctx.db, gameId, B)
    await backdateDisconnect(gameId, DISCONNECT_ABANDON_MS + 60_000)

    const outcomes = await sweepAbandonedGames(ctx.db)
    expect(outcomes).toEqual([{ gameId, winner: 'black' }])
    const { rows } = await ctx.db.query<{ status: string; end_reason: string }>(
      'SELECT status, end_reason FROM games WHERE id = $1', [gameId],
    )
    expect(rows[0]?.status).toBe('black_win')
    expect(rows[0]?.end_reason).toBe('disconnect')
  })

  it('chưa đủ 10 phút ⇒ không đụng', async () => {
    await markDisconnected(ctx.db, gameId, B)
    await backdateDisconnect(gameId, 5 * 60_000)
    expect(await sweepAbandonedGames(ctx.db)).toEqual([])
    const { rows } = await ctx.db.query<{ status: string }>(
      'SELECT status FROM games WHERE id = $1', [gameId],
    )
    expect(rows[0]?.status).toBe('playing')
  })

  it('A rớt ⇒ B thắng (white)', async () => {
    await markDisconnected(ctx.db, gameId, A)
    await backdateDisconnect(gameId, DISCONNECT_ABANDON_MS + 1_000)
    const outcomes = await sweepAbandonedGames(ctx.db)
    expect(outcomes).toEqual([{ gameId, winner: 'white' }])
  })

  /**
   * Hồi quy 2026-12-15: phòng `109386` trên DB thật có `white_player NULL`,
   * `move_count=0` (người tạo mở link một mình rồi đóng tab) vẫn bị sweep xử
   * `white_win` + `end_reason=disconnect` ⇒ người chơi nhận một ván THUA cho
   * ván chưa từng có đối thủ, leaderboard/WCM bị cộng oan.
   */
  it('ván chỉ có MỘT ghế: người duy nhất rớt quá 10 phút ⇒ KHÔNG xử thắng cho ghế trống', async () => {
    const { rows } = await ctx.db.query<{ id: string }>(
      `INSERT INTO games (black_player, white_player, rule_set, board_size, status, started_at)
       VALUES ($1, NULL, 'vn', 15, 'playing', now()) RETURNING id`,
      [A],
    )
    const soloId = rows[0]?.id
    if (soloId === undefined) throw new Error('seed solo game failed')

    expect(await markDisconnected(ctx.db, soloId, A)).toBe(true)
    await backdateDisconnect(soloId, DISCONNECT_ABANDON_MS + 60_000)

    expect(await sweepAbandonedGames(ctx.db)).toEqual([])
    const after = await ctx.db.query<{ status: string; end_reason: string | null }>(
      'SELECT status, end_reason FROM games WHERE id = $1', [soloId],
    )
    expect(after.rows[0]).toEqual({ status: 'playing', end_reason: null })
  })

  it('không đụng ván AI', async () => {
    const aiGame = await seedGame({ isAi: true })
    // Ghi trực tiếp vì markDisconnected từ chối ván AI.
    await ctx.db.query(
      `UPDATE games SET disconnected_at = now() - interval '20 minutes', disconnected_player = $2
        WHERE id = $1`,
      [aiGame, A],
    )
    expect(await sweepAbandonedGames(ctx.db)).toEqual([])
    const { rows } = await ctx.db.query<{ status: string }>(
      'SELECT status FROM games WHERE id = $1', [aiGame],
    )
    expect(rows[0]?.status).toBe('playing')
  })

  it('idempotent — sweep lần 2 không trả lại ván đã xử', async () => {
    await markDisconnected(ctx.db, gameId, B)
    await backdateDisconnect(gameId, DISCONNECT_ABANDON_MS + 1_000)
    expect((await sweepAbandonedGames(ctx.db)).length).toBe(1)
    expect(await sweepAbandonedGames(ctx.db)).toEqual([])
  })
})

describe('CHECK games_disconnect_pair_consistent', () => {
  it('chỉ set disconnected_at mà không set player ⇒ DB chặn', async () => {
    await expect(
      ctx.db.query('UPDATE games SET disconnected_at = now() WHERE id = $1', [gameId]),
    ).rejects.toThrow(/games_disconnect_pair_consistent/)
  })
})
