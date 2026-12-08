/**
 * Daily puzzle + streak — P1. SQL CHỈ ở đây (I3).
 *
 * ── Nguồn sự thật ──────────────────────────────────────────────────────────
 * `daily_puzzle_progress` ghi MỘT lần/player/ngày (PK). `daily_streaks` lưu
 * streak đã tính sẵn để đọc O(1) trên trang chủ. Mọi thay đổi nằm trong 1
 * transaction; `SELECT ... FOR UPDATE` trên row streak chặn 2 request solve
 * cùng lúc (nếu không, cả hai thấy last=hung trước đó ⇒ current=2 thay vì 1).
 *
 * ── Không tin client ───────────────────────────────────────────────────────
 * Route chỉ gọi `solveForDay` với ngày do SERVER lấy (`todayUtc()`), client
 * không gửi ngày/puzzle id. Nước đi được engine kiểm TRƯỚC khi ghi DB.
 */

import type { Db } from '../db/types'
import {
  EMPTY_STREAK,
  puzzleForDay,
  previousDay,
  todayUtc,
  type DailyPuzzle,
  type DailyPuzzleView,
  type DailyStreakView,
} from '../../shared/daily-puzzle'
import { applyMove, replay } from '../../core/rules/engine'
import { decodeMove } from '../../core/rules/notation'
import type { BoardSize, GameStatus } from '../../shared/types'

export interface PuzzleProgressView extends DailyStreakView {
  readonly day: string
  readonly puzzle: DailyPuzzleView
  readonly solved: boolean
}

/** Dựng bàn cho client bằng ENGINE — server replay, client không tự replay (I1). */
function viewOf(puzzle: DailyPuzzle): DailyPuzzleView {
  const state = replay(puzzle.moveLog, 'vn', 15 as BoardSize)
  return {
    id: puzzle.id,
    title: puzzle.title,
    prompt: puzzle.prompt,
    board: state.board,
    boardSize: state.boardSize,
  }
}

export type SolveErrorCode = 'player_missing' | 'wrong_move'

export interface SolveResult {
  readonly ok: boolean
  readonly view: PuzzleProgressView
  readonly error?: SolveErrorCode
}

interface StreakRow {
  readonly current_streak: number
  readonly best_streak: number
  readonly total_solves: number
  readonly last_solved_day: Date | string | null
}

function dayString(value: Date | string | null): string | null {
  if (value === null) return null
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  return value.slice(0, 10)
}

/**
 * Kiểm nước giải bằng ENGINE thật — không AI calibration.
 * `applyMove` trả `outcome === 'win'` mới tính là solved.
 *
 * ── Không lọc bằng regex nữa (sửa 2026-12-08) ──────────────────────────────
 * Bản cũ mở đầu bằng `/^[A-S](0[1-9]|1[0-9])$/`. Regex đó là bản sao thứ tư của
 * quy ước toạ độ, và nó KHÔNG khớp bàn thật: nó cho qua `A19`, `S15` trong khi
 * bài luôn là bàn 15 — những chuỗi đó chỉ bị chặn ở `decodeMove` bên dưới rồi
 * `catch` trả `false`. Kết quả cuối vẫn đúng nhưng người đọc phải tự chứng minh
 * hai tầng kiểm không mâu thuẫn. `decodeMove` đã là nguồn sự thật duy nhất cho
 * hình dạng notation (độ dài 3, cột A..S, hàng 01..15) nên để nó quyết định.
 */
export function isWinningSolution(puzzle: DailyPuzzle, notation: string): boolean {
  try {
    // Bài luôn là luật VN, bàn 15 — cố ý hard-code: đổi shared data mà quên
    // chỗ này thì test solvability sẽ đỏ.
    const before = replay(puzzle.moveLog, 'vn', 15 as BoardSize)
    if (before.status !== 'playing') return false
    const pos = decodeMove(notation, 15 as BoardSize)
    const result = applyMove(before, { ...pos, player: before.turn }, 'vn')
    if (!result.ok) return false
    return result.outcome === 'win' && result.state.status === ('black_win' as GameStatus)
  } catch {
    return false
  }
}

/**
 * Đọc tiến độ hôm nay + streak. Không ghi DB.
 *
 * ── Streak PHẢI được tính theo `day`, không đọc thẳng cột (sửa 2026-12-03) ──
 * `daily_streaks.current_streak` chỉ được ghi lại khi người chơi giải bài MỚI.
 * Người bỏ 3 ngày rồi quay lại vẫn thấy `current_streak = 1` từ lần giải trước —
 * UI hiện "chuỗi 1 ngày" cho một chuỗi đã đứt. Đo trên DB thật: 20 người chơi
 * rơi vào trạng thái này (bỏ 4 ngày, cột vẫn > 0).
 *
 * Streak hiệu lực: giữ nguyên khi `last_solved_day` là hôm nay hoặc hôm qua;
 * ngoài ra đã đứt ⇒ 0. `best_streak` và `total_solves` KHÔNG bị ảnh hưởng —
 * chúng là thành tích tích luỹ, không phải trạng thái hiện tại.
 */
export async function puzzleProgress(
  db: Db,
  playerId: string,
  day: string = todayUtc(),
): Promise<PuzzleProgressView> {
  const puzzle = puzzleForDay(day)
  const [progress, streakRows] = await Promise.all([
    db.query<{ puzzle_id: string }>(
      'SELECT puzzle_id FROM daily_puzzle_progress WHERE player_id = $1 AND day = $2',
      [playerId, day],
    ),
    db.query<StreakRow>(
      `SELECT current_streak, best_streak, total_solves, last_solved_day
         FROM daily_streaks WHERE player_id = $1`,
      [playerId],
    ),
  ])
  const row = streakRows.rows[0]
  const streak: DailyStreakView = row === undefined
    ? EMPTY_STREAK
    : {
        currentStreak: effectiveStreak(row.current_streak, dayString(row.last_solved_day), day),
        bestStreak: row.best_streak,
        totalSolves: row.total_solves,
        lastSolvedDay: dayString(row.last_solved_day),
      }
  return {
    ...streak,
    day,
    puzzle: viewOf(puzzle),
    solved: progress.rows.length > 0,
  }
}

/**
 * Chuỗi còn hiệu lực ở ngày `day`. `lastSolved` là ngày giải gần nhất.
 *
 * Chỉ 2 trường hợp còn sống: giải hôm nay, hoặc giải hôm qua (hôm nay chưa giải
 * nhưng chuỗi vẫn nối được). Còn lại đã đứt ⇒ 0.
 */
export function effectiveStreak(
  stored: number,
  lastSolved: string | null,
  day: string,
): number {
  if (stored <= 0 || lastSolved === null) return 0
  if (lastSolved === day) return stored
  if (lastSolved === previousDay(day)) return stored
  return 0
}

/**
 * Ghi giải + cập nhật streak. Trả view MỚI (để SSR/hydration không fetch lại).
 * Race: row lock trên `daily_streaks` + `ON CONFLICT DO NOTHING` ⇒ solve trùng
 * vẫn idempotent, streak chỉ tăng 1 lần.
 */
export async function solveForDay(
  db: Db,
  playerId: string,
  notation: string,
  day: string = todayUtc(),
): Promise<SolveResult> {
  const puzzle = puzzleForDay(day)
  if (!isWinningSolution(puzzle, notation)) {
    const view = await puzzleProgress(db, playerId, day)
    return { ok: false, view, error: 'wrong_move' }
  }

  return db.transaction(async (tx) => {
    // Khoá player: mọi write streak của cùng 1 người đi tuần tự. Row chưa tồn
    // tại thì lock được tạo bởi INSERT ... ON CONFLICT ở dưới. Player đã
    // anonymize KHÔNG được ghi tiếp (ensurePlayer cũng không hồi sinh).
    const player = await tx.query<{ id: string }>(
      'SELECT id FROM players WHERE id = $1 AND deleted_at IS NULL FOR UPDATE',
      [playerId],
    )
    if (player.rows.length === 0) {
      const view = await puzzleProgress(tx, playerId, day)
      return { ok: false, view, error: 'player_missing' as const }
    }

    const inserted = await tx.query<{ puzzle_id: string }>(
      `INSERT INTO daily_puzzle_progress (player_id, day, puzzle_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (player_id, day) DO NOTHING
       RETURNING puzzle_id`,
      [playerId, day, puzzle.id],
    )

    if (inserted.rows.length > 0) {
      // Tính streak trong JS sau khi đã khoá row player — row lock là ranh giới
      // tuần tự, còn SQL CASE 3 nhánh dễ đảo thứ tự (đã từng đảo ở đây).
      const current = await tx.query<StreakRow>(
        `SELECT current_streak, best_streak, total_solves, last_solved_day
           FROM daily_streaks WHERE player_id = $1`,
        [playerId],
      )
      const previous = current.rows[0]
      const last = previous === undefined ? null : dayString(previous.last_solved_day)
      // Chỉ nối tiếp khi hôm qua CÓ giải. Dùng `previousDay(day)` chứ không so
      // `last !== day` — người bỏ 4 ngày mà cộng dồn sẽ thành chuỗi 2 (sai).
      const nextStreak = previous !== undefined && last === previousDay(day)
        ? previous.current_streak + 1
        : 1
      const best = Math.max(previous?.best_streak ?? 0, nextStreak)

      await tx.query(
        `INSERT INTO daily_streaks (player_id, current_streak, best_streak, total_solves, last_solved_day)
         VALUES ($1, $2, $2, $2, $3)
         ON CONFLICT (player_id) DO UPDATE SET
           current_streak = $2,
           best_streak = $4,
           total_solves = daily_streaks.total_solves + 1,
           last_solved_day = $3`,
        [playerId, nextStreak, day, best],
      )
    }

    const rows = await tx.query<StreakRow>(
      `SELECT current_streak, best_streak, total_solves, last_solved_day
         FROM daily_streaks WHERE player_id = $1`,
      [playerId],
    )
    const row = rows.rows[0]
    const streak: DailyStreakView = row === undefined
      ? EMPTY_STREAK
      : {
          currentStreak: row.current_streak,
          bestStreak: row.best_streak,
          totalSolves: row.total_solves,
          lastSolvedDay: dayString(row.last_solved_day),
        }
    return {
      ok: true,
      view: { ...streak, day, puzzle: viewOf(puzzle), solved: true },
    }
  })
}
