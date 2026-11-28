/**
 * Story 7-4 AC1/AC3/AC4 — `replayDataForCode` trên PGlite thật.
 *
 * ── Vì sao test ở tầng repo, không chỉ unit ────────────────────────────────
 * `winningCellsFor` đã test thuần. Nhưng AC4 nói "ván đang chơi phải 404" — đó
 * là hành vi của SQL (`status IN (...)`) và của nhánh `null`. Chỉ PGlite mới
 * kiểm được rằng WHERE thật sự loại ván `playing`, và rằng `move_log` đọc từ
 * DB replay ra đúng state.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { replayDataForCode, winningCellsFor } from '../../src/server/repo/replay'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const CREATOR = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const OTHER = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

/** Đen thắng bằng 5 quân hàng 8 (H..L), hai đầu trống. */
const BLACK_FIVE = 'H08A01I08A02J08A03K08A04L08'

let ctx: TestDb
let seq = 0

async function makeRoom(overrides: {
  ruleSet?: 'vn' | 'freestyle' | 'standard' | 'renju'
  opening?: 'none' | 'swap2'
  size?: 15 | 19
  mode?: 'realtime' | 'correspondence'
} = {}) {
  return createRoom(ctx.db, {
    mode: overrides.mode ?? 'realtime',
    ruleSet: overrides.ruleSet ?? 'vn',
    opening: overrides.opening ?? 'none',
    boardSize: overrides.size ?? 15,
    creatorId: CREATOR,
    codeGenerator: () => (++seq * 7919) % 1_000_000,
  })
}

async function makeGame(options: {
  code?: string
  status?: string
  moveLog?: string
  ruleSet?: 'vn' | 'freestyle' | 'standard' | 'renju'
  opening?: 'none' | 'swap2'
  size?: 15 | 19
} = {}) {
  const room = await makeRoom({
    ruleSet: options.ruleSet,
    opening: options.opening,
    size: options.size,
  })
  const moveLog = options.moveLog ?? BLACK_FIVE
  const status = options.status ?? 'black_win'
  // CHECK `games_status_time_consistent`: 'playing' phải ended_at IS NULL,
  // các trạng thái kết thúc phải có ended_at. Truyền NULL thay vì now() cho
  // 'playing' — nếu không, INSERT vi phạm constraint và test đỏ vì lý do
  // không liên quan tới replay.
  const endedAt = status === 'playing' ? null : new Date()
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                        board_size, move_log, move_count, status, ended_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id`,
    [
      room.id,
      CREATOR,
      OTHER,
      options.ruleSet ?? 'vn',
      options.opening ?? 'none',
      options.size ?? 15,
      moveLog,
      moveLog.length / 3,
      status,
      endedAt,
    ],
  )
  const id = rows[0]?.id
  if (id === undefined) throw new Error('no game id')
  return { code: room.code, id, room }
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, CREATOR)
  await ensurePlayer(ctx.db, OTHER)
})

afterEach(async () => {
  await ctx.close()
})

describe('AC1 — replay ván đã kết thúc', () => {
  it('trả moves + kết quả + ô thắng cho ván Đen thắng', async () => {
    const { code } = await makeGame()
    const data = await replayDataForCode(ctx.db, code)

    expect(data).not.toBeNull()
    expect(data?.code).toBe(code)
    expect(data?.status).toBe('black_win')
    expect(data?.moves).toHaveLength(9)
    expect(data?.moves[0]).toMatchObject({ row: 7, col: 7, player: 'black' })
    expect(data?.moves[1]).toMatchObject({ row: 0, col: 0, player: 'white' })
  })

  it('ô thắng là 5 quân hàng 8, đúng màu Đen', async () => {
    const { code } = await makeGame()
    const data = await replayDataForCode(ctx.db, code)

    expect(data?.winningCells).toHaveLength(5)
    expect(data?.winningCells.map((c) => c.col)).toEqual([7, 8, 9, 10, 11])
    expect(data?.winningCells.every((c) => c.row === 7 && c.player === 'black')).toBe(true)
  })

  it('ván hòa ⇒ không có ô thắng', async () => {
    const { code } = await makeGame({ status: 'draw', moveLog: 'H08A01' })
    const data = await replayDataForCode(ctx.db, code)

    expect(data?.status).toBe('draw')
    expect(data?.winningCells).toEqual([])
  })

  it('ván bỏ dở ⇒ xem được, không ô thắng', async () => {
    const { code } = await makeGame({ status: 'abandoned', moveLog: 'H08A01' })
    const data = await replayDataForCode(ctx.db, code)

    expect(data?.status).toBe('abandoned')
    expect(data?.winningCells).toEqual([])
  })

  it('bàn 19×19 replay đúng kích thước', async () => {
    const { code } = await makeGame({
      size: 19,
      moveLog: 'H08A01I08A02J08A03K08A04L08',
    })
    const data = await replayDataForCode(ctx.db, code)
    expect(data?.boardSize).toBe(19)
  })

  it('Standard: cùng thế 6 quân ⇒ ván chưa kết thúc nên KHÔNG xem được', async () => {
    // `playing` bị WHERE loại; đây cũng là hành vi đúng cho "chưa có kết quả".
    const { code } = await makeGame({ ruleSet: 'standard', status: 'playing' })
    expect(await replayDataForCode(ctx.db, code)).toBeNull()
  })
})

describe('AC4 — bảo mật: 404 cho ván chưa kết thúc', () => {
  it('ván playing ⇒ null', async () => {
    const { code } = await makeGame({ status: 'playing', moveLog: 'H08A01' })
    expect(await replayDataForCode(ctx.db, code)).toBeNull()
  })

  it('mã phòng không tồn tại ⇒ null', async () => {
    expect(await replayDataForCode(ctx.db, '000001')).toBeNull()
  })

  it('Renju chưa ship ⇒ null (không hiện bàn sai luật)', async () => {
    const { code } = await makeGame({ ruleSet: 'renju' })
    expect(await replayDataForCode(ctx.db, code)).toBeNull()
  })

  it('Swap2 chưa ship ⇒ null', async () => {
    const { code } = await makeGame({ opening: 'swap2' })
    expect(await replayDataForCode(ctx.db, code)).toBeNull()
  })

  it('move_log hỏng ⇒ null, không throw', async () => {
    // `ZZ9` không phải cột hợp lệ ⇒ replay ném MoveLogCorruptError.
    const { code } = await makeGame({ moveLog: 'ZZ9' })
    expect(await replayDataForCode(ctx.db, code)).toBeNull()
  })

  it('KHÔNG trả UUID người chơi trong dữ liệu', async () => {
    const { code } = await makeGame()
    const data = await replayDataForCode(ctx.db, code)
    const json = JSON.stringify(data)

    expect(json).not.toContain(CREATOR)
    expect(json).not.toContain(OTHER)
  })

  it('chọn ván MỚI NHẤT khi phòng có nhiều ván kết thúc', async () => {
    const { code, room } = await makeGame()
    // Ván cũ hơn: hòa.
    await ctx.db.query(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, board_size,
                          move_log, move_count, status, started_at, ended_at)
       VALUES ($1, $2, $3, 'vn', 15, 'H08A01', 2, 'draw', now() - interval '2 hours', now() - interval '2 hours')`,
      [room.id, CREATOR, OTHER],
    )
    const data = await replayDataForCode(ctx.db, code)
    expect(data?.status).toBe('black_win')
  })
})

describe('winningCellsFor — nhánh phòng thủ', () => {
  it('ván chưa kết thúc ⇒ rỗng', async () => {
    const state = {
      boardSize: 15 as const,
      board: Array.from({ length: 15 }, () => Array.from({ length: 15 }, () => null)),
      moves: [],
      turn: 'black' as const,
      status: 'playing' as const,
    }
    expect(winningCellsFor(state, 'vn')).toEqual([])
  })

  it('thắng nhưng không có nước nào ⇒ rỗng (dữ liệu bất thường)', async () => {
    const state = {
      boardSize: 15 as const,
      board: Array.from({ length: 15 }, () => Array.from({ length: 15 }, () => null)),
      moves: [],
      turn: 'black' as const,
      status: 'black_win' as const,
    }
    expect(winningCellsFor(state, 'vn')).toEqual([])
  })
})
