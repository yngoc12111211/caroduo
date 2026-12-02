/**
 * Hồi quy 2026-12-03 — `isCorrespondenceRoom` phải trả lời về ĐÚNG phòng mà
 * `buildRoomView` sẽ hiển thị.
 *
 * ── Lỗi gốc ───────────────────────────────────────────────────────────────
 * Từ khi `rooms.status='finished'` được ghi thật (bug #3), mã phòng được nhả và
 * một phòng MỚI có thể dùng lại mã đó — với mode KHÁC. Bản cũ của
 * `isCorrespondenceRoom` chỉ lọc `mode='correspondence'` mà không xét trạng
 * thái, nên nó trả `true` nhờ phòng correspondence CŨ (`finished`), trong khi
 * `buildRoomView` (có xếp hạng playing > waiting > khác) trả phòng REALTIME MỚI.
 *
 * Hệ quả: `POST /api/rooms/[code]/moves` đi qua cửa kiểm mode rồi ghi nước vào
 * ván realtime của người khác đang chơi.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { finishRoomForGame } from '../../src/server/repo/game-finish'
import { isCorrespondenceRoom, findRoomMode } from '../../src/server/repo/correspondence'
import { buildRoomView } from '../../src/server/repo/room-lookup'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

const CODE = 733_331

let ctx: TestDb

/** Phòng + ván đã kết thúc, để mã được nhả. */
async function seedFinishedRoom(mode: 'realtime' | 'correspondence'): Promise<void> {
  const room = await createRoom(ctx.db, {
    mode, ruleSet: 'vn', opening: 'none', boardSize: 15,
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

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  for (const id of [A, B]) await ensurePlayer(ctx.db, id)
})

afterEach(async () => {
  await ctx.close()
})

describe('isCorrespondenceRoom — mã phòng đã được phòng khác dùng lại', () => {
  it('phòng correspondence cũ (finished) + phòng realtime mới cùng mã ⇒ false', async () => {
    await seedFinishedRoom('correspondence')
    // Phòng mới dùng lại mã, mode KHÁC, đang waiting.
    const takeover = await createRoom(ctx.db, {
      mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: B, codeGenerator: () => CODE,
    })

    // buildRoomView là bên quyết định người dùng thấy phòng nào.
    const view = await buildRoomView(ctx.db, String(CODE))
    expect(view.kind).toBe('waiting')
    if (view.kind === 'waiting') expect(view.room.id).toBe(takeover.id)

    // Cửa kiểm mode PHẢI đồng ý với view — nếu không, REST /moves ghi nhầm ván.
    expect(await isCorrespondenceRoom(ctx.db, String(CODE))).toBe(false)
    expect(await findRoomMode(ctx.db, String(CODE))).toBe('realtime')
  })

  it('phòng correspondence mới dùng lại mã ⇒ true', async () => {
    await seedFinishedRoom('realtime')
    await createRoom(ctx.db, {
      mode: 'correspondence', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: B, codeGenerator: () => CODE,
    })
    expect(await isCorrespondenceRoom(ctx.db, String(CODE))).toBe(true)
    expect(await findRoomMode(ctx.db, String(CODE))).toBe('correspondence')
  })

  it('mã không tồn tại ⇒ false, mode null', async () => {
    expect(await isCorrespondenceRoom(ctx.db, '000001')).toBe(false)
    expect(await findRoomMode(ctx.db, '000001')).toBeNull()
  })
})
