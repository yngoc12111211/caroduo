/**
 * Chuyển `RoomView` (dùng nội bộ server) sang dạng AN TOÀN để gửi ra client.
 *
 * ── Vì sao phải có lớp này (sửa 2026-12-04) ────────────────────────────────
 * `sendJson(socket, { type: 'snapshot', view })` gửi nguyên struct nội bộ. Mà
 * `RoomView` mang `room.id` — UUID của phòng. Đo bằng `scripts/probe-snapshot-uuid.mjs`
 * trên stack thật: mọi khung `snapshot` đều chứa
 *
 *     "room":{"id":"b79ec750-7cf6-43c2-a3c5-dee12280d23d",...}
 *
 * tức là rò `roomId` (UUID phòng) ra trình duyệt — vi phạm bất biến của dự án
 * ("`roomId` bị cấm, `gameId` được phép"). Trước bản sửa này, `POST /api/rooms`
 * đã được bỏ `roomId`, nhưng đường WS thì bị bỏ sót: hai hợp đồng nói hai kiểu.
 *
 * ── Tại sao LỌC ở biên, không bỏ cột khỏi `RoomInfo` ──────────────────────
 * Server cần `room.id` để tra `findPlayingGameForRoom`, `findGamePlayers`,
 * `findLastMoveAtMs`… (xem `gateway.ts`, `moves/route.ts`, `state/route.ts`).
 * Bỏ khỏi struct nội bộ sẽ phải nhét `id` vào chỗ khác — dễ sinh lỗi hơn.
 * Lọc đúng MỘT chỗ ở biên gửi đi là cách chắc chắn nhất: thêm trường nội bộ
 * vào `RoomInfo` sau này cũng không tự động lọt ra client, vì danh sách trường
 * gửi đi được liệt kê TƯỜNG MINH bên dưới.
 *
 * ── Hệ quả nếu ai đó "tiện tay" spread `view` trở lại ─────────────────────
 * `tests/unit/wire-view.test.ts` khoá hành vi này, gồm cả trường hợp `RoomInfo`
 * có thêm `id` — nên một `{ ...view.room }` sẽ làm test đỏ ngay.
 */

import type { RoomView } from '../repo/room-view'
import type { GameState } from '../../shared/types'
import type { SeriesInfo } from '../../shared/series'

/** `RoomInfo` đã bỏ UUID — chỉ còn thứ client thực sự cần để vẽ bàn. */
export interface WireRoomInfo {
  readonly code: string
  readonly mode: string
  readonly ruleSet: string
  readonly openingRule: string
  readonly boardSize: number
  readonly status: string
  /** `rooms.turn_seconds` — 0 = tắt; chỉ realtime PvP mới > 0. */
  readonly turnSeconds: number
  /** `rooms.best_of` — 1 = ván đơn, 3 = Bo3, 5 = Bo5. */
  readonly bestOf: number
}

export type WireRoomView =
  | { readonly kind: 'waiting'; readonly room: WireRoomInfo }
  | {
      readonly kind: 'playing'
      readonly room: WireRoomInfo
      readonly state: GameState
      /** `games.is_ai` — xem `RoomView` trong `repo/room-view.ts`. */
      readonly isAi: boolean
      /** Hạn lượt (epoch ms server) — `null` khi không có đồng hồ. */
      readonly turnDeadlineMs: number | null
      /** Thời gian còn lại của lượt (ms) tại lúc gửi — client đếm từ đây. */
      readonly turnRemainingMs: number | null
      /** Trạng thái đấu loạt (`null` khi ván đơn / ván AI). */
      readonly series: SeriesInfo | null
    }
  | {
      readonly kind: 'finished'
      readonly room: WireRoomInfo
      readonly state?: GameState
      readonly gameStatus?: string
      /** Trạng thái đấu loạt tại ván vừa xong. */
      readonly series: SeriesInfo | null
    }
  | { readonly kind: 'not_found' }
  | { readonly kind: 'expired' }
  | { readonly kind: 'unsupported_rule'; readonly room: WireRoomInfo }
  | { readonly kind: 'corrupt_log'; readonly room: WireRoomInfo }

/**
 * Liệt kê TƯỜNG MINH từng trường. Cố ý KHÔNG dùng `{ ...room, id: undefined }`:
 * spread sẽ tự mang theo mọi cột thêm vào `RoomInfo` về sau (kể cả cột nhạy
 * cảm), còn danh sách tường minh thì không.
 */
function toWireRoom(room: {
  readonly code: string
  readonly mode: string
  readonly ruleSet: string
  readonly openingRule: string
  readonly boardSize: number
  readonly status: string
  readonly turnSeconds: number
  readonly bestOf: number
}): WireRoomInfo {
  return {
    code: room.code,
    mode: room.mode,
    ruleSet: room.ruleSet,
    openingRule: room.openingRule,
    boardSize: room.boardSize,
    status: room.status,
    turnSeconds: room.turnSeconds,
    bestOf: room.bestOf,
  }
}

export function toWireView(view: RoomView): WireRoomView {
  switch (view.kind) {
    case 'not_found':
      return { kind: 'not_found' }
    case 'expired':
      return { kind: 'expired' }
    case 'waiting':
      return { kind: 'waiting', room: toWireRoom(view.room) }
    case 'playing':
      return {
        kind: 'playing',
        room: toWireRoom(view.room),
        state: view.state,
        isAi: view.isAi,
        turnDeadlineMs: view.turnDeadlineMs,
        turnRemainingMs: view.turnRemainingMs,
        series: view.series,
      }
    case 'finished':
      return {
        kind: 'finished',
        room: toWireRoom(view.room),
        ...(view.state === undefined ? {} : { state: view.state }),
        ...(view.gameStatus === undefined ? {} : { gameStatus: view.gameStatus }),
        series: view.series,
      }
    case 'unsupported_rule':
      return { kind: 'unsupported_rule', room: toWireRoom(view.room) }
    case 'corrupt_log':
      return { kind: 'corrupt_log', room: toWireRoom(view.room) }
  }
}
