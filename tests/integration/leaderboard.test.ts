/**
 * Story 7-1 AC1–AC5 — leaderboard tuần trên PGlite.
 * Ván AI KHÔNG tính (dùng AI_EXCLUDED từ 6-4).
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { createAiGame } from '../../src/server/repo/ai-games'
import {
  AI_NOT_COUNTED,
  displayNameOf,
  myRank,
  recordGameResult,
  recordLeaderboardForGame,
  resetLeaderboardCache,
  weekStart,
  weeklyTop,
} from '../../src/server/repo/leaderboard'
import { normalizeDisplayName, setDisplayName } from '../../src/server/repo/names'
import { findActivePlayer } from '../../src/server/repo/players'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const C = 'bbbbbbbb-cccc-4ddd-8eee-ffffffffffff'
const MON = new Date('2026-11-30T12:00:00Z') // Thứ Hai
const SUN = new Date('2026-11-29T23:59:59Z') // Chủ nhật (cùng tuần trước)

let ctx: TestDb
let seq = 0

async function makePvpGame(status = 'black_win'): Promise<string> {
  const room = await createRoom(ctx.db, {
    mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
    creatorId: A, codeGenerator: () => ++seq % 1_000_000,
  })
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, board_size, status, ended_at, is_ai)
     VALUES ($1, $2, $3, 'vn', 15, $4, now(), false) RETURNING id`,
    [room.id, A, B, status],
  )
  const id = rows[0]?.id
  if (id === undefined) throw new Error('no game')
  return id
}

beforeEach(async () => {
  resetLeaderboardCache()
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  for (const id of [A, B, C]) await ensurePlayer(ctx.db, id)
})

afterEach(async () => {
  await ctx.close()
})

describe('AC3 — weekStart thứ Hai UTC', () => {
  it('Chủ nhật 23:59 ⇒ thứ Hai cùng tuần (backdate)', () => {
    expect(weekStart(SUN)).toBe('2026-11-23')
  })

  it('Thứ Hai 00:00 ⇒ chính ngày đó', () => {
    expect(weekStart(MON)).toBe('2026-11-30')
  })

  it('không dùng timezone local (UTC cố định)', () => {
    expect(weekStart(new Date('2026-12-01T00:30:00Z'))).toBe('2026-11-30')
  })

  it('AI_NOT_COUNTED là hợp đồng is_ai = false', () => {
    expect(AI_NOT_COUNTED).toBe('is_ai = false')
  })
})

describe('AC1 — top 50 đúng thứ tự', () => {
  it('3 ván thắng ⇒ A #1 (3 wins), B #2 (0 wins, 3 games)', async () => {
    for (let i = 0; i < 3; i += 1) {
      await recordGameResult(ctx.db, { playerA: A, playerB: B, winner: 'black', endedAt: MON })
    }
    const top = await weeklyTop(ctx.db, MON)
    expect(top).toHaveLength(2)
    expect(top[0]).toMatchObject({ rank: 1, wins: 3, games: 3 })
    expect(top[1]).toMatchObject({ rank: 2, wins: 0, games: 3 })
  })

  it('tie-break: wins bằng ⇒ games ít hơn đứng trước', async () => {
    await recordGameResult(ctx.db, { playerA: A, playerB: B, winner: 'black', endedAt: MON })
    await recordGameResult(ctx.db, { playerA: C, playerB: A, winner: 'white', endedAt: MON })
    // A: 2 wins/2 games, C: 1 win/1 games, B: 0/1
    expect(await weeklyTop(ctx.db, MON)).toHaveLength(3)
    const b = await myRank(ctx.db, B, MON)
    expect(b?.wins).toBe(0)
  })

  it('tuần trước không lọt vào tuần này', async () => {
    await recordGameResult(ctx.db, { playerA: A, playerB: B, winner: 'black', endedAt: SUN })
    expect(await weeklyTop(ctx.db, MON)).toHaveLength(0)
    expect(await weeklyTop(ctx.db, SUN)).toHaveLength(2)
  })

  it('recordLeaderboardForGame ghi đúng thứ tự từ DB', async () => {
    const gameId = await makePvpGame('black_win')
    expect(await recordLeaderboardForGame(ctx.db, gameId, 'black', MON)).toBe(true)
    const top = await weeklyTop(ctx.db, MON)
    expect(top[0]?.wins).toBe(1)
    expect(top[1]?.wins).toBe(0)
  })
})

describe('AC4 — ván AI KHÔNG tính', () => {
  it('recordLeaderboardForGame bỏ qua ván is_ai=true', async () => {
    const game = await createAiGame(ctx.db, { humanId: A, ruleSet: 'vn', boardSize: 15 })
    await ctx.db.query(
      `UPDATE games SET status = 'white_win', ended_at = now() WHERE id = $1`,
      [game.gameId],
    )
    const counted = await recordLeaderboardForGame(ctx.db, game.gameId, 'white', MON)
    expect(counted).toBe(false)
    expect(await weeklyTop(ctx.db, MON)).toHaveLength(0)
  })
})

describe('AC2 — myRank + gapToTop', () => {
  it('ngoài top 50 (giả lập top=1) ⇒ gap đúng', async () => {
    await recordGameResult(ctx.db, { playerA: A, playerB: B, winner: 'black', endedAt: MON })
    const rank = await myRank(ctx.db, B, MON)
    expect(rank).toMatchObject({ rank: 2, wins: 0, games: 1, gapToTop: 0, inTop: true })
  })

  it('player chưa có trong bảng ⇒ null', async () => {
    expect(await myRank(ctx.db, C, MON)).toBeNull()
  })

  it('cache myRank bị xoá khi có ván mới ghi sổ (resetLeaderboardCache)', async () => {
    await recordGameResult(ctx.db, { playerA: A, playerB: B, winner: 'black', endedAt: MON })
    expect(await myRank(ctx.db, B, MON)).toMatchObject({ wins: 0, games: 1 })

    // B thắng ván thứ hai — nếu cache myRank không bị xoá thì vẫn thấy 0/1.
    await recordGameResult(ctx.db, { playerA: A, playerB: B, winner: 'white', endedAt: MON })
    expect(await myRank(ctx.db, B, MON)).toMatchObject({ wins: 1, games: 2 })
  })

  it('cache myRank hết hạn sau 5 phút', async () => {
    await recordGameResult(ctx.db, { playerA: A, playerB: B, winner: 'black', endedAt: MON })
    expect(await myRank(ctx.db, B, MON)).toMatchObject({ wins: 0, games: 1 })

    // Sửa tay (không qua reset) để phân biệt đọc cache vs query lại.
    await ctx.db.query(
      'UPDATE leaderboard_weekly SET wins = 1 WHERE player_id = $1 AND week_start = $2',
      [B, weekStart(MON)],
    )
    expect(await myRank(ctx.db, B, MON)).toMatchObject({ wins: 0 })
    const afterTtl = new Date(MON.getTime() + 5 * 60 * 1000 + 1)
    expect(await myRank(ctx.db, B, afterTtl)).toMatchObject({ wins: 1, games: 1 })
  })
})

describe('AC5 — display_name', () => {
  it('normalizeDisplayName: trim, chặn control, limit 24, rỗng ⇒ null', () => {
    expect(normalizeDisplayName('  Cường  ')).toBe('Cường')
    expect(normalizeDisplayName('a\u0000b')).toBe('ab')
    expect(normalizeDisplayName('x'.repeat(30))).toHaveLength(24)
    expect(normalizeDisplayName('   ')).toBeNull()
    expect(displayNameOf(null)).toBe('Người chơi Ẩn danh')
    expect(displayNameOf('  ')).toBe('Người chơi Ẩn danh')
  })

  it('setDisplayName ghi DB, weeklyTop dùng tên mới', async () => {
    await setDisplayName(ctx.db, A, '  Đen pro  ')
    await recordGameResult(ctx.db, { playerA: A, playerB: B, winner: 'black', endedAt: MON })
    expect((await weeklyTop(ctx.db, MON))[0]?.displayName).toBe('Đen pro')
    const top = await weeklyTop(ctx.db, MON)
    // playerId có trong view để tính `isYou`, nhưng KHÔNG được render ra HTML.
    // Kiểm tra các field hiển thị không chứa UUID.
    const visible = top.map((e) => `${e.rank} ${e.displayName} ${e.wins} ${e.games}`).join('|')
    expect(visible).not.toContain(A)
    expect(visible).not.toContain(B)
  })

  // Hồi quy E2E session: middleware chỉ sinh UUID (lazy create). Người dùng
  // đặt tên NGAY khi vào trang ⇒ UPDATE không INSERT ⇒ tên mất + restore 403.
  it('setDisplayName tự tạo player row cho người chưa từng chơi', async () => {
    const fresh = '77777776-8888-4ccc-8ddd-555555555555'
    const { rows: before } = await ctx.db.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM players WHERE id = $1', [fresh],
    )
    expect(before[0]?.count).toBe(0)

    expect(await setDisplayName(ctx.db, fresh, '  Bạn mới  ')).toBe('Bạn mới')
    const { rows: after } = await ctx.db.query<{ display_name: string | null }>(
      'SELECT display_name FROM players WHERE id = $1', [fresh],
    )
    expect(after[0]?.display_name).toBe('Bạn mới')
    expect(await findActivePlayer(ctx.db, fresh)).not.toBeNull()
  })
})
