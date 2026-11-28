/**
 * Story 3-6 AC2/AC4 — roomRateStatus trên PGlite thật.
 * Kiểm SELECT-only + cửa sổ trượt 1 giờ + tách biệt theo ID.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { roomRateStatus } from '../../src/server/repo/room-rate-limit'
import { ROOM_RATE_LIMIT } from '../../src/shared/rate-limit'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const ME = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const OTHER = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

let ctx: TestDb
let seq = 0

async function makeRoom(creatorId: string, createdAt?: string) {
  const room = await createRoom(ctx.db, {
    mode: 'realtime',
    ruleSet: 'vn',
    opening: 'none',
    boardSize: 15,
    creatorId,
    codeGenerator: () => ++seq % 1_000_000,
  })
  if (createdAt !== undefined) {
    await ctx.db.query('UPDATE rooms SET created_at = $1 WHERE id = $2', [createdAt, room.id])
  }
  return room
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

describe('AC2 — ngưỡng 20 phòng / 1 giờ', () => {
  it('chưa có phòng ⇒ count=0, limited=false', async () => {
    expect(await roomRateStatus(ctx.db, ME)).toMatchObject({ count: 0, limited: false })
  })

  it(`tạo ${ROOM_RATE_LIMIT - 1} phòng ⇒ chưa limited`, async () => {
    for (let i = 0; i < ROOM_RATE_LIMIT - 1; i += 1) await makeRoom(ME)
    const status = await roomRateStatus(ctx.db, ME)
    expect(status.count).toBe(ROOM_RATE_LIMIT - 1)
    expect(status.limited).toBe(false)
  })

  it(`tạo ${ROOM_RATE_LIMIT} phòng ⇒ limited=true, oldestAt là phòng đầu`, async () => {
    const first = await makeRoom(ME)
    for (let i = 1; i < ROOM_RATE_LIMIT; i += 1) await makeRoom(ME)
    const status = await roomRateStatus(ctx.db, ME)
    expect(status.count).toBe(ROOM_RATE_LIMIT)
    expect(status.limited).toBe(true)
    expect(status.oldestAt?.getTime()).toBe(new Date(first.created_at).getTime())
  })

  it('phòng cũ hơn 1 giờ KHÔNG tính vào cửa sổ', async () => {
    const old = new Date(Date.now() - 2 * 3600_000).toISOString()
    await makeRoom(ME, old)
    for (let i = 1; i < ROOM_RATE_LIMIT; i += 1) await makeRoom(ME)
    expect((await roomRateStatus(ctx.db, ME)).count).toBe(ROOM_RATE_LIMIT - 1)
  })

  it('phòng ở ranh giới 59 phút vẫn tính', async () => {
    const boundary = new Date(Date.now() - 59 * 60_000).toISOString()
    await makeRoom(ME, boundary)
    expect((await roomRateStatus(ctx.db, ME)).count).toBe(1)
  })
})

describe('AC4 — quota theo ID', () => {
  it('ID khác có quota riêng', async () => {
    for (let i = 0; i < ROOM_RATE_LIMIT; i += 1) await makeRoom(ME)
    expect((await roomRateStatus(ctx.db, ME)).limited).toBe(true)
    expect((await roomRateStatus(ctx.db, OTHER)).count).toBe(0)
    expect((await roomRateStatus(ctx.db, OTHER)).limited).toBe(false)
  })
})

describe('SELECT-only', () => {
  it('roomRateStatus không đổi rooms / players', async () => {
    await makeRoom(ME)
    const before = await ctx.db.query<{ rooms: number; players: number }>(
      `SELECT (SELECT count(*)::int FROM rooms) AS rooms,
              (SELECT count(*)::int FROM players) AS players`,
    )
    await roomRateStatus(ctx.db, ME)
    const after = await ctx.db.query<{ rooms: number; players: number }>(
      `SELECT (SELECT count(*)::int FROM rooms) AS rooms,
              (SELECT count(*)::int FROM players) AS players`,
    )
    expect(after.rows).toEqual(before.rows)
  })
})
