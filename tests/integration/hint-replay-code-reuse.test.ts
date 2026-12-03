/**
 * Hồi quy 2026-12-03 — gợi ý (hint) và replay phải đọc ĐÚNG phòng đang mang mã.
 *
 * ── Lỗi gốc ───────────────────────────────────────────────────────────────
 * Cả `hintForFinishedGame` và `replayDataForCode` đều viết
 *   FROM games g JOIN rooms r ON r.id = g.room_id WHERE r.code = $1
 * tức là quét MỌI phòng từng mang mã đó (mã được nhả khi phòng `finished`, nên
 * một mã có thể thuộc nhiều row theo thời gian).
 *
 * Hệ quả: người chơi đang ở phòng MỚI bấm "Xem gợi ý" hoặc "Xem lại ván này"
 * sẽ nhận nước đi / bàn cờ của ván trong phòng CŨ — của người khác. Đây là rò rỉ
 * dữ liệu chéo phòng, không chỉ là hiển thị sai.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { finishRoomForGame } from '../../src/server/repo/game-finish'
import { hintForFinishedGame } from '../../src/server/repo/ad-hints'
import { replayDataForCode } from '../../src/server/repo/replay'
import { currentRoomIdForCode } from '../../src/server/repo/room-lookup'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const C = 'cccccccc-dddd-4eee-8fff-111111111111'

const CODE = 812_345
/** 5 quân Đen liền hàng 0: A01 B01 C01 D01 E01 (xen kẽ Trắng hàng 0? không — hàng 1). */
const BLACK_WIN_LOG = 'A01A02B01B02C01C02D01D02E01'

let ctx: TestDb

async function seedFinished(): Promise<{ roomId: string; gameId: string }> {
  const room = await createRoom(ctx.db, {
    mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
    creatorId: A, codeGenerator: () => CODE,
  })
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                        board_size, status, move_log, move_count, started_at, ended_at, end_reason)
     VALUES ($1, $2, $3, 'vn', 'none', 15, 'black_win', $4, 9, now(), now(), 'five')
     RETURNING id`,
    [room.id, A, B, BLACK_WIN_LOG],
  )
  const gameId = rows[0]?.id ?? ''
  await ctx.db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [room.id])
  await finishRoomForGame(ctx.db, gameId)
  return { roomId: room.id, gameId }
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  for (const id of [A, B, C]) await ensurePlayer(ctx.db, id)
})

afterEach(async () => {
  await ctx.close()
})

describe('currentRoomIdForCode', () => {
  it('mã không tồn tại ⇒ null', async () => {
    expect(await currentRoomIdForCode(ctx.db, '000001')).toBeNull()
  })

  it('mã bị dùng lại ⇒ trả phòng MỚI (waiting thắng phòng cũ finished)', async () => {
    const old = await seedFinished()
    const next = await createRoom(ctx.db, {
      mode: 'correspondence', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: C, codeGenerator: () => CODE,
    })
    expect(await currentRoomIdForCode(ctx.db, String(CODE))).toBe(next.id)
    expect(next.id).not.toBe(old.roomId)
  })

  it('phòng đang chơi được ưu tiên hơn phòng finished cùng mã', async () => {
    await seedFinished()
    const next = await createRoom(ctx.db, {
      mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: C, codeGenerator: () => CODE,
    })
    await ctx.db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [next.id])
    expect(await currentRoomIdForCode(ctx.db, String(CODE))).toBe(next.id)
  })
})

describe('hint — mã phòng bị dùng lại', () => {
  it('KHÔNG trả gợi ý của ván phòng CŨ cho người đang ở phòng MỚI', async () => {
    const old = await seedFinished()
    // Người C tạo phòng mới dùng lại mã; chưa có ván nào.
    await createRoom(ctx.db, {
      mode: 'correspondence', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: C, codeGenerator: () => CODE,
    })

    // Trước bản sửa: join thẳng r.code ⇒ tìm ra ván black_win của phòng cũ
    // ⇒ gợi ý nước đi trên bàn của người khác.
    const found = await hintForFinishedGame(ctx.db, String(CODE), C)
    expect(found).toBeNull()

    // Còn nếu hỏi bằng playerId của người trong phòng cũ thì cũng phải null
    // (phòng hiện tại không có ván nào của họ).
    expect(await hintForFinishedGame(ctx.db, String(CODE), A)).toBeNull()
    expect(old.gameId).toBeTruthy()
  })

  it('phòng hiện tại CÓ ván xong ⇒ vẫn trả gợi ý bình thường', async () => {
    await seedFinished()
    const found = await hintForFinishedGame(ctx.db, String(CODE), A)
    expect(found).not.toBeNull()
    expect(found?.result.ok).toBe(true)
  })
})

describe('replay — mã phòng bị dùng lại', () => {
  it('KHÔNG trả ván của phòng CŨ khi mã đã bị phòng mới dùng lại', async () => {
    await seedFinished()
    await createRoom(ctx.db, {
      mode: 'correspondence', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: C, codeGenerator: () => CODE,
    })
    // Phòng mới chưa có ván ⇒ không có gì để xem lại.
    expect(await replayDataForCode(ctx.db, String(CODE))).toBeNull()
  })

  it('phòng hiện tại có ván xong ⇒ replay đúng ván đó', async () => {
    await seedFinished()
    const data = await replayDataForCode(ctx.db, String(CODE))
    expect(data).not.toBeNull()
    expect(data?.moves).toHaveLength(9)
    expect(data?.status).toBe('black_win')
  })
})
