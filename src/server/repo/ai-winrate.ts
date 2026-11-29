/**
 * F-12 AC2 — win rate AI trước NGƯỜI THẬT, đo từ DB production (I3 SELECT-only).
 *
 * Khác `benchmark-ai.mjs` (mô phỏng): ở đây chỉ đọc ván `is_ai = true`, đã
 * kết thúc, với `black_player` là player thật (human luôn Đen ở v1 — xem
 * `createAiGame`). Không suy từ `state.status` của replay; dùng `games.status`.
 *
 * Có thể lọc theo khoảng ngày để đo sau launch / theo tuần.
 */

import type { Db } from '../db/types'

export interface AiWinRate {
  readonly games: number
  readonly aiWins: number
  readonly humanWins: number
  readonly draws: number
  readonly abandoned: number
  readonly aiWinRate: number | null
  readonly inTargetBand: boolean
}

interface Row {
  games: number
  ai_wins: number
  human_wins: number
  draws: number
  abandoned: number
}

/** AI là Trắng ở v1 ⇒ `white_win` = AI thắng. */
export async function aiWinRate(
  db: Db,
  options: { readonly sinceDays?: number } = {},
): Promise<AiWinRate> {
  const sinceDays = options.sinceDays ?? 0
  const { rows } = await db.query<Row>(
    `SELECT
       count(*)::int AS games,
       count(*) FILTER (WHERE status = 'white_win')::int AS ai_wins,
       count(*) FILTER (WHERE status = 'black_win')::int AS human_wins,
       count(*) FILTER (WHERE status = 'draw')::int AS draws,
       count(*) FILTER (WHERE status = 'abandoned')::int AS abandoned
     FROM games
     WHERE is_ai = true
       AND black_player IS NOT NULL
       AND status IN ('black_win','white_win','draw','abandoned')
       AND ($1 = 0 OR ended_at >= now() - ($1::int * interval '1 day'))`,
    [sinceDays],
  )
  const r = rows[0]
  const finished = (r?.ai_wins ?? 0) + (r?.human_wins ?? 0) + (r?.draws ?? 0)
  const rate = finished > 0 ? (r?.ai_wins ?? 0) / finished : null
  return {
    games: r?.games ?? 0,
    aiWins: r?.ai_wins ?? 0,
    humanWins: r?.human_wins ?? 0,
    draws: r?.draws ?? 0,
    abandoned: r?.abandoned ?? 0,
    aiWinRate: rate,
    inTargetBand: rate !== null && rate >= 0.4 && rate <= 0.6,
  }
}
