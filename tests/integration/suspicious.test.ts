/**
 * F-20 AC4 — đánh dấu pattern bất thường, KHÔNG tự ban.
 * Kịch bản: 20 thắng liên tiếp trong < 5 phút ⇒ 1 cờ; có 1 thua ở giữa ⇒
 * không cờ; ván AI / thắng do disconnect ⇒ không cờ; gọi lại ⇒ dedup.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import {
  flagSuspiciousWinStreak,
  recentSuspiciousFlags,
} from '../../src/server/repo/suspicious'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const P = '11111111-2222-4333-8444-555555555555'
const O = '22222222-3333-4444-8555-666666666666'

let ctx: TestDb
let seq = 0

async function addGame(opts: {
  readonly winner: 'black' | 'white' | 'draw'
  readonly endReason?: string
  readonly isAi?: boolean
  readonly endedAt: Date
}): Promise<string> {
  const room = await createRoom(ctx.db, {
    mode: 'correspondence', ruleSet: 'vn', opening: 'none', boardSize: 15,
    creatorId: P, codeGenerator: () => ++seq % 1_000_000,
  })
  const status = opts.winner === 'draw' ? 'draw'
    : opts.winner === 'black' ? 'black_win' : 'white_win'
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                        board_size, status, end_reason, is_ai, move_log, move_count, ended_at)
     VALUES ($1, $2, $3, 'vn', 'none', 15, $4, $5, $6, 'D08C08E08I08F08A01G08B01H08', 9, $7)
     RETURNING id`,
    [room.id, P, opts.isAi === true ? null : O, status,
      opts.endReason ?? 'five', opts.isAi === true, opts.endedAt.toISOString()],
  )
  const id = rows[0]?.id
  if (id === undefined) throw new Error(' game insert failed')
  // trigger I6 cho phép append, KHÔNG cho ghi đè move_log — insert trực tiếp ở trên OK.
  return id
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, P)
  await ensurePlayer(ctx.db, O)
  seq = 0
})

afterEach(async () => ctx.close())

describe('F-20 AC4 — rapid win streak', () => {
  it('20 thắng liên tiếp trong < 5 phút ⇒ 1 cờ, KHÔNG tự ban', async () => {
    const start = Date.parse('2026-12-01T10:00:00.000Z')
    let last = ''
    for (let i = 0; i < 20; i += 1) {
      last = await addGame({ winner: 'black', endedAt: new Date(start + i * 1000) })
    }
    const flags = await flagSuspiciousWinStreak(ctx.db, last, new Date(start + 19_000))
    expect(flags).toHaveLength(1)
    expect(flags[0]).toMatchObject({ gameId: last, playerId: P, winStreak: 20 })
    // Không tự ban: player vẫn active, không có cột punishment.
    const { rows } = await ctx.db.query<{ deleted_at: string | null }>(
      'SELECT deleted_at FROM players WHERE id = $1', [P],
    )
    expect(rows[0]?.deleted_at).toBeNull()
    expect((await recentSuspiciousFlags(ctx.db)).length).toBe(1)
  })

  it('có 1 thua ở giữa ⇒ KHÔNG cờ', async () => {
    const start = Date.parse('2026-12-01T10:00:00.000Z')
    let last = ''
    for (let i = 0; i < 20; i += 1) {
      last = await addGame({
        winner: i === 10 ? 'white' : 'black',
        endedAt: new Date(start + i * 1000),
      })
    }
    expect(await flagSuspiciousWinStreak(ctx.db, last, new Date(start + 19_000))).toEqual([])
    expect((await recentSuspiciousFlags(ctx.db)).length).toBe(0)
  })

  it('ván AI hoặc thắng do disconnect ⇒ KHÔNG cờ', async () => {
    const start = Date.parse('2026-12-01T10:00:00.000Z')
    let last = ''
    for (let i = 0; i < 20; i += 1) {
      last = await addGame({ winner: 'black', endedAt: new Date(start + i * 1000) })
    }
    const aiGame = await addGame({ winner: 'black', isAi: true, endedAt: new Date(start + 20_000) })
    expect(await flagSuspiciousWinStreak(ctx.db, aiGame, new Date(start + 20_000))).toEqual([])

    const dcGame = await addGame({ winner: 'black', endReason: 'disconnect', endedAt: new Date(start + 21_000) })
    expect(await flagSuspiciousWinStreak(ctx.db, dcGame, new Date(start + 21_000))).toEqual([])
    // Ván cuối cùng của chuỗi thật vẫn được cờ khi gọi đúng.
    expect(await flagSuspiciousWinStreak(ctx.db, last, new Date(start + 19_000))).toHaveLength(1)
  })

  it('gọi lại cùng ván ⇒ dedup, vẫn 1 cờ', async () => {
    const start = Date.parse('2026-12-01T10:00:00.000Z')
    let last = ''
    for (let i = 0; i < 20; i += 1) {
      last = await addGame({ winner: 'black', endedAt: new Date(start + i * 1000) })
    }
    const at = new Date(start + 19_000)
    expect(await flagSuspiciousWinStreak(ctx.db, last, at)).toHaveLength(1)
    expect(await flagSuspiciousWinStreak(ctx.db, last, at)).toEqual([])
    expect((await recentSuspiciousFlags(ctx.db)).length).toBe(1)
  })

  it('19 thắng liên tiếp ⇒ CHƯA đủ ngưỡng 20', async () => {
    const start = Date.parse('2026-12-01T10:00:00.000Z')
    let last = ''
    for (let i = 0; i < 19; i += 1) {
      last = await addGame({ winner: 'black', endedAt: new Date(start + i * 1000) })
    }
    expect(await flagSuspiciousWinStreak(ctx.db, last, new Date(start + 18_000))).toEqual([])
  })
})
