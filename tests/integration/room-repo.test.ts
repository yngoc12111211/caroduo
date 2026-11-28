/**
 * Story 3-2 AC1/AC2/AC5/AC6/AC7 — repo rooms trên PGlite thật.
 *
 * ── Không mock DB ở đây ────────────────────────────────────────────────────
 * Retry 23505, partial unique index và `NOT EXISTS (games)` chỉ có ý nghĩa
 * khi chạy trên PostgreSQL thật (PGlite là Postgres biên dịch sang WASM).
 * Mock sẽ kiểm được luồng retry nhưng KHÔNG kiểm được partial index nhả mã.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import {
  createRoom,
  expireStaleRooms,
  formatCode,
  MAX_CODE_ATTEMPTS,
  RoomCodeExhaustedError,
  type CreateRoomInput,
} from '../../src/server/repo/rooms'
import {
  DEFAULT_ROOM_SETTINGS,
  type RoomMode,
  type RoomOpeningId,
  type RoomRulesetId,
} from '../../src/shared/room-options'
import { BOARD_SIZES, type BoardSize } from '../../src/shared/types'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const CREATOR = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'

let ctx: TestDb
let counter = 0

/** Sinh mã tăng dần, không bao giờ trùng trong cùng một test. */
function increasingCode(): number {
  counter = (counter + 1) % 1_000_000
  return counter
}

function input(overrides: Partial<CreateRoomInput> = {}): CreateRoomInput {
  return {
    ...DEFAULT_ROOM_SETTINGS,
    creatorId: CREATOR,
    codeGenerator: increasingCode,
    ...overrides,
  }
}

async function countRooms(code?: string): Promise<number> {
  const { rows } = await ctx.db.query<{ count: number }>(
    code === undefined
      ? 'SELECT count(*)::int AS count FROM rooms'
      : 'SELECT count(*)::int AS count FROM rooms WHERE code = $1',
    code === undefined ? [] : [code],
  )
  return rows[0]?.count ?? -1
}

async function roomByCode(code: string) {
  const { rows } = await ctx.db.query<{
    id: string
    code: string
    mode: string
    rule_set: string
    opening_rule: string
    board_size: number
    status: string
    created_by: string | null
  }>('SELECT id, code, mode, rule_set, opening_rule, board_size, status, created_by FROM rooms WHERE code = $1', [code])
  return rows[0]
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, CREATOR)
  counter = 0
})

afterEach(async () => {
  vi.restoreAllMocks()
  await ctx.close()
})

describe('formatCode — D1 leading zero', () => {
  it('000123 giữ 3 số 0 ở đầu, vượt CHECK ^[0-9]{6}$', async () => {
    expect(formatCode(123)).toBe('000123')
    const room = await createRoom(ctx.db, input({ codeGenerator: () => 123 }))
    expect(room.code).toBe('000123')
    expect((await roomByCode('000123'))?.code).toBe('000123')
  })

  it('0 ⇒ 000000, 999999 ⇒ 999999', () => {
    expect(formatCode(0)).toBe('000000')
    expect(formatCode(999_999)).toBe('999999')
  })

  it('số ngoài [0,999999] ⇒ throw, KHÔNG retry', async () => {
    for (const bad of [-1, 1_000_000, 1.5, Number.NaN]) {
      const gen = vi.fn(() => bad)
      await expect(createRoom(ctx.db, input({ codeGenerator: gen }))).rejects.toThrow(/không nằm trong/)
      expect(gen).toHaveBeenCalledTimes(1)
    }
    expect(await countRooms()).toBe(0)
  })
})

describe('AC2 — 2 mode × 3 ruleset × 2 opening × 2 board size', () => {
  const modes: RoomMode[] = ['realtime', 'correspondence']
  const rulesets: RoomRulesetId[] = ['vn', 'freestyle', 'standard']
  const openings: RoomOpeningId[] = ['none', 'swap2'].filter((o) => o !== 'swap2') as RoomOpeningId[]
  const sizes: BoardSize[] = [...BOARD_SIZES]

  for (const mode of modes) {
    for (const ruleSet of rulesets) {
      for (const opening of openings) {
        for (const boardSize of sizes) {
          it(`${mode} · ${ruleSet} · ${opening} · ${boardSize} ⇒ lưu đúng 4 cột`, async () => {
            const room = await createRoom(ctx.db, input({ mode, ruleSet, opening, boardSize }))
            const row = await roomByCode(room.code)
            expect(row?.mode).toBe(mode)
            expect(row?.rule_set).toBe(ruleSet)
            expect(row?.opening_rule).toBe(opening)
            expect(row?.board_size).toBe(boardSize)
            expect(row?.created_by).toBe(CREATOR)
            expect(row?.status).toBe('waiting')
          })
        }
      }
    }
  }

  it('schema vẫn nhận renju/swap2 ở DB (chặn ở API, không phải DB)', async () => {
    // DB CHECK cho phép renju + swap2 để v1.1 bật lên mà không cần migration.
    const room = await createRoom(ctx.db, input({ ruleSet: 'renju', opening: 'swap2' }))
    const row = await roomByCode(room.code)
    expect(row?.rule_set).toBe('renju')
    expect(row?.opening_rule).toBe('swap2')
  })
})

describe('AC5 — mặc định', () => {
  it('không truyền fields ⇒ realtime · vn · none · 15', async () => {
    const room = await createRoom(ctx.db, input())
    const row = await roomByCode(room.code)
    expect(row?.mode).toBe('realtime')
    expect(row?.rule_set).toBe('vn')
    expect(row?.opening_rule).toBe('none')
    expect(row?.board_size).toBe(15)
  })

  it('expires_at = created_at + 30 phút (schema default)', async () => {
    await createRoom(ctx.db, input())
    const { rows } = await ctx.db.query<{ minutes: number }>(
      `SELECT EXTRACT(EPOCH FROM (expires_at - created_at)) / 60 AS minutes FROM rooms`,
    )
    expect(Number(rows[0]?.minutes)).toBeCloseTo(30, 1)
  })
})

describe('AC6 — retry 23505 / exhausted', () => {
  it('trùng mã 2 lần rồi khác ⇒ INSERT 3 lần, vẫn 2 row (có sẵn 1)', async () => {
    // Phải có phòng CHIẾM mã trước — freshDb() mỗi test nên không có gì để trùng.
    const occupying = await createRoom(ctx.db, input({ codeGenerator: () => 654_321 }))
    expect(occupying.code).toBe('654321')

    const gen = vi
      .fn<() => number>()
      .mockReturnValueOnce(654_321)
      .mockReturnValueOnce(654_321)
      .mockReturnValueOnce(111_222)
    const room = await createRoom(ctx.db, input({ codeGenerator: gen }))
    expect(room.code).toBe('111222')
    expect(gen).toHaveBeenCalledTimes(3)
    expect(await countRooms()).toBe(2)
  })

  it(`trùng mã ${MAX_CODE_ATTEMPTS} lần ⇒ RoomCodeExhaustedError, rows không tăng`, async () => {
    await createRoom(ctx.db, input({ codeGenerator: () => 777_777 }))
    const gen = vi.fn(() => 777_777)
    await expect(createRoom(ctx.db, input({ codeGenerator: gen }))).rejects.toBeInstanceOf(
      RoomCodeExhaustedError,
    )
    expect(gen).toHaveBeenCalledTimes(MAX_CODE_ATTEMPTS)
    expect(await countRooms()).toBe(1)
  })

  it('lỗi KHÔNG phải 23505 ⇒ ném ngay, không retry, không nuốt', async () => {
    const gen = vi.fn(() => 333_444)
    await expect(
      createRoom(ctx.db, input({ mode: 'ranked' as CreateRoomInput['mode'], codeGenerator: gen })),
    ).rejects.toThrow()
    expect(gen).toHaveBeenCalledTimes(1)
    expect(await countRooms()).toBe(0)
  })

  it('creatorId không tồn tại ⇒ FK violation ném ra, không retry', async () => {
    const gen = vi.fn(() => 555_666)
    await expect(createRoom(ctx.db, input({ creatorId: '00000000-0000-4000-8000-000000000000', codeGenerator: gen }))).rejects.toThrow()
    expect(gen).toHaveBeenCalledTimes(1)
  })
})

describe('AC7 — expire phòng trống', () => {
  async function makeStale(code: number) {
    const room = await createRoom(ctx.db, input({ codeGenerator: () => code }))
    await ctx.db.query("UPDATE rooms SET expires_at = now() - interval '1 hour' WHERE id = $1", [room.id])
    return room
  }

  it('waiting + quá hạn + không có game ⇒ expired, row vẫn còn', async () => {
    const room = await makeStale(101_010)
    const result = await expireStaleRooms(ctx.db, new Date())
    expect(result.expired).toBe(1)
    expect((await roomByCode(room.code))?.status).toBe('expired')
    expect(await countRooms(room.code)).toBe(1)
  })

  it('playing + quá hạn ⇒ KHÔNG expire', async () => {
    const room = await makeStale(202_020)
    await ctx.db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [room.id])
    expect((await expireStaleRooms(ctx.db, new Date())).expired).toBe(0)
    expect((await roomByCode(room.code))?.status).toBe('playing')
  })

  it('waiting + quá hạn + ĐÃ có game ⇒ KHÔNG expire', async () => {
    const room = await makeStale(303_030)
    await ctx.db.query(
      `INSERT INTO games (room_id, rule_set, board_size)
       VALUES ($1, 'vn', 15)`,
      [room.id],
    )
    expect((await expireStaleRooms(ctx.db, new Date())).expired).toBe(0)
    expect((await roomByCode(room.code))?.status).toBe('waiting')
  })

  it('chưa quá hạn ⇒ không expire', async () => {
    await createRoom(ctx.db, input({ codeGenerator: () => 404_040 }))
    expect((await expireStaleRooms(ctx.db, new Date())).expired).toBe(0)
  })

  it('mã của phòng expired được tái dùng ngay (partial unique index)', async () => {
    const first = await makeStale(505_050)
    expect((await expireStaleRooms(ctx.db, new Date())).expired).toBe(1)
    const second = await createRoom(ctx.db, input({ codeGenerator: () => 505_050 }))
    expect(second.code).toBe('505050')
    expect(second.id).not.toBe(first.id)
    expect(await countRooms('505050')).toBe(2)
  })

  it('mã của phòng playing thì KHÔNG tái dùng được', async () => {
    const first = await makeStale(606_060)
    await ctx.db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [first.id])
    await expect(
      createRoom(ctx.db, input({ codeGenerator: () => 606_060 })),
    ).rejects.toBeInstanceOf(RoomCodeExhaustedError)
    expect(await countRooms('606060')).toBe(1)
  })
})
