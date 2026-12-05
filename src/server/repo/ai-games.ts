/**
 * Ván AI — story 4-5 D2/D3. SQL CHỈ ở đây (I3).
 *
 * AI KHÔNG có player row — `white_player = NULL`, đánh dấu bằng `is_ai=true`.
 * Không dùng NULL làm flag vì anonymize (NFR-S6) cũng làm player thật NULL.
 */

import { randomInt } from 'node:crypto'

import { encodeMove } from '../../core/rules/notation'
import type { BoardSize } from '../../shared/types'
import type { Db } from '../db/types'
import { ensurePlayer } from './players'
import { endReasonForStatus } from './end-reason'
import { createRoom, type RoomRow } from './rooms'

export interface CreateAiGameInput {
  readonly humanId: string
  readonly ruleSet: 'vn' | 'freestyle' | 'standard'
  readonly boardSize: BoardSize
  readonly codeGenerator?: () => number
}

export interface AiGame {
  readonly room: RoomRow
  readonly gameId: string
  readonly code: string
  readonly color: 'black' | 'white'
}

/** Tạo phòng + ván AI; human luôn Đen (đi trước) ở v1. */
export async function createAiGame(db: Db, input: CreateAiGameInput): Promise<AiGame> {
  // Middleware chỉ sinh UUID + cookie, KHÔNG tạo row players (lazy create).
  // `rooms.created_by` có FK ⇒ phải ensurePlayer trước createRoom, nếu không
  // người chơi mới bấm "Chơi với AI" sẽ gặp FK violation (E2E development).
  await ensurePlayer(db, input.humanId)
  const room = await createRoom(db, {
    mode: 'realtime',
    ruleSet: input.ruleSet,
    opening: 'none',
    boardSize: input.boardSize,
    creatorId: input.humanId,
    // Nguồn `ai`: KHÔNG tính vào quota 20 phòng mời bạn/giờ (migration 015) —
    // người luyện AI 30 phút không được làm mất quyền rủ bạn vào phòng.
    source: 'ai',
    // KHÔNG dùng counter khởi đầu 0: mỗi lần restart process sinh lại 000001,
    // 000002... va chạm phòng cũ ⇒ room_code_exhausted. randomInt là nguồn
    // duy nhất ở production; test vẫn inject generator cố định.
    codeGenerator: input.codeGenerator ?? (() => randomInt(0, 1_000_000)),
  })

  const inserted = await db.query<{ id: string }>(
    `INSERT INTO games
       (room_id, black_player, white_player, rule_set, opening_rule, board_size, status, started_at, is_ai)
     VALUES ($1, $2, NULL, $3, 'none', $4, 'playing', now(), true)
     RETURNING id`,
    [room.id, input.humanId, input.ruleSet, input.boardSize],
  )
  const gameId = inserted.rows[0]?.id
  if (gameId === undefined) throw new Error('createAiGame: INSERT game trả về 0 row')
  await db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [room.id])

  return { room: { ...room, status: 'playing' }, gameId, code: room.code, color: 'black' }
}

/**
 * AI đi nước — KHÔNG qua playerId/cookie. Append-only + optimistic như commitMove
 * (4-2), nhưng player cố định 'white' và status/outcome do gateway tính từ engine.
 */
export interface CommitAiMoveInput {
  readonly gameId: string
  readonly col: number
  readonly row: number
  readonly boardSize: BoardSize
  readonly expectedMoveCount: number
  readonly status: string
}

export async function commitAiMove(
  db: Db,
  input: CommitAiMoveInput,
): Promise<boolean> {
  const chunk = encodeMove({ col: input.col, row: input.row }, input.boardSize)
  const ended = input.status !== 'playing'
  // `end_reason` đi cùng `status` (xem `end-reason.ts`): thiếu nó thì mọi ván
  // AI kết thúc cũng có end_reason NULL, làm dữ liệu kết thúc ván không đối
  // chiếu được với `commitMove`.
  const endReason = endReasonForStatus(input.status)
  const updated = await db.query<{ id: string }>(
    `UPDATE games
        SET move_log = move_log || $2,
            move_count = move_count + 1,
            last_move_at = now(),
            status = CASE WHEN $3 THEN $4 ELSE status END,
            end_reason = CASE WHEN $6::text IS NULL THEN end_reason ELSE $6::text END,
            ended_at = CASE WHEN $3 THEN now() ELSE ended_at END
      WHERE id = $1 AND status = 'playing' AND is_ai = true AND move_count = $5
      RETURNING id`,
    [input.gameId, chunk, ended, input.status, input.expectedMoveCount, endReason],
  )
  return updated.rows.length > 0
}

/** Kiểm game có phải AI không — gateway dùng để quyết định gọi AI reply. */
export async function isAiGame(db: Db, gameId: string): Promise<boolean> {
  const { rows } = await db.query<{ is_ai: boolean }>(
    'SELECT is_ai FROM games WHERE id = $1 LIMIT 1',
    [gameId],
  )
  return rows[0]?.is_ai === true
}
