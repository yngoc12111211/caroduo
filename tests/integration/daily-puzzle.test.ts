/**
 * P1 — daily puzzle + streak trên PGlite thật.
 *
 * Kiểm hai thứ dễ sai nhất:
 *   1. MỌI bài trong shared data phải có lời giải ĐÚNG theo engine luật VN
 *      (chứ không phải "trông có vẻ đúng").
 *   2. Streak chỉ tăng khi giải các ngày LIÊN TIẾP; solve trùng idempotent.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import {
  isWinningSolution,
  puzzleProgress,
  solveForDay,
} from '../../src/server/repo/daily-puzzle'
import {
  DAILY_PUZZLES,
  puzzleForDay,
  previousDay,
  todayUtc,
} from '../../src/shared/daily-puzzle'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const P = '11111111-2222-4333-8444-555555555555'
const Q = '99999999-2222-4333-8444-555555555555'

let ctx: TestDb

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, P)
  await ensurePlayer(ctx.db, Q)
})

afterEach(async () => ctx.close())

describe('P1 — dữ liệu bài hợp lệ với engine', () => {
  it('mọi bài đều có đúng 1 nước giải thắng theo luật VN', () => {
    expect(DAILY_PUZZLES.length).toBeGreaterThanOrEqual(7)
    for (const puzzle of DAILY_PUZZLES) {
      expect(isWinningSolution(puzzle, puzzle.solution), `bài ${puzzle.id}`).toBe(true)
    }
  })

  it('nước sai ⇒ KHÔNG thắng', () => {
    const puzzle = DAILY_PUZZLES[0]
    if (puzzle === undefined) throw new Error('rỗng')
    expect(isWinningSolution(puzzle, 'A01')).toBe(false)
    expect(isWinningSolution(puzzle, 'ZZZ')).toBe(false)
  })

  it('cùng ngày luôn ra cùng bài; các ngày khác nhau xoay đều', () => {
    expect(puzzleForDay('2026-11-30')).toBe(puzzleForDay('2026-11-30'))
    const ids = new Set(
      Array.from({ length: DAILY_PUZZLES.length }, (_, i) => {
        const day = `2026-12-${String(i + 1).padStart(2, '0')}`
        return puzzleForDay(day).id
      }),
    )
    expect(ids.size).toBe(DAILY_PUZZLES.length)
  })

  it('previousDay xử lý đúng đầu tháng', () => {
    expect(previousDay('2026-12-01')).toBe('2026-11-30')
    expect(previousDay(todayUtc())).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})

describe('P1 — solve + streak', () => {
  it('solve đúng ⇒ solved, streak 1; solve lại idempotent', async () => {
    const day = '2026-12-01'
    const puzzle = puzzleForDay(day)
    const first = await solveForDay(ctx.db, P, puzzle.solution, day)
    expect(first.ok).toBe(true)
    expect(first.view).toMatchObject({
      day,
      solved: true,
      currentStreak: 1,
      bestStreak: 1,
      totalSolves: 1,
      lastSolvedDay: day,
    })
    // Không lộ lời giải / log ra response.
    expect(JSON.stringify(first.view)).not.toContain(puzzle.solution)
    expect(JSON.stringify(first.view)).not.toContain(puzzle.moveLog)

    const again = await solveForDay(ctx.db, P, puzzle.solution, day)
    expect(again.ok).toBe(true)
    expect(again.view.currentStreak).toBe(1)
    expect(again.view.totalSolves).toBe(1)
  })

  it('ngày liên tiếp ⇒ streak 2; ngày cách ngày ⇒ reset về 1', async () => {
    const d1 = '2026-12-01'
    const d2 = '2026-12-02'
    const d4 = '2026-12-04'
    await solveForDay(ctx.db, P, puzzleForDay(d1).solution, d1)
    const next = await solveForDay(ctx.db, P, puzzleForDay(d2).solution, d2)
    expect(next.view.currentStreak).toBe(2)
    expect(next.view.bestStreak).toBe(2)

    const gap = await solveForDay(ctx.db, P, puzzleForDay(d4).solution, d4)
    expect(gap.view.currentStreak).toBe(1)
    expect(gap.view.bestStreak).toBe(2)
    expect(gap.view.totalSolves).toBe(3)
  })

  it('solve sai ⇒ KHÔNG ghi DB, KHÔNG tăng streak', async () => {
    const day = '2026-12-01'
    const r = await solveForDay(ctx.db, P, 'A01', day)
    expect(r.ok).toBe(false)
    expect(r.error).toBe('wrong_move')
    expect(r.view.solved).toBe(false)
    expect(r.view.currentStreak).toBe(0)

    const { rows } = await ctx.db.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM daily_puzzle_progress',
    )
    expect(rows[0]?.count).toBe(0)
  })

  it('mỗi player một streak riêng', async () => {
    const day = '2026-12-01'
    await solveForDay(ctx.db, P, puzzleForDay(day).solution, day)
    const other = await puzzleProgress(ctx.db, Q, day)
    expect(other.solved).toBe(false)
    expect(other.currentStreak).toBe(0)
  })

  it('solve cùng lúc 6 request ⇒ vẫn 1 row, streak 1 (row lock)', async () => {
    const day = '2026-12-01'
    const move = puzzleForDay(day).solution
    const results = await Promise.all(
      Array.from({ length: 6 }, () => solveForDay(ctx.db, P, move, day)),
    )
    expect(results.every((r) => r.ok)).toBe(true)
    const { rows } = await ctx.db.query<{ count: number; streak: number }>(
      `SELECT (SELECT count(*)::int FROM daily_puzzle_progress) AS count,
              (SELECT current_streak FROM daily_streaks WHERE player_id = $1) AS streak`,
      [P],
    )
    expect(rows[0]?.count).toBe(1)
    expect(rows[0]?.streak).toBe(1)
  })

  it('player đã anonymize ⇒ KHÔNG ghi streak', async () => {
    const day = '2026-12-01'
    await ctx.db.query('UPDATE players SET deleted_at = now() WHERE id = $1', [P])
    const r = await solveForDay(ctx.db, P, puzzleForDay(day).solution, day)
    expect(r.ok).toBe(false)
    expect(r.error).toBe('player_missing')
    const { rows } = await ctx.db.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM daily_puzzle_progress',
    )
    expect(rows[0]?.count).toBe(0)
  })

  it('progress đọc bàn từ engine, KHÔNG trả solution/moveLog', async () => {
    const day = '2026-12-01'
    const puzzle = puzzleForDay(day)
    const view = await puzzleProgress(ctx.db, P, day)
    expect(view.puzzle.boardSize).toBe(15)
    expect(view.puzzle.board).toHaveLength(15)
    expect(JSON.stringify(view)).not.toContain(puzzle.solution)
    expect(JSON.stringify(view)).not.toContain(puzzle.moveLog)
  })
})
