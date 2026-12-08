/**
 * Optimistic UI + reconciliation — story 4-3 D1.
 *
 * ── State server là nguồn sự thật duy nhất (NFR-S1) ───────────────────────
 * `pending` CHỈ là lớp phủ tạm để bàn phản hồi ngay khi chạm. Nó KHÔNG bao
 * giờ được ghi vào board state, KHÔNG quyết thắng/thua, và bị xóa khi server
 * xác nhận (`confirm`) hoặc từ chối (`reject`). Client KHÔNG replay (I1).
 *
 * ── Hàm thuần, KHÔNG React/DOM ────────────────────────────────────────────
 * Nhất quán pattern `placement.ts`, `board-view-state.ts` — test trong 1ms
 * không cần jsdom.
 */

import type { GameState, Player, Position } from '../../shared/types'

export interface OptimisticBoardState {
  readonly serverState: GameState
  readonly pending: Position | null
  readonly pendingPlayer: Player
  readonly notice: string
}

export type OptimisticAction =
  | { readonly type: 'place'; readonly cell: Position; readonly player: Player }
  | { readonly type: 'confirm'; readonly serverState: GameState }
  | { readonly type: 'reject'; readonly code: string; readonly reason?: string }
  | { readonly type: 'reset'; readonly serverState: GameState }

export function createOptimisticBoard(serverState: GameState): OptimisticBoardState {
  return { serverState, pending: null, pendingPlayer: 'black', notice: '' }
}

function isEmptyCell(state: GameState, cell: Position): boolean {
  if (cell.row < 0 || cell.row >= state.boardSize || cell.col < 0 || cell.col >= state.boardSize) {
    return false
  }
  return state.board[cell.row]?.[cell.col] === null
}

/** Map mã lỗi server sang câu tiếng Việt — KHÔNG lộ UUID hay code nội bộ. */
export function noticeFor(code: string, reason?: string): string {
  if (code === 'MOVE_REJECTED') {
    switch (reason) {
      case 'not_your_turn':
        return 'Chưa tới lượt của bạn.'
      case 'occupied':
        return 'Ô này đã có quân. Bàn đã được đồng bộ lại.'
      case 'out_of_bounds':
        return 'Nước đi ngoài bàn.'
      case 'game_over':
        return 'Ván đã kết thúc.'
      default:
        return 'Nước đi bị từ chối. Bàn đã được đồng bộ lại.'
    }
  }
  if (code === 'MOVE_CONFLICT') return 'Có nước đi khác vừa được ghi. Bàn đã được đồng bộ lại.'
  if (code === 'NOT_A_PLAYER') return 'Bạn không phải người chơi trong ván này.'
  if (code === 'GAME_NOT_STARTED') return 'Ván này chưa bắt đầu.'
  if (code === 'GAME_OVER') return 'Ván đã kết thúc.'
  if (code === 'CORRUPT_LOG') return 'Dữ liệu ván bị lỗi, tạm thời không ghi được nước.'
  if (code === 'MOVE_RATE_LIMITED') return 'Gửi quá nhiều nước đi. Vui lòng chờ vài giây.'
  if (code === 'ROOM_RATE_LIMITED') {
    return 'Bạn đã chơi quá nhiều ván trong 1 giờ. Thử lại sau ít phút.'
  }
  if (code === 'OFFLINE') return 'Mất kết nối. Đang kết nối lại…'
  if (code === 'CLAIM_TOO_EARLY') return 'Chưa đủ 60 giây kể từ khi đối thủ mất kết nối.'
  if (code === 'CLAIM_REJECTED') return 'Không thể nhận thắng lúc này.'
  /**
   * Cookie HMAC stateless: sau khi "Xóa dữ liệu của tôi", cookie cũ VẪN qua
   * middleware với đúng playerId cũ ⇒ `ensurePlayer` ném `PlayerDeletedError`
   * (xem `server/player-deleted.ts`). Chỉ TẢI LẠI TRANG mới nhận được mã mới,
   * nên đây là câu duy nhất phải nói đúng việc cần làm. Rơi vào câu generic
   * "Thử lại." thì người chơi bấm lại mãi mà không bao giờ thành công.
   */
  if (code === 'PLAYER_DELETED') {
    return 'Mã ẩn danh đã được xoá. Tải lại trang để nhận mã mới.'
  }
  return 'Không ghi được nước. Thử lại.'
}

export function optimisticReducer(
  state: OptimisticBoardState,
  action: OptimisticAction,
): OptimisticBoardState {
  switch (action.type) {
    case 'place': {
      // Pending hiện tại chưa được xác nhận ⇒ bỏ chạm khác (AC4).
      if (state.pending !== null) return state
      if (state.serverState.status !== 'playing') return state
      if (!isEmptyCell(state.serverState, action.cell)) return state
      return {
        ...state,
        pending: { row: action.cell.row, col: action.cell.col },
        pendingPlayer: action.player,
        notice: '',
      }
    }
    case 'confirm':
      // Server gửi state MỚI — thay hoàn toàn, xóa pending (AC2).
      return { ...state, serverState: action.serverState, pending: null, notice: '' }
    case 'reject':
      // Không đổi board — chỉ xóa pending + hiện notice (AC3).
      return { ...state, pending: null, notice: noticeFor(action.code, action.reason) }
    case 'reset':
      return createOptimisticBoard(action.serverState)
  }
}
