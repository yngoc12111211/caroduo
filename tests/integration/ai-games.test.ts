/** Story 4-5 AC1/AC2/AC6 — createAiGame + commitAiMove + stats lọc is_ai. */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import {
  commitAiMove,
  createAiGame,
  isAiGame,
} from '../../src/server/repo/ai-games'
import { playerStats } from '../../src/server/repo/matches'
import { buildRoomView, findFinishedGamePlayers } from '../../src/server/repo/room-lookup'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const HUMAN = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const OTHER = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
let ctx: TestDb
let seq = 0

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, HUMAN)
  await ensurePlayer(ctx.db, OTHER)
  seq = 0
})

afterEach(async () => {
  await ctx.close()
})

describe('createAiGame — AC1/AC2', () => {
  it('is_ai=true, black=human, white=NULL, room playing', async () => {
    const game = await createAiGame(ctx.db, {
      humanId: HUMAN, ruleSet: 'vn', boardSize: 15,
      codeGenerator: () => 123_456,
    })
    expect(game.code).toBe('123456')
    expect(game.color).toBe('black')
    expect(await isAiGame(ctx.db, game.gameId)).toBe(true)

    const { rows } = await ctx.db.query<{
      is_ai: boolean
      black_player: string | null
      white_player: string | null
      status: string
    }>(
      'SELECT is_ai, black_player, white_player, status FROM games WHERE id = $1',
      [game.gameId],
    )
    expect(rows[0]).toMatchObject({
      is_ai: true, black_player: HUMAN, white_player: null, status: 'playing',
    })
    expect((await buildRoomView(ctx.db, game.code)).kind).toBe('playing')
  })
})

describe('commitAiMove — AC6', () => {
  it('append đúng move_log + move_count, optimistic chặn double', async () => {
    const game = await createAiGame(ctx.db, {
      humanId: HUMAN, ruleSet: 'vn', boardSize: 15,
      codeGenerator: () => ++seq % 1_000_000,
    })
    // Human đi H08 trước (move_count 1), AI đáp J08 (col 9, row 7).
    await ctx.db.query(
      "UPDATE games SET move_log = 'H08', move_count = 1 WHERE id = $1",
      [game.gameId],
    )
    expect(await commitAiMove(ctx.db, {
      gameId: game.gameId, col: 9, row: 7, boardSize: 15,
      expectedMoveCount: 1, status: 'playing',
    })).toBe(true)
    const { rows } = await ctx.db.query<{ move_log: string; move_count: number }>(
      'SELECT move_log, move_count FROM games WHERE id = $1',
      [game.gameId],
    )
    expect(rows[0]).toMatchObject({ move_log: 'H08J08', move_count: 2 })
    expect(await commitAiMove(ctx.db, {
      gameId: game.gameId, col: 0, row: 0, boardSize: 15,
      expectedMoveCount: 1, status: 'playing',
    })).toBe(false)
  })

  it('từ chối commit vào ván PvP (is_ai=false)', async () => {
    const { rows } = await ctx.db.query<{ id: string }>(
      `INSERT INTO games (black_player, white_player, rule_set, board_size, status, started_at)
       VALUES ($1, $1, 'vn', 15, 'playing', now()) RETURNING id`,
      [HUMAN],
    )
    const gameId = rows[0]?.id ?? ''
    expect(await commitAiMove(ctx.db, {
      gameId, col: 0, row: 0, boardSize: 15,
      expectedMoveCount: 0, status: 'playing',
    })).toBe(false)
  })
})

describe('findFinishedGamePlayers — F-18 AC2 (ván AI)', () => {
  it('trả về ghế Đen của ván AI đã kết thúc + cờ isAi', async () => {
    /**
     * Màn hình kết quả cần biết người xem có phải participant để hiện nút
     * "Đấu lại". Trước 2026-12-13 hàm này lọc `is_ai = false`, nên ván solo
     * (đường rơi chính: "Đánh với AI") không bao giờ có nút đấu lại.
     */
    const game = await createAiGame(ctx.db, {
      humanId: HUMAN, ruleSet: 'vn', boardSize: 15,
      codeGenerator: () => ++seq % 1_000_000,
    })
    await ctx.db.query(
      "UPDATE games SET status = 'black_win', ended_at = now() WHERE id = $1",
      [game.gameId],
    )
    const view = await buildRoomView(ctx.db, game.code)
    expect(view.kind).toBe('finished')
    if (view.kind !== 'finished') return
    const players = await findFinishedGamePlayers(ctx.db, view.room.id)
    expect(players).toEqual({ black: HUMAN, white: null, isAi: true, endReason: null })
  })

  it('ván PvP: trả cả hai ghế + isAi=false + end_reason', async () => {
    const room = await createRoom(ctx.db, {
      mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: HUMAN, codeGenerator: () => ++seq % 1_000_000,
    })
    await ctx.db.query(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, board_size,
                          status, end_reason, started_at, ended_at, is_ai)
       VALUES ($1, $2, $3, 'vn', 15, 'black_win', 'disconnect', now(), now(), false)`,
      [room.id, HUMAN, OTHER],
    )
    // `end_reason` phải tới được trang kết quả, nếu không nó nói "5 quân liên
    // tiếp" cho một ván thắng do đối thủ rời.
    expect(await findFinishedGamePlayers(ctx.db, room.id))
      .toEqual({ black: HUMAN, white: OTHER, isAi: false, endReason: 'disconnect' })
  })
})

describe('stats — F-11 AC2', () => {
  it('ván AI thắng KHÔNG tính vào playerStats', async () => {
    const game = await createAiGame(ctx.db, {
      humanId: HUMAN, ruleSet: 'vn', boardSize: 15,
      codeGenerator: () => ++seq % 1_000_000,
    })
    await ctx.db.query(
      "UPDATE games SET status = 'black_win', ended_at = now() WHERE id = $1",
      [game.gameId],
    )
    expect(await playerStats(ctx.db, HUMAN)).toEqual({ wins: 0, losses: 0, draws: 0 })

    await ctx.db.query(
      `INSERT INTO games (black_player, white_player, rule_set, board_size, status, started_at, ended_at, is_ai)
       VALUES ($1, $2, 'vn', 15, 'black_win', now(), now(), false)`,
      [HUMAN, OTHER],
    )
    expect(await playerStats(ctx.db, HUMAN)).toEqual({ wins: 1, losses: 0, draws: 0 })
  })
})
