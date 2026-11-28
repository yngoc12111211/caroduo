/** Story 5-3 AC2/AC3 — reconcileOnStartup + disconnectedAtMs. */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import {
  DISCONNECT_ABANDON_MS,
  DISCONNECT_GRACE_MS,
  graceRemainingMs,
  markDisconnected,
  reconcileOnStartup,
  getDisconnectState,
} from '../../src/server/repo/disconnects'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

let ctx: TestDb
let gameId: string

async function seedGame(options: { isAi?: boolean } = {}): Promise<string> {
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (black_player, white_player, rule_set, board_size, status, started_at, is_ai)
     VALUES ($1, $2, 'vn', 15, 'playing', now(), $3) RETURNING id`,
    [A, B, options.isAi === true],
  )
  const id = rows[0]?.id
  if (id === undefined) throw new Error('seed failed')
  return id
}

async function backdate(id: string, ms: number): Promise<void> {
  await ctx.db.query(
    `UPDATE games SET disconnected_at = now() - ($2::int * interval '1 millisecond')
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

describe('reconcileOnStartup — AC2', () => {
  it('đóng ván bỏ > 10 phút NGAY (không chờ interval)', async () => {
    await markDisconnected(ctx.db, gameId, B)
    await backdate(gameId, DISCONNECT_ABANDON_MS + 1_000)

    const outcomes = await reconcileOnStartup(ctx.db)
    expect(outcomes).toEqual([{ gameId, winner: 'black' }])
    const { rows } = await ctx.db.query<{ status: string; end_reason: string }>(
      'SELECT status, end_reason FROM games WHERE id = $1', [gameId],
    )
    expect(rows[0]).toMatchObject({ status: 'black_win', end_reason: 'disconnect' })
  })

  it('ván không có ai rớt ⇒ không đụng', async () => {
    expect(await reconcileOnStartup(ctx.db)).toEqual([])
  })

  it('vái AI có disconnected_at (dữ liệu cũ) ⇒ không đụng', async () => {
    const aiGame = await seedGame({ isAi: true })
    await ctx.db.query(
      `UPDATE games SET disconnected_at = now() - interval '30 minutes', disconnected_player = $2
        WHERE id = $1`,
      [aiGame, A],
    )
    const outcomes = await reconcileOnStartup(ctx.db)
    expect(outcomes.map((o) => o.gameId)).not.toContain(aiGame)
  })

  it('idempotent khi gọi 2 lần liên tiếp', async () => {
    await markDisconnected(ctx.db, gameId, B)
    await backdate(gameId, DISCONNECT_ABANDON_MS + 1_000)
    expect((await reconcileOnStartup(ctx.db)).length).toBe(1)
    expect(await reconcileOnStartup(ctx.db)).toEqual([])
  })

  it('nowMs injectable — mô phỏng "tương lai 11 phút"', async () => {
    await markDisconnected(ctx.db, gameId, B)
    const outcomes = await reconcileOnStartup(ctx.db, Date.now() + DISCONNECT_ABANDON_MS + 60_000)
    expect(outcomes).toEqual([{ gameId, winner: 'black' }])
  })
})

describe('disconnectedAtMs + graceRemainingMs — AC3', () => {
  it('đọc được epoch ms và tính grace còn lại ~5 phút trước khi hết', async () => {
    await markDisconnected(ctx.db, gameId, B)
    await backdate(gameId, 5 * 60_000)

    const state = await getDisconnectState(ctx.db, gameId)
    expect(state?.disconnectedAtMs).not.toBeNull()
    if (state?.disconnectedAtMs === null || state?.disconnectedAtMs === undefined) {
      throw new Error('thiếu disconnectedAtMs')
    }
    const remaining = graceRemainingMs(state.disconnectedAtMs, Date.now(), DISCONNECT_GRACE_MS)
    // Đã vắng 5 phút ⇒ grace 60s đã hết từ lâu.
    expect(remaining).toBe(0)
    // Nhưng vẫn chưa tới ngưỡng bỏ hoang 10 phút ⇒ reconcile không đụng.
    expect(await reconcileOnStartup(ctx.db)).toEqual([])
  })

  it('vắng 20s ⇒ grace còn ~40s (không reset 60s)', async () => {
    await markDisconnected(ctx.db, gameId, B)
    await backdate(gameId, 20_000)

    const state = await getDisconnectState(ctx.db, gameId)
    if (state?.disconnectedAtMs === null || state?.disconnectedAtMs === undefined) {
      throw new Error('thiếu disconnectedAtMs')
    }
    const remaining = graceRemainingMs(state.disconnectedAtMs, Date.now(), DISCONNECT_GRACE_MS)
    expect(remaining).toBeGreaterThan(35_000)
    expect(remaining).toBeLessThanOrEqual(40_000)
  })

  it('không ai rớt ⇒ disconnectedAtMs null', async () => {
    const state = await getDisconnectState(ctx.db, gameId)
    expect(state?.disconnectedAtMs).toBeNull()
    expect(state?.disconnectedPlayer).toBeNull()
  })
})
