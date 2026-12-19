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

/**
 * Map mã lỗi server sang câu tiếng Việt — KHÔNG lộ UUID hay code nội bộ.
 *
 * ── Sửa 2026-12-10: mã lỗi rơi vào câu SAI ngữ cảnh ────────────────────────
 * `noticeFor` chỉ biết 6 mã của `MoveError`, nhưng `LiveRoom` và
 * `CorrespondenceRoom` đẩy vào đây MỌI `code` mà server gửi, gồm cả mã không
 * liên quan gì tới nước đi:
 *
 *   ROOM_NOT_FOUND   — vào phòng không tồn tại (`join` qua WS). Câu cũ
 *                      "Không ghi được nước. Thử lại." khiến người chơi bấm
 *                      đi bấm lại một nước không bao giờ thành công.
 *   NOT_IN_ROOM      — đi nước khi chưa vào phòng.
 *   INVALID_JSON / INVALID_MESSAGE — payload hỏng.
 *   wrong_mode       — REST `/moves` gọi vào phòng realtime (và ngược lại).
 *                      Thử lại mãi cũng không được: phải mở lại link phòng.
 *   game_not_playing — ván chưa bắt đầu hoặc đã xong.
 *   invalid_move     — toạ độ không phải số nguyên.
 *   view_unavailable — phòng hết hạn / log hỏng.
 *
 * Điểm chung: câu generic "Thử lại." chỉ đúng khi thao tác CÓ THỂ thành công
 * ở lần sau (mạng chập chờn, conflict tạm thời). Với nhóm trên thì không, nên
 * mỗi mã phải nói đúng việc cần làm — hoặc ít nhất không khuyên thử lại.
 */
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
  if (code === 'NOT_A_PLAYER' || code === 'not_a_player') {
    return 'Bạn không phải người chơi trong ván này.'
  }
  if (code === 'GAME_NOT_STARTED' || code === 'game_not_started') return 'Ván này chưa bắt đầu.'
  if (code === 'GAME_OVER' || code === 'game_over') return 'Ván đã kết thúc.'
  if (code === 'CORRUPT_LOG') return 'Dữ liệu ván bị lỗi, tạm thời không ghi được nước.'
  if (code === 'MOVE_RATE_LIMITED') return 'Gửi quá nhiều nước đi. Vui lòng chờ vài giây.'
  if (code === 'CHAT_RATE_LIMITED') return 'Bạn gửi chat quá nhanh. Chờ vài giây nhé.'
  if (code === 'ROOM_RATE_LIMITED') {
    return 'Bạn đã chơi quá nhiều ván trong 1 giờ. Thử lại sau ít phút.'
  }
  if (code === 'OFFLINE') return 'Mất kết nối. Đang kết nối lại…'
  if (code === 'CLAIM_TOO_EARLY') return 'Chưa đủ 60 giây kể từ khi đối thủ mất kết nối.'
  if (code === 'CLAIM_REJECTED') return 'Không thể nhận thắng lúc này.'

  // ── Nhóm "thao tác không thể thành công nếu chỉ thử lại" ──────────────────
  if (code === 'ROOM_NOT_FOUND' || code === 'room_not_found') {
    return 'Không tìm thấy phòng này — mã có thể đã hết hạn. Tạo phòng mới hoặc nhập lại mã.'
  }
  if (code === 'NOT_IN_ROOM') return 'Bạn chưa vào phòng nào. Tải lại trang để vào lại bàn.'
  if (code === 'NOT_AUTHENTICATED' || code === 'missing_player_id') {
    return 'Phiên chơi đã hết. Tải lại trang để tiếp tục.'
  }
  if (code === 'wrong_mode') {
    return 'Phòng này dùng chế độ chơi khác. Tải lại trang để vào đúng bàn.'
  }
  if (code === 'game_not_playing') return 'Ván này chưa bắt đầu hoặc đã kết thúc. Tải lại trang để xem trạng thái mới.'
  if (code === 'invalid_move' || code === 'invalid_code') return 'Nước đi không hợp lệ.'
  if (code === 'view_unavailable') {
    return 'Phòng này đã hết hạn hoặc dữ liệu ván bị lỗi. Tạo phòng mới để chơi tiếp.'
  }
  if (code === 'INVALID_JSON' || code === 'INVALID_MESSAGE' || code === 'invalid_json') {
    return 'Yêu cầu không hợp lệ. Tải lại trang rồi thử lại.'
  }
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
