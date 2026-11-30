/**
 * NFR-O4 — job recompute WCM từ `games` (nguồn sự thật).
 *
 * Chạy trên PGlite thật + schema migration thật — không mock SQL. Khẳng định
 * 3 tính chất quan trọng: idempotent, loại ván AI, sửa ván bị sót.
 */

import { afterAll, beforeAll, describe, it, expect } from 'vitest'

import { freshDb, type TestDb } from '../helpers/pglite'
import { migrate } from '../../src/server/db/migrate'
import { recomputeWcm, DEFAULT_LOOKBACK_DAYS } from '../../src/server/repo/wcm-backfill'
import { wcmForDay } from '../../src/server/repo/wcm'

const NOW = new Date('2026-11-30T12:00:00.000Z')
const DAY = '2026-11-30'
const OLD_DAY = '2026-11-16' // ngoài cửa sổ 14 ngày

let ctx: TestDb

beforeAll(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, 'db/migrations')

  await ctx.db.query(
    `INSERT INTO players (id) VALUES
       ('11111111-1111-4111-8111-111111111111'),
       ('22222222-2222-4222-8222-222222222222')`,
  )
  await ctx.db.query(
    `INSERT INTO rooms (id, code, mode, created_by) VALUES
       ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '100001', 'realtime', '11111111-1111-4111-8111-111111111111'),
       ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '100002', 'realtime', '11111111-1111-4111-8111-111111111111')`,
  )

  const mk = (id: string, room: string, status: string, isAi: boolean, endedAt: string) =>
    ctx.db.query(
      `INSERT INTO games (id, room_id, black_player, white_player, rule_set, board_size,
                          status, is_ai, move_count, ended_at)
       VALUES ($1, $2, '11111111-1111-4111-8111-111111111111',
               ${isAi ? 'NULL' : "'22222222-2222-4222-8222-222222222222'"},
               'vn', 15, $3, $4, 1, $5)`,
      [id, room, status, isAi, endedAt],
    )

  // 2 ván PvP + 1 ván AI hôm nay; 1 ván PvP cũ ngoài cửa sổ.
  await mk('00000001-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'black_win', false, '2026-11-30T01:00:00Z')
  await mk('00000002-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'white_win', false, '2026-11-30T02:00:00Z')
  await mk('00000003-0000-4000-8000-000000000003', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'black_win', true, '2026-11-30T03:00:00Z')
  await mk('00000004-0000-4000-8000-000000000004', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'draw', false, `${OLD_DAY}T01:00:00Z`)

  // Giá trị rác cũ trong wcm_daily — job phải ghi đè trong cửa sổ.
  await ctx.db.query(`INSERT INTO wcm_daily (day, matches) VALUES ($1, 999)`, [DAY])
  await ctx.db.query(`INSERT INTO wcm_daily (day, matches) VALUES ($1, 7)`, [OLD_DAY])
})

afterAll(async () => {
  await ctx.close()
})

describe('NFR-O4 — recomputeWcm', () => {
  it('đếm đúng ván PvP, loại AI, ghi đè giá trị rác trong cửa sổ', async () => {
    const result = await recomputeWcm(ctx.db, NOW, DEFAULT_LOOKBACK_DAYS)
    expect(result.from).toBe('2026-11-17')
    expect(result.to).toBe(DAY)
    expect(result.matches).toBe(2) // 2 PvP hôm nay, KHÔNG tính AI
    expect(result.days).toBe(1)
    expect(await wcmForDay(ctx.db, DAY)).toBe(2)
  })

  it('idempotent — chạy lại 3 lần vẫn trả cùng số, không nhân đôi', async () => {
    for (let i = 0; i < 3; i += 1) {
      const result = await recomputeWcm(ctx.db, NOW, DEFAULT_LOOKBACK_DAYS)
      expect(result.matches).toBe(2)
      expect(await wcmForDay(ctx.db, DAY)).toBe(2)
    }
  })

  it('không đụng ngày ngoài cửa sổ (lịch sử cũ không bị mất)', async () => {
    await recomputeWcm(ctx.db, NOW, DEFAULT_LOOKBACK_DAYS)
    expect(await wcmForDay(ctx.db, OLD_DAY)).toBe(7)
  })

  it('sửa được ván bị sót: thêm ván PvP rồi recompute ⇒ +1', async () => {
    await ctx.db.query(
      `INSERT INTO games (id, room_id, black_player, white_player, rule_set, board_size,
                          status, is_ai, move_count, ended_at)
       VALUES ('00000005-0000-4000-8000-000000000005',
               'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
               '11111111-1111-4111-8111-111111111111',
               '22222222-2222-4222-8222-222222222222',
               'vn', 15, 'black_win', false, 1, '2026-11-30T04:00:00Z')`,
    )
    const result = await recomputeWcm(ctx.db, NOW, DEFAULT_LOOKBACK_DAYS)
    expect(result.matches).toBe(3)
    expect(await wcmForDay(ctx.db, DAY)).toBe(3)
  })

  it('lookback không hợp lệ ⇒ RangeError, KHÔNG đụng DB', async () => {
    await expect(recomputeWcm(ctx.db, NOW, 0)).rejects.toThrow(RangeError)
    await expect(recomputeWcm(ctx.db, NOW, 1.5)).rejects.toThrow(RangeError)
    expect(await wcmForDay(ctx.db, DAY)).toBe(3)
  })
})
