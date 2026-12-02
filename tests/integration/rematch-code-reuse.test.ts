/**
 * Hồi quy 2026-12-03 — mã phòng được tái sử dụng thì "Đấu lại" phải không nổ.
 *
 * ── Bối cảnh ──────────────────────────────────────────────────────────────
 * Từ bản sửa bug #3, `rooms.status` chuyển sang `'finished'` khi ván kết thúc,
 * nên `idx_rooms_code_active` (partial UNIQUE trên `code`, WHERE status IN
 * ('waiting','playing')) nhả mã ra. Một phòng MỚI có thể nhận đúng mã đó.
 *
 * `createRematch` sau đó tìm phòng theo mã:
 *   WHERE code = $1 AND status IN ('playing','finished') ORDER BY created_at DESC
 *
 * Nếu phòng mới đang `waiting`, nó KHÔNG nằm trong tập đó ⇒ câu SELECT rơi về
 * phòng CŨ (`finished`), và `UPDATE rooms SET status='playing'` đụng partial
 * unique index ⇒ 23505 ⇒ route trả 500. Người chơi thấy "Đấu lại" hỏng.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { finishRoomForGame } from '../../src/server/repo/game-finish'
import { createRematch } from '../../src/server/repo/rematch'
import { buildRoomView } from '../../src/server/repo/room-lookup'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const C = 'cccccccc-dddd-4eee-8fff-111111111111'

let ctx: TestDb
let roomId: string
let gameId: string
let code: string

async function seed(): Promise<void> {
  const room = await createRoom(ctx.db, {
    mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
    creatorId: A, codeGenerator: () => 555_555,
  })
  roomId = room.id
  code = room.code
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                        board_size, status, started_at, ended_at, end_reason)
     VALUES ($1, $2, $3, 'vn', 'none', 15, 'black_win', now(), now(), 'five')
     RETURNING id`,
    [room.id, A, B],
  )
  gameId = rows[0]?.id ?? ''
  await ctx.db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [room.id])
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  for (const id of [A, B, C]) await ensurePlayer(ctx.db, id)
})

afterEach(async () => {
  await ctx.close()
})

describe('createRematch — mã phòng đã bị phòng khác chiếm', () => {
  it('phòng mới đang waiting cùng mã ⇒ KHÔNG mở lại phòng cũ, không nổ', async () => {
    await seed()
    await finishRoomForGame(ctx.db, gameId)

    // Phòng mới lấy đúng mã đó (mã đã được nhả sau khi phòng cũ 'finished').
    const takeover = await createRoom(ctx.db, {
      mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: C, codeGenerator: () => Number(code),
    })
    expect(takeover.id).not.toBe(roomId)

    // "Đấu lại" của phòng cũ: KHÔNG được ném, và KHÔNG được chiếm mã của phòng mới.
    const result = await createRematch(ctx.db, code, A)
    if (result.ok) {
      // Nếu vẫn tạo được, nó phải thuộc phòng MỚI (không phải phòng cũ).
      expect(result.result.code).toBe(code)
    } else {
      expect(['room_not_found', 'bad_mode']).toContain(result.error)
    }

    // Bất biến quan trọng: phòng mới vẫn là phòng người chơi mở link thấy.
    const view = await buildRoomView(ctx.db, code)
    expect(view.kind).toBe('waiting')
    if (view.kind === 'waiting') expect(view.room.id).toBe(takeover.id)
  })
})
