/**
 * Suy các giá trị hiển thị từ `GameState` — hàm thuần, không DOM.
 *
 * ── Vì sao tách khỏi Board.tsx ────────────────────────────────────────────
 * `Board` là nơi nối dây React; mọi phép suy ở đây đều test được trong 1ms
 * không cần jsdom. Đây là pattern đã dùng ở geometry.ts (story 2-1),
 * placement.ts (2-2), focus-navigation.ts (2-3) — nhất quán.
 *
 * ── I1 ────────────────────────────────────────────────────────────────────
 * Chỉ import `shared/`. Không import `core/rules` — server đã gọi `replay()`
 * và gửi `GameState` xuống; client KHÔNG tự dựng lại từ move_log.
 */

import type { GameState, Position } from '../../shared/types'
import { describeResult } from '../../shared/result-copy'

/** Nước cuối để vẽ vòng đỏ. `null` khi bàn chưa có nước nào. */
export function lastMoveOf(state: GameState): Position | null {
  const moves = state.moves
  const last = moves.length > 0 ? moves[moves.length - 1] : undefined
  return last === undefined ? null : { row: last.row, col: last.col }
}

/**
 * Thông báo mặc định cho screen reader khi caller không truyền `announcement`.
 * Dùng copy spectator của story 2-4 (`viewer = null`) — không chữ "Bạn".
 */
export function announcementOf(state: GameState): string {
  const copy = describeResult(state.status, null, false, state.moves.length)
  if (copy === null) return `Đến lượt ${state.turn === 'black' ? 'Đen' : 'Trắng'}`
  return copy.title
}

/** Ván đã kết thúc ⇒ không cho đặt quân, nhưng vẫn đọc được bàn. */
export function isFinished(state: GameState): boolean {
  return state.status !== 'playing'
}
