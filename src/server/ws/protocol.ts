/**
 * Protocol WebSocket — story 4-1 → 4-2 (move handler).
 *
 * Mọi message là JSON có `type`. Parser thuần để test không cần socket (I1/I2).
 * Client KHÔNG được gửi `playerId` — server lấy từ cookie HMAC ở handshake (D1).
 * Client gửi `move {col,row,expectedMoveCount}` TỌA ĐỘ 0-based (4-2 D2).
 */

import { isQuickChatId } from '../../shared/quick-chat'
import type { MoveErrorCode } from '../repo/moves'
import type { WireRoomView } from './wire-view'

export type ClientMessage =
  | { readonly type: 'ping' }
  | { readonly type: 'join'; readonly code: string }
  | { readonly type: 'leave' }
  | {
      readonly type: 'move'
      readonly col: number
      readonly row: number
      readonly expectedMoveCount: number
    }
  | {
      readonly type: 'match'
      readonly ruleSet: 'vn' | 'freestyle' | 'standard'
      readonly boardSize: 15 | 19
    }
  | { readonly type: 'match_cancel' }
  | {
      readonly type: 'play_ai'
      readonly ruleSet: 'vn' | 'freestyle' | 'standard'
      readonly boardSize: 15 | 19
    }
  | { readonly type: 'claim_win' }
  | { readonly type: 'resign' }
  /**
   * Chat nhanh — chỉ `id` thuộc `QUICK_CHAT_MESSAGES` (shared/quick-chat.ts).
   * KHÔNG có ô chữ tự do: server không bao giờ nhận/ chuyển tiếp văn bản.
   */
  | { readonly type: 'chat'; readonly id: string }

export type ServerMessage =
  | { readonly type: 'pong'; readonly ts: number }
  | { readonly type: 'snapshot'; readonly code: string; readonly view: WireRoomView }
  | { readonly type: 'peer_joined'; readonly count: number }
  | { readonly type: 'peer_left'; readonly count: number }
  | {
      readonly type: 'move'
      readonly code: string
      readonly col: number
      readonly row: number
      readonly player: 'black' | 'white'
      readonly moveNumber: number
      readonly outcome: 'win' | 'draw' | 'continue'
    }
  | {
      readonly type: 'game_over'
      readonly code: string
      readonly winner: 'black' | 'white' | 'draw'
      readonly reason: string
    }
  | { readonly type: 'match_queued'; readonly position: number }
  | { readonly type: 'matched'; readonly code: string; readonly color: 'black' | 'white' }
  | { readonly type: 'match_timeout' }
  | { readonly type: 'match_cancelled' }
  | { readonly type: 'ai_thinking' }
  | { readonly type: 'peer_disconnected'; readonly graceMs: number }
  /**
   * Chat nhanh đã được server xác nhận người gửi là người chơi trong ván.
   * Chỉ `id` dựng sẵn + MÀU quân — không playerId, không roomId.
   */
  | {
      readonly type: 'chat'
      readonly code: string
      readonly id: string
      readonly player: 'black' | 'white'
    }
  | {
      readonly type: 'error'
      readonly code: ErrorCode
      readonly message: string
      readonly reason?: string
    }

export type ErrorCode =
  | 'INVALID_JSON'
  | 'INVALID_MESSAGE'
  | 'ROOM_NOT_FOUND'
  | 'NOT_IN_ROOM'
  | 'NOT_AUTHENTICATED'
  | 'MOVE_RATE_LIMITED'
  | 'ROOM_RATE_LIMITED'
  | 'CHAT_RATE_LIMITED'
  /**
   * Người chơi đã bấm "Xóa dữ liệu của tôi" nhưng vẫn dùng cookie cũ. Client
   * phải tải lại trang để middleware cấp mã mới; không có dữ liệu nào được ghi.
   */
  | 'PLAYER_DELETED'
  | 'GAME_NOT_STARTED'
  | 'CLAIM_TOO_EARLY'
  | 'CLAIM_REJECTED'
  | MoveErrorCode

const ROOM_CODE = /^[0-9]{6}$/

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

export function parseClientMessage(raw: string): ParseResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, code: 'INVALID_JSON', message: 'Payload không phải JSON hợp lệ.' }
  }
  if (typeof parsed !== 'object' || parsed === null) {
    return { ok: false, code: 'INVALID_MESSAGE', message: 'Message phải là object.' }
  }

  const type = (parsed as { type?: unknown }).type
  if (type === 'ping') return { ok: true, message: { type: 'ping' } }
  if (type === 'leave') return { ok: true, message: { type: 'leave' } }
  if (type === 'join') {
    const code = (parsed as { code?: unknown }).code
    if (typeof code !== 'string' || !ROOM_CODE.test(code)) {
      return { ok: false, code: 'INVALID_MESSAGE', message: 'Mã phòng phải là 6 chữ số.' }
    }
    return { ok: true, message: { type: 'join', code } }
  }
  if (type === 'match_cancel') return { ok: true, message: { type: 'match_cancel' } }
  if (type === 'claim_win') return { ok: true, message: { type: 'claim_win' } }
  if (type === 'resign') return { ok: true, message: { type: 'resign' } }
  if (type === 'chat') {
    const id = (parsed as { id?: unknown }).id
    if (!isQuickChatId(id)) {
      return { ok: false, code: 'INVALID_MESSAGE', message: 'Câu chat không có trong danh sách.' }
    }
    return { ok: true, message: { type: 'chat', id } }
  }
  if (type === 'play_ai' || type === 'match') {
    const obj = parsed as { ruleSet?: unknown; boardSize?: unknown }
    if (
      (obj.ruleSet !== 'vn' && obj.ruleSet !== 'freestyle' && obj.ruleSet !== 'standard') ||
      (obj.boardSize !== 15 && obj.boardSize !== 19)
    ) {
      return {
        ok: false,
        code: 'INVALID_MESSAGE',
        message: 'Luật hoặc kích thước bàn không hợp lệ.',
      }
    }
    return {
      ok: true,
      message: { type, ruleSet: obj.ruleSet, boardSize: obj.boardSize },
    }
  }
  if (type === 'move') {
    const obj = parsed as { col?: unknown; row?: unknown; expectedMoveCount?: unknown }
    if (
      !isNonNegativeInt(obj.col) ||
      !isNonNegativeInt(obj.row) ||
      !isNonNegativeInt(obj.expectedMoveCount)
    ) {
      return {
        ok: false,
        code: 'INVALID_MESSAGE',
        message: 'Nước đi phải có col/row/expectedMoveCount là số nguyên không âm.',
      }
    }
    return {
      ok: true,
      message: {
        type: 'move',
        col: obj.col,
        row: obj.row,
        expectedMoveCount: obj.expectedMoveCount,
      },
    }
  }
  return { ok: false, code: 'INVALID_MESSAGE', message: 'Loại message không được hỗ trợ.' }
}

export type ParseResult =
  | { readonly ok: true; readonly message: ClientMessage }
  | { readonly ok: false; readonly code: ErrorCode; readonly message: string }

export function sendJson(socket: { readyState: number; send(data: string): void }, payload: ServerMessage): void {
  // readyState 1 = OPEN — bỏ qua nếu socket đang đóng, tránh throw (1-1).
  if (socket.readyState === 1) socket.send(JSON.stringify(payload))
}
