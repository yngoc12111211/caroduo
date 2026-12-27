/**
 * Đọc dữ liệu đấu loạt từ DB — I3: SQL chỉ ở `server/repo/`.
 *
 * Logic đếm nằm ở `shared/series.ts` (thuần, có unit test riêng). File này chỉ
 * SELECT các ván của phòng rồi gọi `deriveSeries`.
 */

import type { Db } from '../db/types'
import { deriveSeries, type SeriesInfo } from '../../shared/series'

interface SeriesGameRow {
  id: string
  series_no: number
  status: string
  black_player: string | null
  white_player: string | null
  started_at_ms: string
}

/**
 * Trạng thái loạt hiện tại (loạt có `series_no` lớn nhất) của phòng.
 * `null` khi `bestOf <= 1`, phòng chưa có ván, hoặc ván mới nhất không đủ 2
 * người thật (ván AI) — nơi gọi chỉ cần bỏ dòng loạt.
 */
export async function loadSeriesInfo(
  db: Db,
  roomId: string,
  bestOf: number,
): Promise<SeriesInfo | null> {
  if (!Number.isFinite(bestOf) || bestOf <= 1) return null
  const { rows } = await db.query<SeriesGameRow>(
    `SELECT id, series_no, status, black_player, white_player,
            (EXTRACT(EPOCH FROM started_at) * 1000)::bigint::text AS started_at_ms
       FROM games
      WHERE room_id = $1`,
    [roomId],
  )
  return deriveSeries(
    bestOf,
    rows.map((row) => ({
      id: row.id,
      seriesNo: Number(row.series_no),
      status: row.status,
      blackPlayer: row.black_player,
      whitePlayer: row.white_player,
      startedAtMs: Number(row.started_at_ms),
    })),
  )
}
