/**
 * F-12 AC2 — win rate AI đo từ games thật (không mô phỏng).
 * Chỉ include ván is_ai=true đã kết thúc; bỏ abandoned/playing.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { aiWinRate } from '../../src/server/repo/ai-winrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const P = '44444444-5555-4666-8777-888888888888'

let ctx: TestDb

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, P)
})

afterEach(async () => ctx.close())

async function seed(status: string, isAi: boolean, endedDaysAgo = 0): Promise<void> {
  await ctx.db.query(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                        board_size, status, is_ai, ended_at)
     VALUES (NULL, $1, NULL, 'vn', 'none', 15, $2, $3, now() - ($4::int * interval '1 day'))`,
    [P, status, isAi, endedDaysAgo],
  )
}

describe('F-12 AC2 — win rate AI thực', () => {
  it('không có ván ⇒ rate null, inTargetBand=false', async () => {
    const r = await aiWinRate(ctx.db)
    expect(r.games).toBe(0)
    expect(r.aiWinRate).toBeNull()
    expect(r.inTargetBand).toBe(false)
  })

  it('chỉ đếm ván AI thật đã kết thúc; PvP/playing/abandoned bị loại', async () => {
    await seed('white_win', true)   // AI thắng
    await seed('black_win', true)   // người thắng
    await seed('white_win', false)  // PvP — KHÔNG đếm
    await seed('abandoned', true)   // bỏ cuộc — KHÔNG đếm rate
    await ctx.db.query(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule, board_size, status, is_ai)
       VALUES (NULL, $1, NULL, 'vn', 'none', 15, 'playing', true)`,
      [P],
    )

    const r = await aiWinRate(ctx.db)
    expect(r.games).toBe(3) // 3 ván AI đã kết thúc (kể cả abandoned); playing/PvP bị loại
    expect(r.aiWins).toBe(1)
    expect(r.humanWins).toBe(1)
    expect(r.abandoned).toBe(1)
    expect(r.aiWinRate).toBe(0.5)
    expect(r.inTargetBand).toBe(true)
  })

  it('lọc theo số ngày gần đây', async () => {
    await seed('white_win', true, 1)
    await seed('black_win', true, 40)
    const all = await aiWinRate(ctx.db)
    const recent = await aiWinRate(ctx.db, { sinceDays: 7 })
    expect(all.games).toBe(2)
    expect(recent.games).toBe(1)
    expect(recent.aiWinRate).toBe(1)
  })

  it('win rate ngoài dải 40–60% ⇒ inTargetBand=false', async () => {
    for (let i = 0; i < 8; i += 1) await seed('white_win', true)
    await seed('black_win', true)
    await seed('black_win', true)
    const r = await aiWinRate(ctx.db)
    expect(r.aiWinRate).toBe(0.8)
    expect(r.inTargetBand).toBe(false)
  })
})
