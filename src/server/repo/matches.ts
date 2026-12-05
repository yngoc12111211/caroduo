/**
 * Ghép trận — repo layer (I3: SQL CHỈ ở đây) — story 4-4 D2/D3.
 *
 * Win rate KHÔNG có cột riêng: đếm từ `games`. Room + game match được tạo
 * thật trong DB, khác màu Đen/Trắng do server random (F-10 AC4).
 */

import { randomInt } from 'node:crypto'

import type { Db } from '../db/types'
import type { BoardSize } from '../../shared/types'
import { ensurePlayer } from './players'
import { createRoom, type RoomRow } from './rooms'
import { AI_EXCLUDED } from './stats'

export interface PlayedStats {
  readonly wins: number
  readonly losses: number
  readonly draws: number
}

export async function playerStats(db: Db, playerId: string): Promise<PlayedStats> {
  const { rows } = await db.query<{
    wins: number
    losses: number
    draws: number
  }>(
    `SELECT
       count(*) FILTER (
         WHERE (status = 'black_win' AND black_player = $1)
            OR (status = 'white_win' AND white_player = $1)
       )::int AS wins,
       count(*) FILTER (
         WHERE (status = 'black_win' AND white_player = $1)
            OR (status = 'white_win' AND black_player = $1)
       )::int AS losses,
       count(*) FILTER (WHERE status = 'draw')::int AS draws
     FROM games
     WHERE ${AI_EXCLUDED}
       AND (black_player = $1 OR white_player = $1)`,
    [playerId],
  )
  const row = rows[0]
  return {
    wins: row?.wins ?? 0,
    losses: row?.losses ?? 0,
    draws: row?.draws ?? 0,
  }
}

export interface CreateMatchInput {
  readonly playerA: string
  readonly playerB: string
  readonly ruleSet: 'vn' | 'freestyle' | 'standard'
  readonly boardSize: BoardSize
  /** Injectable để test random color (F-10 AC4). */
  readonly randomInt?: (max: number) => number
  /** Injectable để test không conflict mã (3-1 pattern). */
  readonly codeGenerator?: () => number
}

export interface MatchRoom {
  readonly room: RoomRow
  readonly gameId: string
  readonly blackPlayer: string
  readonly whitePlayer: string
}

/**
 * Tạo phòng + ván cho 2 người đã ghép. Giống `createRoom` (retry mã 5 lần),
 * nhưng gộp INSERT game + UPDATE room status.
 */
export async function createMatchRoom(
  db: Db,
  input: CreateMatchInput,
): Promise<MatchRoom> {
  // Middleware chỉ sinh UUID + cookie, KHÔNG tạo row players (lazy create).
  // `rooms.created_by` + `games.*_player` có FK ⇒ ensurePlayer TRƯỚC createRoom.
  await ensurePlayer(db, input.playerA)
  await ensurePlayer(db, input.playerB)
  const random = input.randomInt ?? randomInt
  const flip = random(2) === 1
  const blackPlayer = flip ? input.playerB : input.playerA
  const whitePlayer = flip ? input.playerA : input.playerB
  // Counter khởi đầu 0 mỗi restart ⇒ sinh lại mã cũ ⇒ room_code_exhausted.
  const generator = input.codeGenerator ?? (() => randomInt(0, 1_000_000))

  const room = await createRoom(db, {
    mode: 'realtime',
    ruleSet: input.ruleSet,
    opening: 'none',
    boardSize: input.boardSize,
    creatorId: input.playerA,
    // Nguồn `match`: hệ thống ghép hộ nên KHÔNG tính vào quota 20 phòng mời
    // bạn/giờ (migration 015). Bấm "Chơi ngay" 25 lần/giờ là bình thường.
    source: 'match',
    codeGenerator: generator,
  })

  const inserted = await db.query<{ id: string }>(
    `INSERT INTO games
       (room_id, black_player, white_player, rule_set, opening_rule, board_size, status, started_at)
     VALUES ($1, $2, $3, $4, 'none', $5, 'playing', now())
     RETURNING id`,
    [room.id, blackPlayer, whitePlayer, input.ruleSet, input.boardSize],
  )
  const gameId = inserted.rows[0]?.id
  if (gameId === undefined) throw new Error('createMatchRoom: INSERT game trả về 0 row')

  await db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [room.id])
  return { room: { ...room, status: 'playing' }, gameId, blackPlayer, whitePlayer }
}
