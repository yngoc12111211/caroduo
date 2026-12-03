/**
 * Đọc dữ liệu replay cho một ván ĐÃ KẾT THÚC — story 7-4.
 *
 * ── Nguyên tắc ─────────────────────────────────────────────────────────────
 * I1: `replay()` chạy ở SERVER. Client chỉ nhận `moves` + ô thắng, không import
 * core. I3: SQL chỉ ở `server/repo/`. SELECT-only — replay không ghi DB.
 *
 * ── Tại sao trả null thay vì throw ─────────────────────────────────────────
 * Mã phòng sai / ván chưa kết thúc / log hỏng đều là luồng bình thường từ URL
 * do người dùng gõ. Route biến `null` thành 404 — không 500 trần, không lộ lý
 * do nội bộ (NFR-S2).
 *
 * ── Tại sao KHÔNG tự scan tìm chuỗi thắng ở đây ────────────────────────────
 * "Ô nào là ô thắng" phụ thuộc `scan`/`overline` của từng ruleset: cùng thế cờ
 * `_XXXXXX_`, VN thắng (đoạn con 5) còn Standard không. Viết lại phép chọn đoạn
 * ở repo là chép luật lần hai. Dùng `winningSegment` của engine để UI highlight
 * đúng chuỗi mà engine đã phán thắng.
 */

import { replay } from '../../core/rules/engine'
import { winningSegment } from '../../core/rules/detect-outcome'
import { RULESETS, isImplementedRuleset } from '../../core/rules/rulesets'
import type { RulesetId } from '../../core/rules/types'
import { MoveLogCorruptError } from '../../core/rules/notation'
import type { ReplayData, WinningCell } from '../../shared/replay'
import type { BoardSize, GameState, GameStatus, Player } from '../../shared/types'
import type { Db } from '../db/types'
import { currentRoomIdForCode } from './room-lookup'

interface ReplayRow {
  code: string
  rule_set: string
  opening_rule: string
  board_size: number
  move_log: string
  status: string
}
/**
 * Ô thắng của ván đã kết thúc. `[]` khi hòa/bỏ cuộc — UI không highlight gì.
 *
 * Chỉ xét nước CUỐI: nước cuối là nước duy nhất có thể tạo chuỗi thắng mới
 * (engine kết thúc ván ngay tại đó). Với `loss` của Renju-Đen, nước cuối là
 * nước phạm luật của người đi ⇒ không có chuỗi thắng để tô.
 */
export function winningCellsFor(state: GameState, ruleset: RulesetId): WinningCell[] {
  if (state.status !== 'black_win' && state.status !== 'white_win') return []

  const last = state.moves[state.moves.length - 1]
  if (last === undefined) return []

  const winner: Player = state.status === 'black_win' ? 'black' : 'white'
  const cells = winningSegment(state.board, last, winner, RULESETS[ruleset])
  return cells.map((cell) => ({ ...cell, player: winner }))
}

/**
 * Trả dữ liệu replay của ván đã kết thúc theo mã phòng, hoặc `null`.
 * Không kiểm cookie/playerId: replay là nội dung công khai của một ván đã xong,
 * nhưng KHÔNG chứa UUID (chỉ 'black'/'white').
 *
 * ── `gameNo` — chọn ván nào trong phòng (sửa 2026-12-03) ───────────────────
 * "Đấu lại" tạo ván mới TRONG CÙNG phòng (cùng mã). Nếu chỉ tra theo mã thì mọi
 * link replay của phòng đều mở ván MỚI NHẤT: người chơi bấm "xem lại" trận đầu
 * sau khi đấu lại 2 lần sẽ thấy trận thứ ba. `gameNo` (1-based, theo `started_at`)
 * chỉ đúng ván người chơi đã chọn trong lịch sử.
 *
 * Bỏ trống ⇒ ván mới nhất (giữ hành vi cũ cho link `/replay/<code>` trần).
 */
export async function replayDataForCode(
  db: Db,
  code: string,
  gameNo?: number,
): Promise<ReplayData | null> {
  // Chọn ĐÚNG phòng đang mang mã này (mã có thể đã bị phòng mới dùng lại).
  // Join thẳng `r.code = $1` sẽ trả ván của phòng CŨ ⇒ `/replay/[code]` hiện
  // ván của người khác dưới link của mình.
  const roomId = await currentRoomIdForCode(db, code)
  if (roomId === null) return null
  const { rows } = await db.query<ReplayRow>(
    `SELECT * FROM (
       SELECT r.code, g.rule_set, g.opening_rule, g.board_size, g.move_log, g.status,
              g.ended_at, g.started_at,
              row_number() OVER (ORDER BY g.started_at, g.id)::int AS game_no
         FROM games g
         JOIN rooms r ON r.id = g.room_id
        WHERE g.room_id = $1
          AND g.status IN ('black_win', 'white_win', 'draw', 'abandoned')
     ) t
      WHERE $2::int IS NULL OR t.game_no = $2::int
      ORDER BY t.ended_at DESC NULLS LAST, t.started_at DESC
      LIMIT 1`,
    [roomId, gameNo ?? null],
  )
  const row = rows[0]
  if (row === undefined) return null

  // Renju/Swap2 chưa ship ⇒ replay sẽ dựng sai bàn. 404 thay vì hiện bàn sai.
  const rawRule = row.rule_set as RulesetId
  if (!isImplementedRuleset(rawRule) || row.opening_rule !== 'none') return null
  const ruleset = rawRule

  let state: GameState
  try {
    state = replay(row.move_log, ruleset, row.board_size as BoardSize)
  } catch (err) {
    if (err instanceof MoveLogCorruptError) return null
    throw err
  }

  return {
    code: row.code,
    boardSize: row.board_size as BoardSize,
    // Status lấy từ DB, KHÔNG từ `state.status`: engine chỉ suy ra được
    // playing/black_win/white_win/draw. Ván `abandoned` (đối thủ mất kết nối,
    // chủ phòng đóng) replay ra `playing` — hiện "Đang chơi" cho ván đã bỏ dở
    // là nói sai. DB là nguồn sự thật về kết quả ván.
    status: row.status as GameStatus,
    moves: state.moves,
    winningCells: winningCellsFor(state, ruleset),
  }
}
