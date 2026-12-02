/**
 * Repo tra cứu phòng khi vào bằng mã — I3: SQL chỉ nằm ở `server/repo/`.
 * Không INSERT/UPDATE: story 3-3 chỉ đọc + render, join thật ở story 4-1.
 */

import type { Db } from '../db/types'
import type { BoardSize } from '../../shared/types'
import { viewFor, type GameInfo, type RoomInfo, type RoomView } from './room-view'

interface RoomRow {
  id: string
  code: string
  mode: string
  rule_set: string
  opening_rule: string
  board_size: number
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
    `SELECT id, code, mode, rule_set, opening_rule, board_size, status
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
    `SELECT id, room_id, rule_set, opening_rule, board_size, move_log, status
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
 * 2 slot của ván kết thúc gần nhất — F-18 AC2: chỉ participant mới thấy nút
 * "Đấu lại". SELECT-only, trả `null` nếu không có ván PvP đã kết thúc.
 */
export async function findFinishedGamePlayers(
  db: Db,
  roomId: string,
): Promise<{ readonly black: string | null; readonly white: string | null } | null> {
  const { rows } = await db.query<{
    black_player: string | null
    white_player: string | null
  }>(
    `SELECT black_player, white_player FROM games
      WHERE room_id = $1 AND is_ai = false
        AND status IN ('black_win', 'white_win', 'draw', 'abandoned')
        AND black_player IS NOT NULL AND white_player IS NOT NULL
      ORDER BY COALESCE(ended_at, started_at) DESC, started_at DESC
      LIMIT 1`,
    [roomId],
  )
  const row = rows[0]
  return row === undefined ? null : { black: row.black_player, white: row.white_player }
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

/** Resolves view đầy đủ cho route SSR. Không ghi DB. */
export async function buildRoomView(db: Db, code: string): Promise<RoomView> {
  const room = await findRoomForCode(db, code)
  if (room === null) return { kind: 'not_found' }
  const game = await findGameForRoom(db, room.id)
  return viewFor(room, game)
}
