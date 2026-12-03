/**
 * `recomputeLeaderboard` — đường SỬA DUY NHẤT của bảng xếp hạng (2026-12-03).
 *
 * ── Vì sao cần ─────────────────────────────────────────────────────────────
 * `recordGameResult` chỉ cộng dồn (`wins = wins + 1`) và KHÔNG idempotent. Trước
 * bản sửa bug #1, bốn đường kết thúc ván không gọi ghi sổ ⇒ số liệu thiếu vĩnh
 * viễn. Đo trên DB thật:
 *
 *   tuần 2026-11-30: ghi 2032 / thực tế 2423
 *   tuần 2026-11-23: ghi   24 / thực tế   90
 *
 * WCM có `recomputeWcm` từ trước; leaderboard thì không ⇒ không có cách nào sửa.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import {
  recomputeLeaderboard,
  recordGameResult,
  weekStart,
  weeklyTop,
  resetLeaderboardCache,
} from '../../src/server/repo/leaderboard'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const C = 'cccccccc-dddd-4eee-8fff-111111111111'

const NOW = new Date('2026-12-03T10:00:00.000Z') // thứ Năm
const DAY_MS = 24 * 60 * 60 * 1000

let ctx: TestDb
let seq = 0

async function seedGame(options: {
  readonly black: string | null
  readonly white: string | null
  readonly status: 'playing' | 'black_win' | 'white_win' | 'draw' | 'abandoned'
  readonly endedAt?: Date
  readonly isAi?: boolean
}): Promise<string> {
  const room = await createRoom(ctx.db, {
    mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
    creatorId: A, codeGenerator: () => 500_000 + (++seq),
  })
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                        board_size, status, started_at, ended_at, is_ai)
     VALUES ($1, $2, $3, 'vn', 'none', 15, $4,
             $5, $6, $7)
     RETURNING id`,
    [
      room.id, options.black, options.white, options.status,
      new Date((options.endedAt ?? NOW).getTime() - 60_000).toISOString(),
      options.status === 'playing'
        ? null
        : (options.endedAt ?? NOW).toISOString(),
      options.isAi === true,
    ],
  )
  return rows[0]?.id ?? ''
}

async function statsFor(playerId: string, week: string): Promise<{ wins: number; games: number }> {
  const { rows } = await ctx.db.query<{ wins: number; games: number }>(
    'SELECT wins, games FROM leaderboard_weekly WHERE week_start = $1 AND player_id = $2',
    [week, playerId],
  )
  return rows[0] ?? { wins: 0, games: 0 }
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  for (const id of [A, B, C]) await ensurePlayer(ctx.db, id)
  resetLeaderboardCache()
})

afterEach(async () => {
  await ctx.close()
})

describe('recomputeLeaderboard — dựng lại từ games', () => {
  it('ván đã xong nhưng CHƯA ai ghi sổ ⇒ recompute vẫn ra đúng số', async () => {
    // Đây chính là dữ liệu production: ván có status nhưng recordGameResult
    // không được gọi (claim_win / REST /moves trước bản sửa bug #1).
    await seedGame({ black: A, white: B, status: 'black_win', endedAt: NOW })
    await seedGame({ black: A, white: C, status: 'white_win', endedAt: NOW })
    await seedGame({ black: B, white: C, status: 'draw', endedAt: NOW })

    const week = weekStart(NOW)
    expect(await statsFor(A, week)).toEqual({ wins: 0, games: 0 })

    const result = await recomputeLeaderboard(ctx.db, NOW)
    expect(result.weeks).toBe(1)
    expect(result.rows).toBe(3) // 3 player × 1 tuần
    expect(await statsFor(A, week)).toEqual({ wins: 1, games: 2 })
    expect(await statsFor(B, week)).toEqual({ wins: 0, games: 2 })
    expect(await statsFor(C, week)).toEqual({ wins: 1, games: 2 })
  })

  it('idempotent: chạy 3 lần cho cùng kết quả (không cộng dồn)', async () => {
    await seedGame({ black: A, white: B, status: 'black_win', endedAt: NOW })
    const week = weekStart(NOW)

    await recomputeLeaderboard(ctx.db, NOW)
    await recomputeLeaderboard(ctx.db, NOW)
    await recomputeLeaderboard(ctx.db, NOW)

    expect(await statsFor(A, week)).toEqual({ wins: 1, games: 1 })
    expect(await statsFor(B, week)).toEqual({ wins: 0, games: 1 })
  })

  it('sửa được số ĐÃ CỘNG DƯ (ván bị đổi status sau khi ghi)', async () => {
    await seedGame({ black: A, white: B, status: 'black_win', endedAt: NOW })
    // Ghi tay 2 lần — mô phỏng đúng lỗi `recordGameResult` cộng dồn.
    await recordGameResult(ctx.db, { playerA: A, playerB: B, winner: 'black', endedAt: NOW })
    await recordGameResult(ctx.db, { playerA: A, playerB: B, winner: 'black', endedAt: NOW })

    const week = weekStart(NOW)
    expect(await statsFor(A, week)).toEqual({ wins: 2, games: 2 })

    await recomputeLeaderboard(ctx.db, NOW)
    expect(await statsFor(A, week)).toEqual({ wins: 1, games: 1 })
  })
})

describe('recomputeLeaderboard — loại ván không được tính', () => {
  it('ván AI không vào bảng (F-14 AC4)', async () => {
    await seedGame({ black: A, white: null, status: 'black_win', endedAt: NOW, isAi: true })
    await recomputeLeaderboard(ctx.db, NOW)
    expect(await statsFor(A, weekStart(NOW))).toEqual({ wins: 0, games: 0 })
  })

  it('ván abandoned không vào bảng (không ai chơi xong)', async () => {
    await seedGame({ black: A, white: B, status: 'abandoned', endedAt: NOW })
    await recomputeLeaderboard(ctx.db, NOW)
    expect(await statsFor(A, weekStart(NOW))).toEqual({ wins: 0, games: 0 })
  })

  it('ván đang chơi không vào bảng', async () => {
    await seedGame({ black: A, white: B, status: 'playing' })
    await recomputeLeaderboard(ctx.db, NOW)
    expect(await statsFor(A, weekStart(NOW))).toEqual({ wins: 0, games: 0 })
  })

  it('ván thiếu 1 người (chưa ai nhận ghế) không vào bảng', async () => {
    await seedGame({ black: A, white: null, status: 'black_win', endedAt: NOW })
    await recomputeLeaderboard(ctx.db, NOW)
    expect(await statsFor(A, weekStart(NOW))).toEqual({ wins: 0, games: 0 })
  })
})

describe('recomputeLeaderboard — cửa sổ tuần', () => {
  it('ván tuần trước rơi vào đúng week_start của tuần đó', async () => {
    const lastWeek = new Date(NOW.getTime() - 7 * DAY_MS)
    await seedGame({ black: A, white: B, status: 'black_win', endedAt: lastWeek })

    await recomputeLeaderboard(ctx.db, NOW)

    expect(weekStart(lastWeek)).not.toBe(weekStart(NOW))
    expect(await statsFor(A, weekStart(lastWeek))).toEqual({ wins: 1, games: 1 })
    expect(await statsFor(A, weekStart(NOW))).toEqual({ wins: 0, games: 0 })
  })

  it('ván ngoài cửa sổ nhìn lại KHÔNG bị đụng (lịch sử cũ giữ nguyên)', async () => {
    const week = weekStart(NOW)
    // Ghi tay một dòng ở tuần rất cũ, rồi recompute với 1 tuần.
    await ctx.db.query(
      `INSERT INTO leaderboard_weekly (week_start, player_id, wins, games)
       VALUES ('2026-01-05', $1, 5, 9)`,
      [A],
    )
    await recomputeLeaderboard(ctx.db, NOW, 1)
    expect(await statsFor(A, '2026-01-05')).toEqual({ wins: 5, games: 9 })
    expect(await statsFor(A, week)).toEqual({ wins: 0, games: 0 })
  })

  it('lookbackWeeks không hợp lệ ⇒ RangeError', async () => {
    await expect(recomputeLeaderboard(ctx.db, NOW, 0)).rejects.toBeInstanceOf(RangeError)
    await expect(recomputeLeaderboard(ctx.db, NOW, 1.5)).rejects.toBeInstanceOf(RangeError)
  })
})

describe('recomputeLeaderboard — hiển thị', () => {
  it('bảng xếp hạng đọc lại đúng thứ hạng sau recompute', async () => {
    await seedGame({ black: A, white: B, status: 'black_win', endedAt: NOW })
    await seedGame({ black: A, white: C, status: 'black_win', endedAt: NOW })
    await seedGame({ black: B, white: C, status: 'white_win', endedAt: NOW })
    await recomputeLeaderboard(ctx.db, NOW)

    const top = await weeklyTop(ctx.db, NOW, 50)
    expect(top.map((row) => row.playerId)).toEqual([A, C, B])
    expect(top[0]).toMatchObject({ wins: 2, games: 2 })
    expect(top[1]).toMatchObject({ wins: 1, games: 2 })
    expect(top[2]).toMatchObject({ wins: 0, games: 2 })
  })
})
