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
 */

import type { Db } from '../db/types'
import { ensurePlayer } from './players'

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

interface GameRow {
  id: string
  black_player: string | null
  white_player: string | null
  status: string
  last_move_at_ms: number | null
}

const GAME_SELECT = `
  SELECT id, black_player, white_player, status,
         (EXTRACT(EPOCH FROM last_move_at) * 1000)::bigint AS last_move_at_ms
    FROM games
   WHERE room_id = $1
   ORDER BY CASE WHEN status = 'playing' THEN 0 ELSE 1 END, started_at DESC
   LIMIT 1`

async function readGame(db: Db, roomId: string): Promise<CorrespondenceGame | null> {
  const { rows } = await db.query<GameRow>(GAME_SELECT, [roomId])
  const row = rows[0]
  if (row === undefined) return null
  return {
    gameId: row.id,
    code: '',
    blackPlayer: row.black_player,
    whitePlayer: row.white_player,
    status: row.status,
    lastMoveAtMs: row.last_move_at_ms === null ? null : Number(row.last_move_at_ms),
    created: false,
  }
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
  const { rows: rooms } = await db.query<{
    id: string
    code: string
    mode: string
    status: string
    created_by: string | null
  }>(
    `SELECT id, code, mode, status, created_by FROM rooms
      WHERE code = $1 AND mode = 'correspondence' AND status IN ('waiting', 'playing')
      LIMIT 1`,
    [input.code],
  )
  const room = rooms[0]
  if (room === undefined) return null

  const existing = await readGame(db, room.id)
  if (existing !== null) return { ...existing, code: room.code }

  // Chưa có game — transaction + UPDATE ... WHERE status='waiting' chặn double.
  const colorFn = input.joinerIsBlack
  const joinerIsBlack = typeof colorFn === 'function' ? colorFn() : colorFn === true
  const creator = room.created_by ?? input.playerId
  const black = joinerIsBlack ? input.playerId : creator
  const white = joinerIsBlack ? creator : input.playerId

  return db.transaction(async (tx) => {
    // Khoá hàng phòng bằng UPDATE có điều kiện. Nếu 2 request cùng thấy chưa có
    // game, chỉ 1 UPDATE thành công; bên kia trả null rồi đọc lại ở caller.
    const claimed = await tx.query<{ id: string }>(
      `UPDATE rooms SET status = 'playing'
        WHERE id = $1 AND status = 'waiting'
          AND NOT EXISTS (SELECT 1 FROM games WHERE room_id = $1)
        RETURNING id`,
      [room.id],
    )
    if (claimed.rows.length === 0) {
      const raced = await readGame(tx, room.id)
      return raced === null ? null : { ...raced, code: room.code }
    }

    await ensurePlayer(tx, creator)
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
    if (gameId === undefined) throw new Error('joinCorrespondenceGame: INSERT game trả về 0 row')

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

/**
 * Kiểm tra một người có phải player trong ván correspondence không — REST route
 * dùng để chặn spectator gọi move (dù `commitMove` cũng đã kiểm NOT_A_PLAYER).
 */
export async function isCorrespondenceRoom(db: Db, code: string): Promise<boolean> {
  const { rows } = await db.query<{ code: string }>(
    "SELECT code FROM rooms WHERE code = $1 AND mode = 'correspondence' LIMIT 1",
    [code],
  )
  return rows[0] !== undefined
}
