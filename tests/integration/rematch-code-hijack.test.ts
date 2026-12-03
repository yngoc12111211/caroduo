/**
 * Hồi quy 2026-12-03 — "Đấu lại" KHÔNG được kéo người chơi sang phòng của
 * NGƯỜI KHÁC khi mã phòng đã bị dùng lại.
 *
 * ── Lỗi gốc ───────────────────────────────────────────────────────────────
 * Mã phòng được NHẢ khi phòng cũ `finished` (`idx_rooms_code_active` là partial
 * UNIQUE chỉ trên `waiting|playing`). Một người hoàn toàn khác có thể nhận lại
 * đúng mã đó và bắt đầu chơi.
 *
 * Hai chỗ đều chỉ khoá theo `code`, nên tab đang chờ ở màn hình kết quả của
 * phòng CŨ bị đánh thức:
 *   1. `GET /api/rooms/[code]/rematch` trả `status:'playing'` (phòng mới)
 *   2. `GET /api/rooms/[code]/events` nhận `room_changed` (phòng mới)
 * ⇒ `window.location.reload()` ⇒ người chơi rơi vào ván của người lạ.
 *
 * Cả hai giờ phải phân biệt bằng `roomId` / participant.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { finishRoomForGame } from '../../src/server/repo/game-finish'
import { rematchStatus } from '../../src/server/repo/rematch'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const X = 'cccccccc-dddd-4eee-8fff-111111111111'
const Y = 'dddddddd-eeee-4fff-8aaa-222222222222'

const CODE = 909_090

let ctx: TestDb

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  for (const id of [A, B, X, Y]) await ensurePlayer(ctx.db, id)
})

afterEach(async () => {
  await ctx.close()
})

/** Phòng cũ của A/B, ván đã xong, phòng đã đóng để nhả mã. */
async function seedOldFinishedRoom(): Promise<void> {
  const room = await createRoom(ctx.db, {
    mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
    creatorId: A, codeGenerator: () => CODE,
  })
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                        board_size, status, started_at, ended_at, end_reason)
     VALUES ($1, $2, $3, 'vn', 'none', 15, 'black_win', now(), now(), 'five')
     RETURNING id`,
    [room.id, A, B],
  )
  await ctx.db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [room.id])
  await finishRoomForGame(ctx.db, rows[0]?.id ?? '')
}

/** Phòng MỚI của X/Y dùng lại đúng mã, ván đang chơi. */
async function takeoverWithPlayingGame(): Promise<string> {
  const room = await createRoom(ctx.db, {
    mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
    creatorId: X, codeGenerator: () => CODE,
  })
  await ctx.db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [room.id])
  await ctx.db.query(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                        board_size, status, started_at)
     VALUES ($1, $2, $3, 'vn', 'none', 15, 'playing', now())`,
    [room.id, X, Y],
  )
  return room.id
}

describe('rematchStatus — mã phòng bị phòng khác dùng lại', () => {
  it('người chơi phòng CŨ KHÔNG bị báo playing khi phòng mới đang chơi', async () => {
    await seedOldFinishedRoom()
    await takeoverWithPlayingGame()

    // A là participant của phòng CŨ, KHÔNG thuộc ván của X/Y.
    const status = await rematchStatus(ctx.db, String(CODE), A)
    expect(status).not.toBeNull()
    // Bản cũ trả 'playing' ⇒ tab A tự reload ⇒ rơi vào ván của X/Y.
    expect(status?.status).toBe('finished')
  })

  it('participant của phòng MỚI vẫn được báo playing (đúng ca "đối thủ bấm Đấu lại")', async () => {
    await seedOldFinishedRoom()
    await takeoverWithPlayingGame()

    expect((await rematchStatus(ctx.db, String(CODE), X))?.status).toBe('playing')
    expect((await rematchStatus(ctx.db, String(CODE), Y))?.status).toBe('playing')
  })

  it('không truyền playerId ⇒ giữ hành vi cũ (báo playing)', async () => {
    await seedOldFinishedRoom()
    await takeoverWithPlayingGame()
    expect((await rematchStatus(ctx.db, String(CODE)))?.status).toBe('playing')
  })

  it('ván đã xong ⇒ finished cho mọi người', async () => {
    await seedOldFinishedRoom()
    expect((await rematchStatus(ctx.db, String(CODE), A))?.status).toBe('finished')
  })
})

describe('rematchStatus — bất biến với phòng đang chơi thật', () => {
  it('đối thủ vừa đấu lại trong CÙNG phòng ⇒ participant thấy playing', async () => {
    await seedOldFinishedRoom()
    // Mô phỏng "Đấu lại": thêm ván playing vào chính phòng cũ + mở lại phòng.
    const { rows } = await ctx.db.query<{ room_id: string }>(
      `SELECT room_id FROM games WHERE status = 'black_win' LIMIT 1`,
    )
    const roomId = rows[0]?.room_id ?? ''
    await ctx.db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [roomId])
    await ctx.db.query(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                          board_size, status, started_at)
       VALUES ($1, $2, $3, 'vn', 'none', 15, 'playing', now())`,
      [roomId, B, A],
    )

    expect((await rematchStatus(ctx.db, String(CODE), A))?.status).toBe('playing')
    expect((await rematchStatus(ctx.db, String(CODE), B))?.status).toBe('playing')
    // Người ngoài phòng này không được kéo vào.
    expect((await rematchStatus(ctx.db, String(CODE), X))?.status).toBe('finished')
  })
})
