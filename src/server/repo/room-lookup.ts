/**
 * Repo tra cứu phòng khi vào bằng mã — I3: SQL chỉ nằm ở `server/repo/`.
 * Không INSERT/UPDATE: story 3-3 chỉ đọc + render, join thật ở story 4-1.
 */

import type { Db } from '../db/types'
import type { BoardSize } from '../../shared/types'
import { viewFor, type GameInfo, type RoomInfo, type RoomView } from './room-view'
import { loadSeriesInfo } from './series'

interface RoomRow {
  id: string
  code: string
  mode: string
  rule_set: string
  opening_rule: string
  board_size: number
  turn_seconds: number
  best_of: number
  status: string
}

interface GameRow {
  id: string
  room_id: string | null
  rule_set: string
  opening_rule: string
  board_size: number
  move_log: string
  status: string
  is_ai: boolean
  last_move_at_ms: string | null
  started_at_ms: string
  both_seated: boolean
}

function toRoomInfo(row: RoomRow): RoomInfo {
  return {
    id: row.id,
    code: row.code,
    mode: row.mode,
    ruleSet: row.rule_set,
    openingRule: row.opening_rule,
    boardSize: row.board_size as BoardSize,
    status: row.status,
    turnSeconds: row.turn_seconds,
    bestOf: row.best_of,
  }
}

function toGameInfo(row: GameRow): GameInfo {
  return {
    id: row.id,
    roomId: row.room_id,
    ruleSet: row.rule_set,
    openingRule: row.opening_rule,
    boardSize: row.board_size as BoardSize,
    moveLog: row.move_log,
    status: row.status,
    isAi: row.is_ai,
    lastMoveAtMs: row.last_move_at_ms === null ? null : Number(row.last_move_at_ms),
    startedAtMs: Number(row.started_at_ms),
    bothSeated: row.both_seated === true,
  }
}

/**
 * Tìm room theo mã. Chỉ trả các trạng thái còn có nghĩa với người vào.
 *
 * `ORDER BY` là bắt buộc, không phải trang trí: partial unique index chỉ chặn
 * mã TRÙNG khi cả hai phòng đang hoạt động, nên một mã có thể ứng với nhiều row
 * theo thời gian (phòng cũ 'finished'/'expired' + phòng mới 'waiting'). Không
 * sắp xếp thì `LIMIT 1` trả row tuỳ ý — người chơi mở link của mình lại rơi vào
 * phòng đã đóng (hoặc tệ hơn, phòng của người khác dùng lại mã đó).
 */
export async function findRoomForCode(db: Db, code: string): Promise<RoomInfo | null> {
  const { rows } = await db.query<RoomRow>(
    `SELECT id, code, mode, rule_set, opening_rule, board_size, turn_seconds, best_of, status
       FROM rooms
      WHERE code = $1 AND status IN ('waiting', 'playing', 'finished', 'expired')
      ORDER BY CASE status WHEN 'playing' THEN 0 WHEN 'waiting' THEN 1 ELSE 2 END,
               created_at DESC
      LIMIT 1`,
    [code],
  )
  const row = rows[0]
  return row === undefined ? null : toRoomInfo(row)
}

/** Lấy game gắn với phòng. Ưu tiên ván đang chơi, rồi ván gần nhất. */
export async function findGameForRoom(db: Db, roomId: string): Promise<GameInfo | null> {
  const { rows } = await db.query<GameRow>(
    `SELECT id, room_id, rule_set, opening_rule, board_size, move_log, status, is_ai,
            (EXTRACT(EPOCH FROM last_move_at) * 1000)::bigint::text AS last_move_at_ms,
            (EXTRACT(EPOCH FROM started_at) * 1000)::bigint::text AS started_at_ms,
            (black_player IS NOT NULL AND white_player IS NOT NULL) AS both_seated
       FROM games
      WHERE room_id = $1
      ORDER BY CASE WHEN status = 'playing' THEN 0 ELSE 1 END, started_at DESC
      LIMIT 1`,
    [roomId],
  )
  const row = rows[0]
  return row === undefined ? null : toGameInfo(row)
}

/** Chỉ lấy 2 slot player của ván — dùng để suy màu của người xem (4-3). */
export async function findGamePlayers(
  db: Db,
  roomId: string,
): Promise<{ readonly black: string | null; readonly white: string | null } | null> {
  const { rows } = await db.query<{
    black_player: string | null
    white_player: string | null
  }>(
    `SELECT black_player, white_player FROM games
      WHERE room_id = $1 AND status = 'playing'
      ORDER BY started_at DESC LIMIT 1`,
    [roomId],
  )
  const row = rows[0]
  return row === undefined ? null : { black: row.black_player, white: row.white_player }
}

/**
 * Ghế của ván đang chơi, tra theo `gameId` — một SELECT cho chat nhanh (WS).
 *
 * ── Vì sao không dùng `findGamePlayers(roomId)` ────────────────────────────
 * Gateway đã có `gameIds.get(code)` (gameId) sau mỗi `join`/`matched`/`move`;
 * tra thẳng theo khoá chính rẻ hơn nhiều so với `buildRoomView` (replay cả
 * `move_log`) cho từng câu chat. Kèm `is_ai` để từ chối chat trong ván AI:
 * không có người ở đầu bên kia.
 * Chỉ trả ván `status = 'playing'` — ván đã xong ⇒ `null` (caller báo GAME_OVER).
 */
export async function findGameSeatsForChat(
  db: Db,
  gameId: string,
): Promise<{
  readonly black: string | null
  readonly white: string | null
  readonly isAi: boolean
} | null> {
  const { rows } = await db.query<{
    black_player: string | null
    white_player: string | null
    is_ai: boolean
  }>(
    `SELECT black_player, white_player, is_ai FROM games
      WHERE id = $1 AND status = 'playing'`,
    [gameId],
  )
  const row = rows[0]
  return row === undefined
    ? null
    : { black: row.black_player, white: row.white_player, isAi: row.is_ai }
}

/**
 * 2 slot của ván kết thúc gần nhất — F-18 AC2: chỉ participant mới thấy nút
 * "Đấu lại".
 *
 * ── Vì sao bao gồm cả ván AI (sửa 2026-12-13) ─────────────────────────────
 * Trước đây hàm lọc `is_ai = false`, nên màn hình kết quả của ván AI không có
 * nút "Đấu lại" — người chơi solo chỉ còn "Tạo phòng mới" (form 4 lựa chọn).
 * Ván AI không có `white_player` (Trắng là máy), nên `isAi` được trả riêng để
 * trang biết đây là ván solo: nút đổi nhãn và không mở SSE chờ đối thủ.
 */
export async function findFinishedGamePlayers(
  db: Db,
  roomId: string,
): Promise<{
  readonly black: string | null
  readonly white: string | null
  readonly isAi: boolean
  /**
   * `games.end_reason` của ván đó — thường gặp: 'five' | 'draw' | 'disconnect' |
   * 'resign' | 'timeout' | null (vách 016 đã nới CHECK cho đủ các lý do).
   */
  readonly endReason: string | null
} | null> {
  const { rows } = await db.query<{
    black_player: string | null
    white_player: string | null
    is_ai: boolean
    end_reason: string | null
  }>(
    `SELECT black_player, white_player, is_ai, end_reason FROM games
      WHERE room_id = $1
        AND status IN ('black_win', 'white_win', 'draw', 'abandoned')
        AND black_player IS NOT NULL
        AND (is_ai = true OR white_player IS NOT NULL)
      ORDER BY COALESCE(ended_at, started_at) DESC, started_at DESC
      LIMIT 1`,
    [roomId],
  )
  const row = rows[0]
  return row === undefined
    ? null
    : {
        black: row.black_player,
        white: row.white_player,
        isAi: row.is_ai,
        endReason: row.end_reason,
      }
}

/**
 * Mốc nước đi cuối (epoch ms) của ván đang chơi — F-09 AC4. `null` nếu chưa ai
 * đi hoặc không có ván. SELECT-only, SSR gọi để hiện "đối thủ đã đi X giờ trước".
 */
export async function findLastMoveAtMs(db: Db, roomId: string): Promise<number | null> {
  const { rows } = await db.query<{ ms: string | null }>(
    `SELECT (EXTRACT(EPOCH FROM last_move_at) * 1000)::bigint::text AS ms
       FROM games WHERE room_id = $1 AND status = 'playing'
      ORDER BY started_at DESC LIMIT 1`,
    [roomId],
  )
  const raw = rows[0]?.ms
  return raw === null || raw === undefined ? null : Number(raw)
}

/**
 * Row phòng "hiện tại" của một mã — THỨ TỰ CHỌN LÀ HỢP ĐỒNG, không phải chi tiết.
 *
 * ── Vì sao phải có hàm này (sửa 2026-12-03) ────────────────────────────────
 * Một mã phòng có thể ứng với NHIỀU row `rooms` theo thời gian: phòng cũ
 * `finished`/`expired` (mã đã nhả) + phòng mới `waiting` dùng lại mã đó. Mọi
 * query "tra theo mã" phải chọn CÙNG một row, nếu không các màn hình sẽ nói
 * những chuyện khác nhau về cùng một link:
 *
 *   - `buildRoomView` (SSR `/r/[code]`) ← nguồn sự thật người chơi nhìn thấy
 *   - `ad-hints` (`/api/rooms/[code]/hint`) ← trước đây join thẳng `r.code=$1`
 *   - `replay` (`/replay/[code]`) ← trước đây join thẳng `r.code=$1`
 *
 * Hai chỗ sau dùng `JOIN rooms r ON r.id = g.room_id WHERE r.code = $1`, tức là
 * quét MỌI phòng từng mang mã đó. Khi mã bị dùng lại, người chơi đang xem phòng
 * MỚI có thể nhận gợi ý / replay của ván trong phòng CŨ — bàn khác, người khác.
 *
 * Thứ tự: `playing` > `waiting` > còn lại, rồi `created_at DESC` (mới nhất).
 * Khớp đúng `findRoomForCode`, để mọi màn hình cùng chỉ vào một row.
 */
export async function currentRoomIdForCode(db: Db, code: string): Promise<string | null> {
  const { rows } = await db.query<{ id: string }>(
    `SELECT id
       FROM rooms
      WHERE code = $1 AND status IN ('waiting', 'playing', 'finished', 'expired')
      ORDER BY CASE status WHEN 'playing' THEN 0 WHEN 'waiting' THEN 1 ELSE 2 END,
               created_at DESC
      LIMIT 1`,
    [code],
  )
  return rows[0]?.id ?? null
}

/**
 * Row phòng kèm ván mới nhất — một roundtrip thay vì `findRoomForCode` rồi
 * `findGameForRoom` tuần tự (tối ưu 2026-12-18).
 *
 * `ORDER BY` phải khớp `findRoomForCode` (playing > waiting > còn lại, rồi mới
 * nhất) và `findGameForRoom` (đang chơi trước, rồi `started_at DESC`). LATERAL
 * chỉ lấy tối đa 1 ván / 1 phòng nên kết quả y hệt hai query tách rời.
 */
interface RoomWithGameRow extends RoomRow {
  game_id: string | null
  game_room_id: string | null
  game_rule_set: string | null
  game_opening_rule: string | null
  game_board_size: number | null
  game_move_log: string | null
  game_status: string | null
  game_is_ai: boolean | null
  game_last_move_at_ms: string | null
  game_started_at_ms: string | null
  game_both_seated: boolean | null
}

/** Resolves view đầy đủ cho route SSR. Không ghi DB. */
export async function buildRoomView(db: Db, code: string): Promise<RoomView> {
  const { rows } = await db.query<RoomWithGameRow>(
    `SELECT r.id, r.code, r.mode, r.rule_set, r.opening_rule, r.board_size,
            r.turn_seconds, r.best_of, r.status,
            g.id AS game_id, g.room_id AS game_room_id, g.rule_set AS game_rule_set,
            g.opening_rule AS game_opening_rule, g.board_size AS game_board_size,
            g.move_log AS game_move_log, g.status AS game_status, g.is_ai AS game_is_ai,
            g.last_move_at_ms AS game_last_move_at_ms,
            g.started_at_ms AS game_started_at_ms,
            g.both_seated AS game_both_seated
       FROM rooms r
       LEFT JOIN LATERAL (
         SELECT id, room_id, rule_set, opening_rule, board_size, move_log, status, is_ai,
                (EXTRACT(EPOCH FROM last_move_at) * 1000)::bigint::text AS last_move_at_ms,
                (EXTRACT(EPOCH FROM started_at) * 1000)::bigint::text AS started_at_ms,
                (black_player IS NOT NULL AND white_player IS NOT NULL) AS both_seated
           FROM games
          WHERE room_id = r.id
          ORDER BY CASE WHEN status = 'playing' THEN 0 ELSE 1 END, started_at DESC
          LIMIT 1
       ) g ON true
      WHERE r.code = $1 AND r.status IN ('waiting', 'playing', 'finished', 'expired')
      ORDER BY CASE r.status WHEN 'playing' THEN 0 WHEN 'waiting' THEN 1 ELSE 2 END,
               r.created_at DESC
      LIMIT 1`,
    [code],
  )
  const row = rows[0]
  if (row === undefined) return { kind: 'not_found' }
  const room = toRoomInfo(row)
  const game: GameInfo | null =
    row.game_id === null
      ? null
      : {
          id: row.game_id,
          roomId: row.game_room_id!,
          ruleSet: row.game_rule_set!,
          openingRule: row.game_opening_rule!,
          boardSize: row.game_board_size as BoardSize,
          moveLog: row.game_move_log!,
          status: row.game_status!,
          isAi: row.game_is_ai === true,
          lastMoveAtMs:
            row.game_last_move_at_ms === null ? null : Number(row.game_last_move_at_ms),
          startedAtMs:
            row.game_started_at_ms === null ? null : Number(row.game_started_at_ms),
          bothSeated: row.game_both_seated === true,
        }
  // Đấu loạt: chỉ query thêm khi phòng thực sự là Bo3/Bo5 (ván đơn giữ nguyên
  // 1 roundtrip như trước).
  const series = room.bestOf > 1 ? await loadSeriesInfo(db, room.id, room.bestOf) : null
  return viewFor(room, game, Date.now(), series)
}
