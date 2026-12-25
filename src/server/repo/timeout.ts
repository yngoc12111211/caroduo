/**
 * Turn timer — hết giờ mỗi lượt (15/30/60 giây), `end_reason = 'timeout'`.
 *
 * ── Luật thời gian ──────────────────────────────────────────────────────────
 * - Chỉ áp dụng phòng `realtime` PvP có `rooms.turn_seconds > 0` và ván
 *   `is_ai = false` đủ 2 ghế (`black_player` + `white_player`). Ván AI không
 *   có người thứ hai để hết giờ; đánh theo lượt lưu nhiều ngày nên đồng hồ
 *   15/30/60 giây không bao giờ được áp.
 * - Hạn lượt = `COALESCE(games.last_move_at, games.started_at) + turn_seconds`.
 *   Nước đi vừa commit ghi `last_move_at = now()` ⇒ lượt kế tiếp có đủ thời
 *   gian. Predicate này phải KHỚP `turnDeadlineFor` trong `repo/room-view.ts`
 *   (client hiển thị đúng giây server sẽ xử).
 * - Hết giờ ⇒ bên ĐANG ĐẾN LƯỢT thua. `move_count` chẵn ⇒ tới lượt Đen ⇒
 *   Trắng thắng (`white_win`); lẻ ⇒ tới lượt Trắng ⇒ Đen thắng (`black_win`).
 * - Đồng hồ chạy cả khi đối thủ đang disconnect: hết giờ vẫn xử thua theo
 *   đúng lượt, không phải chờ "Nhận thắng".
 *
 * ── Vì sao UPDATE nguyên tử + điều kiện hết hạn ─────────────────────────────
 * Cùng lúc sweep chạy, người chơi có thể vừa commit nước đi (đẩy `last_move_at`
 * lên ⇒ hạn mới) hoặc xin thua / nhận thắng. Điều kiện `status = 'playing'`
 * và `COALESCE(...) + turn_seconds <= $1` nằm TRONG câu UPDATE: PostgreSQL
 * khóa row, bên nào ghi trước thắng; bên sau đọc lại row mới nên predicate
 * false ⇒ 0 row. Nhờ vậy không cần SELECT-rồi-UPDATE.
 *
 * Không gọi `applyGameFinished` ở đây: caller (gateway / job) gọi SAU khi
 * UPDATE trả outcome — cửa chung cho leaderboard + WCM + đóng phòng.
 */

import type { Db } from '../db/types'

export interface TimeoutOutcome {
  readonly gameId: string
  /** Mã phòng của row vừa bị xử — để log/broadcast đúng phòng. */
  readonly code: string
  readonly winner: 'black' | 'white'
}

interface TimeoutRow {
  game_id: string
  code: string
  status: string
}

/** Điều kiện chung cho cả sweep toàn cục lẫn 1 ván. */
const TIMEOUT_PREDICATE = `
  g.status = 'playing'
  AND g.is_ai = false
  AND r.mode = 'realtime'
  AND r.turn_seconds > 0
  AND g.black_player IS NOT NULL
  AND g.white_player IS NOT NULL
  AND COALESCE(g.last_move_at, g.started_at) + make_interval(secs => r.turn_seconds) <= $1::timestamptz
`

function toOutcome(row: TimeoutRow): TimeoutOutcome {
  return {
    gameId: row.game_id,
    code: row.code,
    // `move_count` chẵn ⇒ Đen đến lượt ⇒ Trắng thắng; lẻ ⇒ Đen thắng.
    winner: row.status === 'black_win' ? 'black' : 'white',
  }
}

/**
 * Xử tất cả ván realtime PvP đã quá hạn lượt tại thời điểm `now`.
 * Trả các outcome vừa được ghi (mỗi ván chỉ nằm trong kết quả CỦA MỘT lần gọi).
 */
export async function expireTimedOutGames(
  db: Db,
  now: Date = new Date(),
): Promise<readonly TimeoutOutcome[]> {
  const { rows } = await db.query<TimeoutRow>(
    `UPDATE games g
        SET status = CASE WHEN g.move_count % 2 = 0 THEN 'white_win' ELSE 'black_win' END,
            end_reason = 'timeout',
            ended_at = $1::timestamptz
       FROM rooms r
      WHERE r.id = g.room_id
        AND ${TIMEOUT_PREDICATE}
      RETURNING g.id AS game_id, r.code, g.status`,
    [now],
  )
  return rows.map(toOutcome)
}

/**
 * Xử một ván cụ thể nếu nó đã quá hạn tại `now`. `null` khi ván chưa hết hạn,
 * đã kết thúc, là ván AI, hoặc phòng không có đồng hồ.
 */
export async function expireTimedOutGame(
  db: Db,
  gameId: string,
  now: Date = new Date(),
): Promise<TimeoutOutcome | null> {
  const { rows } = await db.query<TimeoutRow>(
    `UPDATE games g
        SET status = CASE WHEN g.move_count % 2 = 0 THEN 'white_win' ELSE 'black_win' END,
            end_reason = 'timeout',
            ended_at = $1::timestamptz
       FROM rooms r
      WHERE r.id = g.room_id
        AND g.id = $2::uuid
        AND ${TIMEOUT_PREDICATE}
      RETURNING g.id AS game_id, r.code, g.status`,
    [now, gameId],
  )
  const row = rows[0]
  return row === undefined ? null : toOutcome(row)
}
