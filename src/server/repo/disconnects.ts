/**
 * Ghi nhận / xử lý đối thủ mất kết nối — story 5-2. SQL CHỈ ở đây (I3).
 *
 * ── Vì sao kiểm grace ở SERVER ────────────────────────────────────────────
 * Client chỉ hiện nút sau 60s cho UX. Nhưng nếu server tin client, người chơi
 * sửa JS là "nhận thắng" ngay khi đối thủ vừa rớt — hoặc tệ hơn, nhận thắng
 * trong ván đối thủ chưa từng rớt. `claimDisconnectWin` kiểm đủ 3 điều kiện
 * (đang playing, người kia rớt, đã quá grace) trong CÙNG một UPDATE nguyên tử.
 */

import type { Db } from '../db/types'

/** Grace trước khi cho phép "Nhận thắng" (F-08 AC1). */
export const DISCONNECT_GRACE_MS = 60_000
/** Tự động xử thắng sau bao lâu đối thủ không quay lại (F-08 AC4). */
export const DISCONNECT_ABANDON_MS = 10 * 60_000

export interface DisconnectState {
  readonly gameId: string
  readonly disconnectedPlayer: string | null
  readonly disconnectedAt: string | null
  /** Epoch ms của `disconnected_at` — `null` nếu không ai rớt. */
  readonly disconnectedAtMs: number | null
}

/**
 * Grace còn lại (ms) cho `disconnected_at`. `0` khi đã hết — KHÔNG âm.
 *
 * Dùng ở 2 chỗ: `claimDisconnectWin` (server-side gate) và `join` gửi
 * `peer_disconnected` (5-3 D2) để client không phải chờ lại từ đầu sau
 * gateway restart.
 */
export function graceRemainingMs(
  disconnectedAtMs: number,
  nowMs: number,
  graceMs: number = DISCONNECT_GRACE_MS,
): number {
  return Math.max(0, disconnectedAtMs + graceMs - nowMs)
}

/** Đánh dấu 1 người chơi rớt. Không đụng ván đã kết thúc hoặc ván AI. */
export async function markDisconnected(
  db: Db,
  gameId: string,
  playerId: string,
): Promise<boolean> {
  const { rows } = await db.query<{ id: string }>(
    `UPDATE games
        SET disconnected_at = now(), disconnected_player = $2
      WHERE id = $1
        AND status = 'playing'
        AND is_ai = false
        AND ($2 = black_player OR $2 = white_player)
        AND disconnected_player IS NULL
      RETURNING id`,
    [gameId, playerId],
  )
  return rows.length > 0
}

/**
 * Người chơi join lại ⇒ xoá dấu. Chỉ xoá khi CHÍNH người đó đang bị đánh dấu —
 * đối thủ join lại không được xoá dấu của người kia.
 */
export async function clearDisconnected(
  db: Db,
  gameId: string,
  playerId: string,
): Promise<boolean> {
  const { rows } = await db.query<{ id: string }>(
    `UPDATE games
        SET disconnected_at = NULL, disconnected_player = NULL
      WHERE id = $1 AND disconnected_player = $2
      RETURNING id`,
    [gameId, playerId],
  )
  return rows.length > 0
}

export type ClaimResult =
  | { readonly ok: true; readonly winner: 'black' | 'white' }
  | { readonly ok: false; readonly reason: 'too_early' | 'opponent_present' | 'not_playing' | 'not_a_player' }

/**
 * "Nhận thắng" — kiểm đủ điều kiện trong 1 UPDATE nguyên tử.
 *
 * Người thắng = claimer (màu suy từ black_player/white_player). Điều kiện
 * `disconnected_player IS DISTINCT FROM $2` đảm bảo claimer KHÔNG phải người
 * đang rớt; `disconnected_at <= now() - grace` đảm bảo đã qua 60s.
 */
export async function claimDisconnectWin(
  db: Db,
  gameId: string,
  claimerId: string,
  graceMs: number = DISCONNECT_GRACE_MS,
): Promise<ClaimResult> {
  const { rows } = await db.query<{ status: string; black_player: string | null; white_player: string | null }>(
    `SELECT status, black_player, white_player FROM games WHERE id = $1 LIMIT 1`,
    [gameId],
  )
  const game = rows[0]
  if (game === undefined) return { ok: false, reason: 'not_playing' }
  if (game.black_player !== claimerId && game.white_player !== claimerId) {
    return { ok: false, reason: 'not_a_player' }
  }
  if (game.status !== 'playing') return { ok: false, reason: 'not_playing' }

  const winner: 'black' | 'white' = game.black_player === claimerId ? 'black' : 'white'
  const status = winner === 'black' ? 'black_win' : 'white_win'

  const updated = await db.query<{ id: string }>(
    `UPDATE games
        SET status = $3, ended_at = now(), end_reason = 'disconnect'
      WHERE id = $1
        AND status = 'playing'
        AND ($2 = black_player OR $2 = white_player)
        AND disconnected_player IS NOT NULL
        AND disconnected_player <> $2
        AND disconnected_at <= now() - ($4::int * interval '1 millisecond')
      RETURNING id`,
    [gameId, claimerId, status, graceMs],
  )

  if (updated.rows.length > 0) return { ok: true, winner }

  // Phân biệt lý do để client hiện đúng thông báo — chỉ đọc, không ghi.
  const { rows: again } = await db.query<{
    disconnected_player: string | null
    disconnected_at: string | null
  }>(
    'SELECT disconnected_player, disconnected_at FROM games WHERE id = $1 LIMIT 1',
    [gameId],
  )
  const state = again[0]
  if (state === undefined || state.disconnected_player === null) {
    return { ok: false, reason: 'opponent_present' }
  }
  // Claimer CHÍNH LÀ người đang rớt ⇒ đối thủ (người còn lại) không rớt.
  if (state.disconnected_player === claimerId) {
    return { ok: false, reason: 'opponent_present' }
  }
  return { ok: false, reason: 'too_early' }
}

export interface SweepOutcome {
  readonly gameId: string
  readonly winner: 'black' | 'white'
}

/**
 * F-08 AC4 — tự xử thắng cho người còn lại khi đối thủ vắng > 10 phút.
 *
 * Chạy định kỳ trong gateway (D4). KHÔNG đụng ván AI (không có socket để rớt)
 * và ván đã kết thúc.
 *
 * ── Vì sao phải có ĐỦ 2 ghế (sửa 2026-12-15) ───────────────────────────────
 * Bản cũ chỉ lọc `disconnected_at`, nên một ván mới có MỘT người (người tạo
 * phòng mở link một mình, `white_player IS NULL`) cũng bị "xử thắng cho người
 * còn lại" — tức là thắng cho ghế TRỐNG. Đo trên DB thật: phòng `109386`,
 * `move_count=0`, `white_player NULL` ⇒ `white_win` + `end_reason=disconnect`,
 * `ledger_recorded_at` được ghi, người chơi thấy "Thua" trong `/history` và
 * `leaderboard_weekly` của họ bị cộng 1 ván thua cho một ván chưa từng có đối
 * thủ. Ván thiếu ghế thuộc nhóm "kẹt" do `abandonStaleGames` dọn (7 ngày,
 * `abandoned` — không ai thắng), KHÔNG phải nhóm disconnect.
 */
export async function sweepAbandonedGames(
  db: Db,
  nowMs: number = Date.now(),
  abandonMs: number = DISCONNECT_ABANDON_MS,
): Promise<readonly SweepOutcome[]> {
  const cutoff = new Date(nowMs - abandonMs)
  const { rows } = await db.query<{
    id: string
    black_player: string | null
    white_player: string | null
    disconnected_player: string
  }>(
    `SELECT id, black_player, white_player, disconnected_player
       FROM games
      WHERE status = 'playing'
        AND is_ai = false
        AND black_player IS NOT NULL
        AND white_player IS NOT NULL
        AND disconnected_at IS NOT NULL
        AND disconnected_at <= $1`,
    [cutoff.toISOString()],
  )

  const outcomes: SweepOutcome[] = []
  for (const row of rows) {
    // Người còn lại = người KHÔNG bị đánh dấu rớt. Hai ghế đều có thật (guard
    // ở SELECT), nên `winner` luôn là một người chơi thật.
    const winner = row.disconnected_player === row.black_player ? 'white' : 'black'
    const status = winner === 'black' ? 'black_win' : 'white_win'
    const updated = await db.query<{ id: string }>(
      `UPDATE games
          SET status = $2, ended_at = now(), end_reason = 'disconnect'
        WHERE id = $1 AND status = 'playing'
          AND black_player IS NOT NULL
          AND white_player IS NOT NULL
        RETURNING id`,
      [row.id, status],
    )
    if (updated.rows.length > 0) outcomes.push({ gameId: row.id, winner })
  }
  return outcomes
}

/**
 * Gap G2 — reconcile NGAY khi gateway start (5-3 D1).
 *
 * Không chờ interval 60s đầu tiên: nếu process crash-loop, sweep định kỳ
 * không bao giờ chạy và ván bị bỏ sẽ treo `playing` mãi. Chạy đồng bộ trước
 * `listen()` để client join vào thấy trạng thái đúng ngay.
 *
 * Cùng ngữ nghĩa với `sweepAbandonedGames` (10 phút), chỉ khác thời điểm.
 */
export async function reconcileOnStartup(
  db: Db,
  nowMs: number = Date.now(),
  abandonMs: number = DISCONNECT_ABANDON_MS,
): Promise<readonly SweepOutcome[]> {
  return sweepAbandonedGames(db, nowMs, abandonMs)
}

/** Đọc trạng thái disconnect — gateway dùng để gửi `peer_disconnected`. */
export async function getDisconnectState(
  db: Db,
  gameId: string,
): Promise<DisconnectState | null> {
  const { rows } = await db.query<{
    id: string
    disconnected_player: string | null
    disconnected_at: string | null
    disconnected_at_ms: number | null
  }>(
    `SELECT id, disconnected_player,
            to_char(disconnected_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
              AS disconnected_at,
            (EXTRACT(EPOCH FROM disconnected_at) * 1000)::bigint AS disconnected_at_ms
       FROM games WHERE id = $1 LIMIT 1`,
    [gameId],
  )
  const row = rows[0]
  if (row === undefined) return null
  return {
    gameId: row.id,
    disconnectedPlayer: row.disconnected_player,
    disconnectedAt: row.disconnected_at,
    disconnectedAtMs: row.disconnected_at_ms === null ? null : Number(row.disconnected_at_ms),
  }
}
