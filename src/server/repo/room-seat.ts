/**
 * Nhận ghế vào phòng riêng — dùng cho CẢ HAI chế độ `realtime` và
 * `correspondence`. SQL CHỈ ở đây (I3).
 *
 * ── Lỗ hổng phát hiện qua E2E thật (2026-11-29) ────────────────────────────
 * Trước đây chỉ `joinCorrespondenceGame` tạo `games`: phòng `realtime` tạo
 * bằng link (`/new-room` → "Đánh ngay") KHÔNG CÓ ĐƯỜNG NÀO tạo ván. Gateway
 * 4-1 D5 cố tình chỉ SELECT; matchmaking/AI tạo phòng của riêng chúng.
 * Hệ quả: hai người bạn mở cùng 1 link vẫn mãi thấy "Đang chờ đối thủ…".
 * Giờ `/seat` là write duy nhất cho phòng riêng, bất kể chế độ.
 *
 * ── Nguyên tắc ──────────────────────────────────────────────────────────────
 * - Chỉ người thứ 2 (không phải creator) tạo ván. Creator đã có sẵn 1 slot
 *   trong `rooms.created_by`.
 * - `UPDATE ... WHERE status='waiting' AND NOT EXISTS(game)` là khoá chặn
 *   double-join: hai người vào cùng lúc chỉ một người tạo được ván.
 * - Join lại (refresh trang) trả CÙNG gameId, không tạo ván thứ 2.
 * - Game AI (`is_ai=true`) KHÔNG bao giờ nhận thêm player người.
 */

import type { Db } from '../db/types'
import { ensurePlayer } from './players'

export type PrivateRoomMode = 'realtime' | 'correspondence'

export interface RoomSeatGame {
  readonly gameId: string
  readonly code: string
  readonly blackPlayer: string | null
  readonly whitePlayer: string | null
  readonly status: string
  readonly lastMoveAtMs: number | null
  readonly created: boolean
}

export interface JoinRoomSeatInput {
  readonly code: string
  readonly playerId: string
  /** Chế độ của phòng — route lấy từ DB, KHÔNG tin client. */
  readonly mode: PrivateRoomMode
  /** Injectable màu của người join (F-10 AC4 pattern) — `true` ⇒ joiner là Đen. */
  readonly joinerIsBlack?: boolean | (() => boolean)
}

interface GameRow {
  id: string
  black_player: string | null
  white_player: string | null
  status: string
  is_ai: boolean
  last_move_at_ms: string | bigint | null
}

const GAME_SELECT = `
  SELECT id, black_player, white_player, status, is_ai,
         (EXTRACT(EPOCH FROM last_move_at) * 1000)::bigint AS last_move_at_ms
    FROM games
   WHERE room_id = $1
   ORDER BY CASE WHEN status = 'playing' THEN 0 ELSE 1 END, started_at DESC
   LIMIT 1`

function toSeatGame(row: GameRow, code: string): RoomSeatGame {
  return {
    gameId: row.id,
    code,
    blackPlayer: row.black_player,
    whitePlayer: row.white_player,
    status: row.status,
    lastMoveAtMs: row.last_move_at_ms === null ? null : Number(row.last_move_at_ms),
    created: false,
  }
}

async function readGame(db: Db, roomId: string): Promise<GameRow | null> {
  const { rows } = await db.query<GameRow>(GAME_SELECT, [roomId])
  return rows[0] ?? null
}

export interface SeatAvailability {
  /** Người xem có thể nhận ghế (phòng chờ HOẶC ván còn slot trống). */
  readonly canSeat: boolean
  /** Ván đang có đúng 1 slot trống — người trong ván đang chờ đối thủ. */
  readonly openSlot: boolean
}

interface SeatRoomRow {
  game_id: string | null
  black_player: string | null
  white_player: string | null
  game_status: string | null
  is_ai: boolean | null
}

/**
 * SSR dùng để quyết định có render nút tự nhận ghế hay không. SELECT-only.
 * `viewerId` là UUID ĐÃ VERIFY từ cookie — không tin header do client gửi.
 * Không có cookie (crawler OG) ⇒ `viewerId=null`, không tự chiếm ghế (crawler
 * cũng không chạy JS).
 *
 * ── Một query thay vì hai (tối ưu 2026-12-18) ──────────────────────────────
 * Trước đây query `rooms` rồi mới `readGame(room.id)` tuần tự (2 roundtrip mọi
 * lần SSR `/r/[code]`). Gộp bằng `LEFT JOIN LATERAL` với ĐÚNG thứ tự chọn phòng
 * (`created_at DESC` — mã phòng tái dùng sau khi phòng cũ đóng) và chọn ván
 * (`status='playing'` trước, rồi `started_at DESC`) như `readGame`.
 * `game_id IS NULL` phân biệt "phòng chưa có ván" với `games.id` (không bao giờ
 * NULL) — `black_player`/`white_player` được phép NULL.
 */
export async function seatAvailability(
  db: Db,
  code: string,
  viewerId: string | null,
): Promise<SeatAvailability> {
  const { rows } = await db.query<SeatRoomRow>(
    `SELECT g.id AS game_id, g.black_player, g.white_player,
            g.status AS game_status, g.is_ai
       FROM rooms r
       LEFT JOIN LATERAL (
         SELECT id, black_player, white_player, status, is_ai
           FROM games
          WHERE room_id = r.id
          ORDER BY CASE WHEN status = 'playing' THEN 0 ELSE 1 END, started_at DESC
          LIMIT 1
       ) g ON true
      WHERE r.code = $1 AND r.status IN ('waiting', 'playing')
      ORDER BY r.created_at DESC
      LIMIT 1`,
    [code],
  )
  const row = rows[0]
  if (row === undefined) return { canSeat: false, openSlot: false }
  if (row.game_id === null) return { canSeat: true, openSlot: false }
  if (row.is_ai === true || row.game_status !== 'playing') {
    return { canSeat: false, openSlot: false }
  }

  const openSlot = row.black_player === null || row.white_player === null
  if (!openSlot) return { canSeat: false, openSlot: false }

  const inGame =
    viewerId !== null &&
    (row.black_player === viewerId || row.white_player === viewerId)
  // Người đã trong ván thì chỉ chờ, không tự nhảy vào slot còn trống.
  return { canSeat: !inGame, openSlot: true }
}

/**
 * Chính người đang vào là một trong 2 slot ⇒ trả game có sẵn. Còn slot trống
 * (ván thiếu người) ⇒ người vào sau lấp slot đó thay vì tạo ván mới.
 * `WHERE white_player IS NULL` + RETURNING chặn race giữa 2 người cùng lấp.
 *
 * Lấp slot trống ⇒ đặt lại `started_at = now()`: ván chỉ THỰC SỰ bắt đầu khi
 * đủ 2 người. Không đặt lại thì phòng riêng bật đồng hồ lượt mở ra đợi bạn
 * 30 giây, bạn vừa vào là `COALESCE(last_move_at, started_at) + turn_seconds`
 * đã quá hạn ⇒ sweep xử thua oan người tạo trước khi ai đi nước nào.
 *
 * ── Sửa comment 2026-12-07 ─────────────────────────────────────────────────
 * Bản cũ ghi "creator đã anonymize (`created_by IS NULL`)" — SAI: `anonymizePlayer`
 * chỉ set `players.deleted_at`, KHÔNG đụng `rooms.created_by`, nên nhánh
 * `creator === null` trong `joinRoomSeat` chỉ đúng khi FK `ON DELETE SET NULL`
 * kích hoạt (tức là xoá cứng player) — điều dự án không bao giờ làm.
 */
async function claimEmptySlot(
  db: Db,
  row: GameRow,
  code: string,
  playerId: string,
): Promise<RoomSeatGame | null> {
  if (row.is_ai || row.status !== 'playing') return null
  if (row.black_player === playerId || row.white_player === playerId) {
    return toSeatGame(row, code)
  }
  // FK games_*_player_fkey: middleware chỉ sinh UUID + cookie, KHÔNG tạo row
  // players (lazy create). Phải ensurePlayer TRƯỚC UPDATE mới không vi phạm FK.
  await ensurePlayer(db, playerId)
  if (row.white_player === null) {
    const updated = await db.query<GameRow>(
      `UPDATE games SET white_player = $2, started_at = now()
        WHERE id = $1 AND white_player IS NULL AND is_ai = false
        RETURNING id, black_player, white_player, status, is_ai,
                  (EXTRACT(EPOCH FROM last_move_at) * 1000)::bigint AS last_move_at_ms`,
      [row.id, playerId],
    )
    const fresh = updated.rows[0]
    if (fresh !== undefined) return toSeatGame(fresh, code)
  }
  if (row.black_player === null) {
    const updated = await db.query<GameRow>(
      `UPDATE games SET black_player = $2, started_at = now()
        WHERE id = $1 AND black_player IS NULL AND is_ai = false
        RETURNING id, black_player, white_player, status, is_ai,
                  (EXTRACT(EPOCH FROM last_move_at) * 1000)::bigint AS last_move_at_ms`,
      [row.id, playerId],
    )
    const fresh = updated.rows[0]
    if (fresh !== undefined) return toSeatGame(fresh, code)
  }
  return toSeatGame(row, code)
}

/**
 * Vào phòng riêng. Trả game (mới tạo / có sẵn / vừa lấp slot) hoặc `null` nếu
 * phòng sai chế độ, đã đóng, hoặc không còn ghế.
 *
 * Không gán spectator vào slot: nếu đã có game mà `playerId` không phải 2
 * người trong ván, vẫn trả game để họ xem (màu do caller suy từ slot).
 */
export async function joinRoomSeat(
  db: Db,
  input: JoinRoomSeatInput,
): Promise<RoomSeatGame | null> {
  const { rows: rooms } = await db.query<{
    id: string
    code: string
    mode: string
    status: string
    created_by: string | null
  }>(
    `SELECT id, code, mode, status, created_by FROM rooms
      WHERE code = $1 AND mode = $2 AND status IN ('waiting', 'playing')
      ORDER BY created_at DESC
      LIMIT 1`,
    [input.code, input.mode],
  )
  const room = rooms[0]
  if (room === undefined) return null

  const existingRow = await readGame(db, room.id)
  if (existingRow !== null) return claimEmptySlot(db, existingRow, room.code, input.playerId)

  const colorFn = input.joinerIsBlack
  const joinerIsBlack = typeof colorFn === 'function' ? colorFn() : colorFn === true
  const creator = room.created_by

  // Creator chưa có (FK ON DELETE SET NULL) / chính là người đang vào ⇒ để slot
  // còn lại trống cho người bạn mở link sau. Không gán cùng 1 ID vào 2 slot.
  // Lưu ý: "đã anonymize" KHÔNG làm `created_by` thành NULL — anonymize chỉ set
  // `players.deleted_at` (xem `room-seat.ts` / `players.ts`).
  let black: string
  let white: string | null
  if (creator === null || creator === input.playerId) {
    black = creator ?? input.playerId
    white = null
  } else if (joinerIsBlack) {
    black = input.playerId
    white = creator
  } else {
    black = creator
    white = input.playerId
  }

  return db.transaction(async (tx) => {
    const claimed = await tx.query<{ id: string }>(
      `UPDATE rooms SET status = 'playing'
        WHERE id = $1 AND status = 'waiting'
          AND NOT EXISTS (SELECT 1 FROM games WHERE room_id = $1)
        RETURNING id`,
      [room.id],
    )
    if (claimed.rows.length === 0) {
      const raced = await readGame(tx, room.id)
      if (raced === null) return null
      return claimEmptySlot(tx, raced, room.code, input.playerId)
    }

    // KHÔNG `ensurePlayer(tx, creator)`: `rooms.created_by` có FK tới players và
    // dự án không bao giờ xoá cứng player, nên row của creator CHẮC CHẮN tồn tại
    // (anonymize chỉ set `deleted_at`, `ON DELETE SET NULL` không kích hoạt).
    // Gọi ensurePlayer ở đây sẽ ném `PlayerDeletedError` khi creator đã "Xóa dữ
    // liệu của tôi" — chặn oan người thứ ba vào phòng mà họ không liên quan.
    await ensurePlayer(tx, input.playerId)
    const inserted = await tx.query<{ id: string }>(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                          board_size, status, started_at, is_ai)
       SELECT $1, $2, $3, rule_set, opening_rule, board_size, 'playing', now(), false
         FROM rooms WHERE id = $1
       RETURNING id`,
      [room.id, black, white],
    )
    const gameId = inserted.rows[0]?.id
    if (gameId === undefined) throw new Error('joinRoomSeat: INSERT game trả về 0 row')

    return {
      gameId,
      code: room.code,
      blackPlayer: black,
      whitePlayer: white,
      status: 'playing',
      lastMoveAtMs: null,
      created: true,
    }
  })
}
