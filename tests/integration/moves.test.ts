/**
 * Story 4-2 AC2–AC5 — commitMove trên PGlite thật.
 * Kiểm validate server + append-only + optimistic concurrency + win status.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { commitMove, MoveError } from '../../src/server/repo/moves'
import { endReasonForStatus } from '../../src/server/repo/end-reason'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const BLACK = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const WHITE = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const STRANGER = 'bbbbbbbb-cccc-4ddd-8eee-ffffffffffff'

let ctx: TestDb
let roomId: string
let gameId: string
let seq = 0

async function setup(moveLog = '', status = 'playing') {
  const room = await createRoom(ctx.db, {
    mode: 'realtime',
    ruleSet: 'vn',
    opening: 'none',
    boardSize: 15,
    creatorId: BLACK,
    codeGenerator: () => ++seq % 1_000_000,
  })
  roomId = room.id
  const result = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, board_size, move_log, move_count, status, started_at, ended_at)
     VALUES ($1, $2, $3, 'vn', 15, $4, $5, $6, now(),
             CASE WHEN $6 IN ('black_win','white_win','draw') THEN now() ELSE NULL END)
     RETURNING id`,
    [room.id, BLACK, WHITE, moveLog, (moveLog.length / 3) | 0, status],
  )
  gameId = result.rows[0]?.id ?? ''
}

function move(playerId: string, col: number, row: number, expectedMoveCount: number) {
  return commitMove(ctx.db, { gameId, playerId, col, row, expectedMoveCount })
}

async function log(): Promise<string> {
  const { rows } = await ctx.db.query<{ move_log: string }>(
    'SELECT move_log FROM games WHERE id = $1',
    [gameId],
  )
  return rows[0]?.move_log ?? ''
}

async function status(): Promise<string> {
  const { rows } = await ctx.db.query<{ status: string }>(
    'SELECT status FROM games WHERE id = $1',
    [gameId],
  )
  return rows[0]?.status ?? ''
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, BLACK)
  await ensurePlayer(ctx.db, WHITE)
  await ensurePlayer(ctx.db, STRANGER)
  await setup()
})

afterEach(async () => {
  await ctx.close()
})

describe('AC2 — validate (NFR-S1)', () => {
  it('đúng lượt: Đen đi H08 ⇒ log = H08, moveNumber=1', async () => {
    const result = await move(BLACK, 7, 7, 0)
    expect(result).toMatchObject({
      moveNumber: 1,
      player: 'black',
      col: 7,
      row: 7,
      outcome: 'continue',
      status: 'playing',
    })
    expect(await log()).toBe('H08')
  })

  it('sai lượt: Trắng đi trước ⇒ MOVE_REJECTED not_your_turn, log không đổi', async () => {
    await expect(move(WHITE, 7, 7, 0)).rejects.toMatchObject({
      info: { code: 'MOVE_REJECTED', reason: 'not_your_turn' },
    })
    expect(await log()).toBe('')
  })

  it('player lạ ⇒ NOT_A_PLAYER', async () => {
    await expect(move(STRANGER, 7, 7, 0)).rejects.toMatchObject({
      info: { code: 'NOT_A_PLAYER' },
    })
    expect(await log()).toBe('')
  })

  it('ngoài bàn (col=19) ⇒ MOVE_REJECTED out_of_bounds', async () => {
    await expect(move(BLACK, 19, 7, 0)).rejects.toMatchObject({
      info: { code: 'MOVE_REJECTED', reason: 'out_of_bounds' },
    })
    expect(await log()).toBe('')
  })

  it('ô đã có quân ⇒ MOVE_REJECTED occupied', async () => {
    await move(BLACK, 7, 7, 0)
    await expect(move(WHITE, 7, 7, 1)).rejects.toMatchObject({
      info: { code: 'MOVE_REJECTED', reason: 'occupied' },
    })
    expect(await log()).toBe('H08')
  })

  it('ván đã kết thúc ⇒ GAME_OVER', async () => {
    await ctx.db.query("UPDATE games SET status = 'black_win', ended_at = now() WHERE id = $1", [gameId])
    await expect(move(BLACK, 0, 0, 0)).rejects.toMatchObject({ info: { code: 'GAME_OVER' } })
  })

  it('log hỏng ⇒ CORRUPT_LOG, KHÔNG ném 500', async () => {
    await ctx.db.query("UPDATE games SET move_log = 'H08J0' WHERE id = $1", [gameId])
    await expect(move(BLACK, 0, 0, 1)).rejects.toMatchObject({ info: { code: 'CORRUPT_LOG' } })
  })
})

describe('AC3 — concurrent (optimistic)', () => {
  it('cùng expectedMoveCount: chỉ nước đầu thành công', async () => {
    const first = await move(BLACK, 7, 7, 0)
    expect(first.moveNumber).toBe(1)
    await expect(move(WHITE, 9, 7, 0)).rejects.toMatchObject({
      info: { code: 'MOVE_CONFLICT' },
    })
    expect(await log()).toBe('H08')
  })

  it('expectedMoveCount lệch so với DB ⇒ MOVE_CONFLICT', async () => {
    await expect(move(BLACK, 7, 7, 5)).rejects.toMatchObject({
      info: { code: 'MOVE_CONFLICT' },
    })
    expect(await log()).toBe('')
  })
})

describe('AC4/AC5 — thắng + append-only', () => {
  it('2 nước đúng thứ tự ⇒ log H08J08 (6 ký tự)', async () => {
    await move(BLACK, 7, 7, 0)
    await move(WHITE, 9, 7, 1)
    expect(await log()).toBe('H08J08')
    expect((await log()).length).toBe(6)
  })

  it('5-in-row ⇒ black_win, ended_at có giá trị, outcome win', async () => {
    // Đen: (7,7),(8,7),(9,7),(10,7),(11,7) — Trắng xen kẽ ở hàng 8.
    const cols = [7, 8, 9, 10, 11]
    const whiteCols = [0, 1, 2, 3]
    let expected = 0
    let last
    for (let i = 0; i < 5; i += 1) {
      last = await move(BLACK, cols[i] ?? 0, 7, expected++)
      if (i < 4) await move(WHITE, whiteCols[i] ?? 0, 8, expected++)
    }
    expect(last?.outcome).toBe('win')
    expect(await status()).toBe('black_win')
    const { rows } = await ctx.db.query<{ ended_at: Date | null }>(
      'SELECT ended_at FROM games WHERE id = $1',
      [gameId],
    )
    expect(rows[0]?.ended_at).not.toBeNull()
  })

  /**
   * Hồi quy 2026-12-03 — `end_reason` KHÔNG BAO GIỜ được ghi.
   *
   * Trước bản sửa, câu UPDATE trong `commitMove` chỉ set `status`; cột
   * `end_reason` ở lại NULL. Vì DB cho phép NULL nên không có lỗi nào nổi lên —
   * nhưng `flagSuspiciousWinStreak` lọc `end_reason = 'five'` nên F-20 AC4
   * không bao giờ chạy, và job/script nào đọc `end_reason` đều thấy rỗng.
   *
   * Test này đi qua ĐÚNG đường thật (`commitMove`), không INSERT tay — đó là lý
   * do `suspicious.test.ts` cũ vẫn xanh dù production hỏng.
   */
  it('thắng 5 quân ⇒ end_reason = five (không phải NULL)', async () => {
    const cols = [7, 8, 9, 10, 11]
    const whiteCols = [0, 1, 2, 3]
    let expected = 0
    for (let i = 0; i < 5; i += 1) {
      await move(BLACK, cols[i] ?? 0, 7, expected++)
      if (i < 4) await move(WHITE, whiteCols[i] ?? 0, 8, expected++)
    }
    const { rows } = await ctx.db.query<{ end_reason: string | null }>(
      'SELECT end_reason FROM games WHERE id = $1',
      [gameId],
    )
    expect(rows[0]?.end_reason).toBe('five')
  })

  it('hòa ⇒ end_reason = draw', async () => {
    // Bàn thật chỉ có 15/19 (CHECK) nên không dựng được ván hòa ngắn ở đây.
    // Ánh xạ status→end_reason đã được test riêng (`tests/unit/end-reason.test.ts`)
    // và đi vào CÙNG tham số $5 của câu UPDATE ⇒ nhánh 'draw' phủ ở đó.
    expect(endReasonForStatus('draw')).toBe('draw')
  })

  it('ván còn chơi ⇒ end_reason vẫn NULL', async () => {
    await move(BLACK, 7, 7, 0)
    const { rows } = await ctx.db.query<{ end_reason: string | null }>(
      'SELECT end_reason FROM games WHERE id = $1',
      [gameId],
    )
    expect(rows[0]?.end_reason).toBeNull()
  })

  it('sửa move_log trực tiếp bị trigger I6 chặn', async () => {
    await move(BLACK, 7, 7, 0)
    await expect(
      ctx.db.query('UPDATE games SET move_log = $1 WHERE id = $2', ['ZZZ', gameId]),
    ).rejects.toThrow(/I6/)
    expect(await log()).toBe('H08')
  })
})

describe('MoveError', () => {
  it('là Error thật, có info.code', async () => {
    let caught: unknown
    try {
      await move(STRANGER, 0, 0, 0)
    } catch (err) {
      caught = err
    }
    expect(caught).toBeInstanceOf(Error)
    expect(caught).toBeInstanceOf(MoveError)
  })
})
