/**
 * Hệ quả của một ván ĐÃ kết thúc — một cửa duy nhất cho MỌI đường kết thúc ván.
 *
 * ── Vì sao file này tồn tại (sửa 2026-12-03) ───────────────────────────────
 * Trước đây ba việc "ghi sổ" (leaderboard tuần, WCM, cờ bất thường) chỉ được
 * gọi ở nhánh thắng 5 quân trong gateway. Ba đường kết thúc khác không gọi:
 *
 *   1. `claim_win` — người chơi bấm "Nhận thắng" sau khi đối thủ rớt 60s.
 *   2. sweep 10 phút — đối thủ không quay lại, server tự xử thắng.
 *   3. ván đánh theo lượt (`/api/rooms/[code]/moves`) — REST, không qua gateway.
 *
 * Đo được: thắng do đối thủ rớt KHÔNG tăng `leaderboard_weekly`, và vì không
 * có job backfill cho leaderboard nên số đó mất vĩnh viễn (vi phạm F-08 AC2 /
 * F-18 AC4). Ván correspondence thắng bằng 5 quân cũng không tăng WCM.
 *
 * Gom về một hàm để nhánh kết thúc ván MỚI không thể quên lần nữa — đây đúng
 * loại lỗi "hợp đồng giữa các story" đã lặp lại nhiều lần trong dự án.
 *
 * ── Vì sao đóng luôn phòng ────────────────────────────────────────────────
 * `rooms.status` trước đây KHÔNG BAO GIỜ chuyển sang 'finished': chỉ có 4 câu
 * UPDATE rooms và tất cả đều set 'playing'. Hệ quả kép:
 *   - `idx_rooms_code_active` (partial, WHERE status IN ('waiting','playing'))
 *     không bao giờ nhả mã ⇒ 900.000 mã cạn dần dù phòng đã xong từ lâu.
 *   - `dashboard`/`seatAvailability` coi phòng đã xong là "còn hoạt động".
 *
 * ── Idempotency: BẮT BUỘC, không phải "nice to have" ──────────────────────
 * `applyGameFinished` được gọi từ nhiều đường và có thể trùng (broadcast lại,
 * sweep chạy 2 lần, gateway restart rồi reconcile lại). `recordGameResult`
 * dùng `ON CONFLICT DO UPDATE SET wins = wins + 1` — KHÔNG idempotent. Vì vậy
 * phải tự chặn: cập nhật `games.ledger_recorded_at` bằng một câu UPDATE có
 * điều kiện (`... WHERE ledger_recorded_at IS NULL RETURNING id`) và chỉ ghi
 * sổ khi câu đó thật sự trả về row. Đây là "claim" nguyên tử ở tầng DB —
 * hai lời gọi song song chỉ một bên thắng.
 *
 * I3: SQL chỉ ở `server/repo/`. Hàm này KHÔNG ném — ghi số liệu là phụ, không
 * được làm hỏng request đã thành công.
 */

import type { Db } from '../db/types'
import { recordLeaderboardForGame } from './leaderboard'
import { recordWcm } from './wcm'
import { flagSuspiciousWinStreak } from './suspicious'
import { loadSeriesInfo } from './series'

export type FinishedWinner = 'black' | 'white' | 'draw'

/** Trạng thái `games.status` được coi là "ván đã xong". */
const FINISHED_STATUSES = `('black_win', 'white_win', 'draw', 'abandoned')`

export interface GameFinishedEffects {
  /** `true` khi chính lần gọi này đã ghi leaderboard (không phải lần trùng). */
  readonly leaderboard: boolean
  readonly wcm: boolean
  /** Số cờ bất thường vừa ghi (0 là bình thường). */
  readonly flags: number
  /** `true` khi phòng vừa được đóng bởi lần gọi này. */
  readonly roomClosed: boolean
}

/**
 * Đóng phòng của ván vừa kết thúc. Chỉ đụng phòng đang `playing` — gọi lặp lại
 * (broadcast trùng, sweep chạy 2 lần) không ghi đè trạng thái khác.
 *
 * ── Điều kiện 2: ván của lời gọi này phải ĐÃ xong ─────────────────────────
 * Chốt an toàn: nếu ai đó gọi nhầm cho ván còn `playing`, phòng KHÔNG được
 * đóng — nếu không người chơi đang giữa ván sẽ thấy banner "phòng đã kết thúc".
 *
 * ── Điều kiện 3: phòng KHÔNG còn ván nào đang chơi ────────────────────────
 * Hồi quy 2026-12-05. `recordFinishedGame` ở gateway là `void
 * applyGameFinished(...)` (cố ý không await), nên lời gọi của ván CŨ có thể
 * chạy xong SAU khi hai người đã bấm "Đấu lại" và ván MỚI đang `playing`.
 * Thiếu điều kiện này thì lời gọi trễ đóng sập phòng của ván đang chơi:
 * `idx_rooms_code_active` nhả mã, phòng khác chiếm mã, `currentRoomIdForCode`
 * trỏ sang phòng mới ⇒ gợi ý/replay/SSE của người đang chơi nhảy sang bàn
 * người khác. `abandonStaleGames` và `expireStaleRooms` đều đã có guard này.
 */
export async function finishRoomForGame(db: Db, gameId: string): Promise<boolean> {
  // ── Điều kiện 4: đấu loạt (Bo3/Bo5) chỉ đóng khi LOẠT đã ngã ngũ ────────
  // Giữa hai ván của loạt, phòng vẫn `playing` (mã phòng không bị nhả, người
  // chơi còn bấm "Ván tiếp theo"). Suy tỉ số bằng `deriveSeries` — cùng nguồn
  // với UI — thay vì đếm lại trong SQL.
  const meta = await db.query<{ room_id: string | null; best_of: number | null; status: string }>(
    `SELECT g.room_id, r.best_of, g.status
       FROM games g
       LEFT JOIN rooms r ON r.id = g.room_id
      WHERE g.id = $1`,
    [gameId],
  )
  const game = meta.rows[0]
  if (game === undefined || game.room_id === null) return false
  if (!['black_win', 'white_win', 'draw', 'abandoned'].includes(game.status)) return false
  if (game.best_of !== null && game.best_of > 1) {
    const series = await loadSeriesInfo(db, game.room_id, game.best_of)
    if (series === null || !series.complete) return false
  }

  const { rows } = await db.query<{ id: string }>(
    `UPDATE rooms
        SET status = 'finished'
      WHERE status = 'playing'
        AND id = $1
        AND NOT EXISTS (
          SELECT 1 FROM games g
           WHERE g.room_id = rooms.id AND g.status = 'playing'
        )
      RETURNING id`,
    [game.room_id],
  )
  return rows.length > 0
}

/**
 * Ghi toàn bộ hệ quả của một ván đã kết thúc. Gọi SAU khi DB đã ghi status
 * cuối (`black_win`/`white_win`/`draw`) — các repo bên trong tự lọc lại.
 *
 * Không ném: mỗi bước có `catch` riêng, lỗi chỉ được trả về trong kết quả để
 * caller log. Người chơi không bao giờ thấy lỗi vì "không ghi được bảng xếp
 * hạng" — ván đã xong thật rồi.
 */
export async function applyGameFinished(
  db: Db,
  gameId: string,
  winner: FinishedWinner,
): Promise<GameFinishedEffects> {
  const effects = { leaderboard: false, wcm: false, flags: 0, roomClosed: false }

  // ── Bước 1: giành quyền ghi sổ (nguyên tử, idempotent) ──────────────────
  // Chỉ lần gọi ĐẦU TIÊN thấy `ledger_recorded_at IS NULL` và UPDATE thành
  // công. Mọi lần sau (broadcast trùng / sweep 2 lần / reconcile sau restart)
  // nhận 0 row ⇒ bỏ qua toàn bộ phần cộng số liệu.
  let claimed = false
  try {
    const { rows } = await db.query<{ id: string }>(
      `UPDATE games
          SET ledger_recorded_at = now()
        WHERE id = $1
          AND ledger_recorded_at IS NULL
          AND status IN ${FINISHED_STATUSES}
        RETURNING id`,
      [gameId],
    )
    claimed = rows.length > 0
  } catch {
    // Bảng/cột chưa migrate hoặc lỗi DB — coi như không giành được quyền.
    claimed = false
  }

  if (claimed) {
    try {
      effects.leaderboard = await recordLeaderboardForGame(db, gameId, winner)
    } catch {
      // Bỏ qua: xem chú thích đầu file.
    }
    try {
      effects.wcm = await recordWcm(db, gameId)
    } catch {
      // Bỏ qua.
    }
    try {
      const flags = await flagSuspiciousWinStreak(db, gameId)
      effects.flags = flags.length
    } catch {
      // Bỏ qua.
    }
  }

  // ── Bước 2: đóng phòng ────────────────────────────────────────────────
  // Tách khỏi bước 1: đóng phòng KHÔNG phụ thuộc việc ghi sổ có thành công
  // hay không (nếu `ledger_recorded_at` ghi được mà leaderboard lỗi, mã phòng
  // vẫn phải được nhả). Bản thân hàm này cũng idempotent.
  try {
    effects.roomClosed = await finishRoomForGame(db, gameId)
  } catch {
    // Bỏ qua.
  }

  return effects
}
