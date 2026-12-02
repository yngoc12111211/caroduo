/**
 * Phòng đánh theo lượt (correspondence) — story 5-4. SQL CHỈ ở đây (I3).
 *
 * ── Khác PvP realtime ───────────────────────────────────────────────────
 * Ở chế độ này người chơi KHÔNG cần online cùng lúc: nước đi được ghi qua
 * REST (`POST /api/rooms/[code]/moves`) dùng chung `commitMove` của 4-2.
 * Gateway WS KHÔNG đụng ván correspondence (không markDisconnected, không
 * sweep khi rớt socket) — đóng tab là hành vi bình thường ở đây.
 *
 * ── Khi nào tạo `games` ─────────────────────────────────────────────────
 * `POST /api/rooms` chỉ tạo `rooms` (status waiting, chưa có slot). Game được
 * tạo khi người thứ 2 vào phòng (D1) — transaction + `WHERE status='waiting'`
 * để hai người join cùng lúc chỉ một người tạo, không trùng ván.
 *
 * ── 2026-11-29 ──────────────────────────────────────────────────────────
 * Logic nhận ghế đã chuyển sang `room-seat.ts` để dùng chung cho CẢ hai chế
 * độ (realtime + correspondence). File này giữ API cũ cho các test/story 5-x.
 */

import type { Db } from '../db/types'
import { joinRoomSeat, type PrivateRoomMode } from './room-seat'

export interface CorrespondenceGame {
  readonly gameId: string
  readonly code: string
  readonly blackPlayer: string | null
  readonly whitePlayer: string | null
  readonly status: string
  readonly lastMoveAtMs: number | null
  readonly created: boolean
}

export interface JoinCorrespondenceInput {
  readonly code: string
  readonly playerId: string
  /** Injectable màu của người join (F-10 AC4 pattern) — `true` ⇒ joiner là Đen. */
  readonly joinerIsBlack?: boolean | (() => boolean)
}

/**
 * Vào phòng correspondence. Trả game (mới tạo hoặc có sẵn) hoặc `null` nếu
 * phòng không tồn tại / không phải chế độ này / đã đóng.
 *
 * Không gán spectator vào slot — nếu đã có game mà `playerId` không phải 2
 * người trong ván, vẫn trả game để họ xem (role do caller suy từ màu).
 */
export async function joinCorrespondenceGame(
  db: Db,
  input: JoinCorrespondenceInput,
): Promise<CorrespondenceGame | null> {
  return joinRoomSeat(db, { ...input, mode: 'correspondence' })
}

/**
 * Kiểm tra một người có phải player trong ván correspondence không — REST route
 * dùng để chặn spectator gọi move (dù `commitMove` cũng đã kiểm NOT_A_PLAYER).
 *
 * ── Thứ tự chọn phòng phải KHỚP `findRoomForCode` ─────────────────────────
 * Hàm này quyết định "route này có phục vụ mã đó không", còn `buildRoomView` mới
 * là bên đọc ra phòng cụ thể. Nếu hai bên chọn KHÁC row thì route sẽ ghi nước đi
 * vào một ván mà người dùng không nhìn thấy.
 *
 * Tình huống thật (2026-12-03): mã phòng được nhả khi phòng cũ `finished`, nên
 * phòng MỚI (realtime, `waiting`) có thể dùng lại đúng mã đó. Bản trước chỉ lọc
 * `mode='correspondence'` không xét trạng thái ⇒ trả `true` nhờ phòng correspondence
 * CŨ, trong khi `buildRoomView` trả phòng realtime MỚI ⇒ REST `/moves` ghi được
 * nước vào ván realtime đang chơi của người khác.
 */
export async function isCorrespondenceRoom(db: Db, code: string): Promise<boolean> {
  const { rows } = await db.query<{ mode: string }>(
    `SELECT mode FROM rooms
      WHERE code = $1
        AND status IN ('waiting', 'playing', 'finished', 'expired')
      ORDER BY CASE status WHEN 'playing' THEN 0 WHEN 'waiting' THEN 1 ELSE 2 END,
               created_at DESC
      LIMIT 1`,
    [code],
  )
  return rows[0]?.mode === 'correspondence'
}

/** Chỉ đọc mode của phòng — route `/seat` dùng để chọn repo path đúng. */
export async function findRoomMode(db: Db, code: string): Promise<PrivateRoomMode | null> {
  const { rows } = await db.query<{ mode: string }>(
    `SELECT mode FROM rooms
      WHERE code = $1 AND status IN ('waiting', 'playing')
      ORDER BY created_at DESC
      LIMIT 1`,
    [code],
  )
  const mode = rows[0]?.mode
  return mode === 'realtime' || mode === 'correspondence' ? mode : null
}
