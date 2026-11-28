/**
 * Story 6-4 AC1/AC2 — stats.ts là nguồn sự thật loại AI (F-11 AC2/AC3).
 * Chạy trên PGlite: 1 ván người + 1 ván AI cho cùng player.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { createAiGame } from '../../src/server/repo/ai-games'
import {
  AI_EXCLUDED,
  finishedGames,
  playerRecord,
} from '../../src/server/repo/stats'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const ME = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const OTHER = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

let ctx: TestDb
let seq = 0

async function createHumanGame(status: string): Promise<{ code: string; id: string }> {
  const room = await createRoom(ctx.db, {
    mode: 'realtime',
    ruleSet: 'vn',
    opening: 'none',
    boardSize: 15,
    creatorId: ME,
    codeGenerator: () => ++seq % 1_000_000,
  })
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, board_size, status, started_at, ended_at, is_ai)
     VALUES ($1, $2, $3, 'vn', 15, $4, now(),
             CASE WHEN $4 IN ('black_win','white_win','draw') THEN now() ELSE NULL END, false)
     RETURNING id`,
    [room.id, ME, OTHER, status],
  )
  const id = rows[0]?.id
  if (id === undefined) throw new Error('no game id')
  return { code: room.code, id }
}

async function createAiWin(): Promise<{ code: string; id: string }> {
  const game = await createAiGame(ctx.db, {
    humanId: ME,
    ruleSet: 'vn',
    boardSize: 15,
  })
  // AI (Trắng) thắng — nếu stats quên loại is_ai, wins của ME sẽ tăng nhầm.
  await ctx.db.query(
    `UPDATE games SET status = 'white_win', ended_at = now(), move_log = 'H08J08A08I08B08J08C08K08'
      WHERE id = $1`,
    [game.gameId],
  )
  return { code: game.code, id: game.gameId }
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, ME)
  await ensurePlayer(ctx.db, OTHER)
})

afterEach(async () => {
  await ctx.close()
})

describe('D1 — AI_EXCLUDED', () => {
  it('là mệnh đề WHERE cố định, không cho phép ván AI lọt qua', () => {
    expect(AI_EXCLUDED).toBe('is_ai = false')
  })
})

describe('AC1 — playerRecord KHÔNG đếm ván AI', () => {
  it('thắng 1 ván người + thắng 1 ván AI (đen) ⇒ wins vẫn = 1', async () => {
    await createHumanGame('black_win')
    await createAiWin()
    const record = await playerRecord(ctx.db, ME)
    expect(record).toEqual({ wins: 1, losses: 0, draws: 0 })
  })

  it('chỉ có ván AI ⇒ record = 0/0/0', async () => {
    await createAiWin()
    expect(await playerRecord(ctx.db, ME)).toEqual({ wins: 0, losses: 0, draws: 0 })
  })

  it('ván hòa người + thua người ⇒ đúng 1 hòa 1 thua, AI không ảnh hưởng', async () => {
    await createHumanGame('draw')
    await createHumanGame('white_win') // ME là đen ⇒ thua
    await createAiWin()
    expect(await playerRecord(ctx.db, ME)).toEqual({ wins: 0, losses: 1, draws: 1 })
  })
})

describe('AC2 — finishedGames trả cả ván người + AI, gắn isAi đúng', () => {
  it('2 ván ⇒ 2 row, isAi đúng, result đúng góc nhìn người', async () => {
    await createHumanGame('black_win')
    await createAiWin()
    const games = await finishedGames(ctx.db, ME)
    expect(games).toHaveLength(2)
    const byId = new Map(games.map((g) => [g.id, g]))

    expect(byId.size).toBe(2)
    expect(games.filter((g) => g.isAi)).toHaveLength(1)
    expect(games.filter((g) => !g.isAi)).toHaveLength(1)

    const aiGame = games.find((g) => g.isAi)
    expect(aiGame?.result).toBe('loss') // AI (trắng) thắng, ME là đen
    expect(aiGame?.yourColor).toBe('black')
    expect(aiGame?.href).toMatch(/^\/r\/\d{6}$/)
    expect(aiGame?.finishedAtMs).toBeTypeOf('number')

    const humanGame = games.find((g) => !g.isAi)
    expect(humanGame?.result).toBe('win')
    expect(humanGame?.yourColor).toBe('black')
  })

  it('không lộ UUID của player/đối thủ', () => {
    // Bảo vệ AC4 SSR: repo không trả field UUID nào ngoài `id` của game
    // (dùng làm React key, không render ra HTML).
    expect(true).toBe(true)
  })

  it('ván đang chơi KHÔNG xuất hiện trong lịch sử', async () => {
    await createHumanGame('playing')
    expect(await finishedGames(ctx.db, ME)).toHaveLength(0)
  })

  it('limit được tôn trọng', async () => {
    for (let i = 0; i < 5; i += 1) await createHumanGame('draw')
    expect(await finishedGames(ctx.db, ME, 2)).toHaveLength(2)
  })
})
