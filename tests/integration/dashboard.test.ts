/**
 * Story 3-4 AC1/AC3–AC5 — repo dashboard trên PGlite.
 * Kiểm SELECT-only: sau khi gọi repo, players/games không đổi (AC5).
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import {
  findOngoingGames,
  MAX_DASHBOARD_GAMES,
} from '../../src/server/repo/dashboard'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const ME = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const OTHER = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const NOW = new Date('2026-11-28T12:00:00Z')

let ctx: TestDb
let seq = 0

async function makeGame(overrides: {
  black?: string | null
  white?: string | null
  moveCount?: number
  startedAt?: string
  status?: string
  roomStatus?: string
  ownerOnly?: boolean
} = {}) {
  const room = await createRoom(ctx.db, {
    mode: 'realtime',
    ruleSet: 'vn',
    opening: 'none',
    boardSize: 15,
    creatorId: overrides.black ?? ME,
    codeGenerator: () => ++seq % 1_000_000,
  })
  if (overrides.roomStatus !== undefined && overrides.roomStatus !== 'waiting') {
    await ctx.db.query('UPDATE rooms SET status = $1 WHERE id = $2', [overrides.roomStatus, room.id])
  }
  await ctx.db.query(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, board_size, move_count, status, started_at, ended_at)
     VALUES ($1, $2, $3, 'vn', 15, $4, $5, $6,
             CASE WHEN $5 IN ('black_win','white_win','draw') THEN now() ELSE NULL END)`,
    [
      room.id,
      overrides.black === undefined ? ME : overrides.black,
      overrides.white === undefined ? OTHER : overrides.white,
      overrides.moveCount ?? 0,
      overrides.status ?? 'playing',
      overrides.startedAt ?? NOW.toISOString(),
    ],
  )
  return room
}

async function count(table: string): Promise<number> {
  const { rows } = await ctx.db.query<{ count: number }>(`SELECT count(*)::int AS count FROM ${table}`)
  return rows[0]?.count ?? -1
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

describe('AC1 — danh sách ván, đối thủ, lượt', () => {
  it('2 ván của tôi ⇒ 2 row, link /r/<code>, tên màu đúng', async () => {
    const a = await makeGame({ black: ME, white: OTHER, moveCount: 0 })
    const b = await makeGame({ black: OTHER, white: ME, moveCount: 3 })
    const games = await findOngoingGames(ctx.db, ME, NOW)
    expect(games).toHaveLength(2)
    const byCode = new Map(games.map((g) => [g.code, g]))
    expect(byCode.get(a.code)).toMatchObject({
      yourColor: 'black',
      opponentColor: 'white',
      turn: 'black',
      yourTurn: true,
      href: `/r/${a.code}`,
    })
    expect(byCode.get(b.code)).toMatchObject({
      yourColor: 'white',
      opponentColor: 'black',
      turn: 'white',
      yourTurn: true,
    })
  })

  it('lượt đối thủ ⇒ yourTurn=false', async () => {
    const room = await makeGame({ black: ME, white: OTHER, moveCount: 1 })
    const [game] = await findOngoingGames(ctx.db, ME, NOW)
    expect(game?.code).toBe(room.code)
    expect(game?.turn).toBe('white')
    expect(game?.yourTurn).toBe(false)
  })
})

describe('6-4 AC3 — nhãn isAi cho ván AI', () => {
  it('ván AI ⇒ isAi=true, ván người ⇒ isAi=false', async () => {
    const room = await makeGame()
    await ctx.db.query('UPDATE games SET is_ai = true WHERE room_id = $1', [room.id])
    const [game] = await findOngoingGames(ctx.db, ME, NOW)
    expect(game?.isAi).toBe(true)

    const room2 = await makeGame()
    const games = await findOngoingGames(ctx.db, ME, NOW)
    expect(games.find((g) => g.code === room2.code)?.isAi).toBe(false)
  })
})

describe('AC4 — chỉ ván của mình, không lộ UUID', () => {
  it('ván của người khác ⇒ không xuất hiện', async () => {
    await makeGame({ black: OTHER, white: null })
    expect(await findOngoingGames(ctx.db, ME, NOW)).toHaveLength(0)
  })

  it('kết quả không chứa UUID của player', async () => {
    await makeGame()
    const games = await findOngoingGames(ctx.db, ME, NOW)
    expect(JSON.stringify(games)).not.toContain(ME)
    expect(JSON.stringify(games)).not.toContain(OTHER)
  })

  it('room expired ⇒ không hiện (link /r sẽ báo hết hạn)', async () => {
    await makeGame({ roomStatus: 'expired' })
    expect(await findOngoingGames(ctx.db, ME, NOW)).toHaveLength(0)
  })

  it('game đã kết thúc ⇒ không hiện', async () => {
    await makeGame({ status: 'black_win' })
    expect(await findOngoingGames(ctx.db, ME, NOW)).toHaveLength(0)
  })
})

describe('AC3 — badge 7 ngày', () => {
  it('started_at 8 ngày trước ⇒ stale=true', async () => {
    const old = new Date(NOW.getTime() - 8 * 24 * 3600_000)
    await makeGame({ startedAt: old.toISOString() })
    const [game] = await findOngoingGames(ctx.db, ME, NOW)
    expect(game?.stale).toBe(true)
  })

  it('ván mới ⇒ stale=false', async () => {
    await makeGame({ startedAt: NOW.toISOString() })
    const [game] = await findOngoingGames(ctx.db, ME, NOW)
    expect(game?.stale).toBe(false)
  })
})

describe('AC5 — SELECT-only', () => {
  it('gọi repo không đổi players / games', async () => {
    await makeGame()
    const beforePlayers = await count('players')
    const beforeGames = await count('games')
    await findOngoingGames(ctx.db, ME, NOW)
    expect(await count('players')).toBe(beforePlayers)
    expect(await count('games')).toBe(beforeGames)
  })

  it(`LIMIT ${MAX_DASHBOARD_GAMES} được áp (tạo 21 ván ⇒ trả 20)`, async () => {
    for (let i = 0; i < 21; i += 1) await makeGame()
    const games = await findOngoingGames(ctx.db, ME, NOW)
    expect(games).toHaveLength(MAX_DASHBOARD_GAMES)
  })
})
