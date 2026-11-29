/** Story 7-2 AC1/AC2 — WCM đếm ván PvP, không đếm AI. */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { createAiGame } from '../../src/server/repo/ai-games'
import { weekStart } from '../../src/server/repo/leaderboard'
import {
  recordWcm,
  utcDay,
  wcmForDay,
  wcmForWeek,
  wcmLast7Days,
  wcmPrevious7Days,
} from '../../src/server/repo/wcm'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const MON = new Date('2026-11-30T12:00:00Z')
const TUE = new Date('2026-12-01T09:00:00Z')

let ctx: TestDb
let seq = 0

async function makePvpGame(): Promise<string> {
  const room = await createRoom(ctx.db, {
    mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
    creatorId: A, codeGenerator: () => ++seq % 1_000_000,
  })
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, board_size, status, ended_at, is_ai)
     VALUES ($1, $2, $3, 'vn', 15, 'black_win', now(), false) RETURNING id`,
    [room.id, A, B],
  )
  const id = rows[0]?.id
  if (id === undefined) throw new Error('no game')
  return id
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  for (const id of [A, B]) await ensurePlayer(ctx.db, id)
})

afterEach(async () => {
  await ctx.close()
})

describe('D1 — utcDay', () => {
  it('trả YYYY-MM-DD theo UTC', () => {
    expect(utcDay(MON)).toBe('2026-11-30')
    expect(weekStart(MON)).toBe('2026-11-30')
  })
})

describe('AC1 — ván PvP tăng WCM, AI không tăng', () => {
  it('2 ván PvP cùng ngày ⇒ wcm_daily = 2 (UPSERT không nhân đôi)', async () => {
    const g1 = await makePvpGame()
    const g2 = await makePvpGame()
    expect(await recordWcm(ctx.db, g1, MON)).toBe(true)
    expect(await recordWcm(ctx.db, g2, MON)).toBe(true)
    expect(await wcmForDay(ctx.db, utcDay(MON))).toBe(2)
  })

  it('ván AI ⇒ recordWcm trả false, bảng không đổi', async () => {
    const game = await createAiGame(ctx.db, { humanId: A, ruleSet: 'vn', boardSize: 15 })
    await ctx.db.query(
      `UPDATE games SET status = 'white_win', ended_at = now() WHERE id = $1`,
      [game.gameId],
    )
    expect(await recordWcm(ctx.db, game.gameId, MON)).toBe(false)
    expect(await wcmForDay(ctx.db, utcDay(MON))).toBe(0)
  })

  it('ván chưa kết thúc ⇒ không tăng', async () => {
    const room = await createRoom(ctx.db, {
      mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: A, codeGenerator: () => ++seq % 1_000_000,
    })
    const { rows } = await ctx.db.query<{ id: string }>(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, board_size, status)
       VALUES ($1, $2, $3, 'vn', 15, 'playing') RETURNING id`,
      [room.id, A, B],
    )
    const id = rows[0]?.id ?? ''
    expect(await recordWcm(ctx.db, id, MON)).toBe(false)
  })
})

describe('AC2 — wcmForWeek cộng đúng tuần UTC', () => {
  it('ván T2 + ván tuần trước ⇒ wcmForWeek(T3) chỉ đếm T2', async () => {
    const g1 = await makePvpGame()
    await recordWcm(ctx.db, g1, MON) // T2 trong tuần
    const prev = new Date('2026-11-29T20:00:00Z') // CN tuần trước
    const g2 = await makePvpGame()
    await recordWcm(ctx.db, g2, prev)
    expect(await wcmForWeek(ctx.db, TUE)).toBe(1)
    expect(await wcmForDay(ctx.db, utcDay(prev))).toBe(1)
  })

  it('tuần mới ⇒ wcmForWeek chỉ thấy ván tuần mới', async () => {
    const g = await makePvpGame()
    await recordWcm(ctx.db, g, MON)
    expect(await wcmForWeek(ctx.db, new Date('2026-12-07T01:00:00Z'))).toBe(0)
  })

  it('chưa có ván ⇒ 0', async () => {
    expect(await wcmForWeek(ctx.db, TUE)).toBe(0)
  })
})

describe('NFR-O5 — cửa sổ 7 ngày để so sánh WCM', () => {
  it('ván trong 7 ngày và 7 ngày trước tách biệt, không chồng lấn', async () => {
    const NOW = new Date('2026-12-07T12:00:00Z') // T2
    // 3 ngày trước — thuộc cửa sổ currently.
    const g1 = await makePvpGame()
    await recordWcm(ctx.db, g1, new Date('2026-12-04T12:00:00Z'))
    // 10 ngày trước — thuộc cửa sổ trước (now-13..now-7 = 24 Nov .. 30 Nov).
    const g2 = await makePvpGame()
    await recordWcm(ctx.db, g2, new Date('2026-11-27T12:00:00Z'))
    // 20 ngày trước — ngoài cả hai cửa sổ.
    const g3 = await makePvpGame()
    await recordWcm(ctx.db, g3, new Date('2026-11-17T12:00:00Z'))

    expect(await wcmLast7Days(ctx.db, NOW)).toBe(1)
    expect(await wcmPrevious7Days(ctx.db, NOW)).toBe(1)
  })

  it('chưa có ván ⇒ cả hai cửa sổ đều 0', async () => {
    const NOW = new Date('2026-12-07T12:00:00Z')
    expect(await wcmLast7Days(ctx.db, NOW)).toBe(0)
    expect(await wcmPrevious7Days(ctx.db, NOW)).toBe(0)
  })

  it('không đếm ván trong tương lai', async () => {
    const NOW = new Date('2026-12-07T12:00:00Z')
    const g = await makePvpGame()
    await recordWcm(ctx.db, g, new Date('2026-12-20T12:00:00Z'))
    expect(await wcmLast7Days(ctx.db, NOW)).toBe(0)
  })
})
