/**
 * Hồi quy 2026-12-03 — gợi ý phải chọn ván ĐÃ KẾT THÚC, không phải ván mới nhất.
 *
 * ── Lỗi gốc ───────────────────────────────────────────────────────────────
 * `hintForFinishedGame` chọn `ORDER BY g.started_at DESC LIMIT 1` mà KHÔNG xét
 * trạng thái. "Đấu lại" (F-18 AC2) thêm ván MỚI vào CÙNG phòng, nên ván mới
 * nhất thường đang `playing`.
 *
 * Kịch bản thật: A đang ở màn hình kết quả ván 1, B vừa bấm "Đấu lại" (ván 2
 * đang chơi). A bấm "Xem gợi ý" trước khi tab kịp tải lại ⇒ bản cũ trả
 * `not_finished`, dù ván 1 đã xong và có gợi ý để học lại. Ở chế độ GAM, A đã
 * xem xong quảng cáo rồi mới bị từ chối.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { hintAvailability, hintForFinishedGame } from '../../src/server/repo/ad-hints'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

const CODE = 654_321
/** Đen thắng bằng 5 quân hàng 1 (A01 B01 C01 D01 E01), Trắng đi hàng 2. */
const BLACK_WIN_LOG = 'A01A02B01B02C01C02D01D02E01'

let ctx: TestDb

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  for (const id of [A, B]) await ensurePlayer(ctx.db, id)
})

afterEach(async () => {
  await ctx.close()
})

async function makeRoom(): Promise<string> {
  const room = await createRoom(ctx.db, {
    mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
    creatorId: A, codeGenerator: () => CODE,
  })
  await ctx.db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [room.id])
  return room.id
}

async function addFinished(roomId: string, startedAt: string): Promise<string> {
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                        board_size, move_log, move_count, status, started_at, ended_at, end_reason)
     VALUES ($1, $2, $3, 'vn', 'none', 15, $4, 9, 'black_win', $5, $5, 'five')
     RETURNING id`,
    [roomId, A, B, BLACK_WIN_LOG, startedAt],
  )
  return rows[0]?.id ?? ''
}

async function addPlaying(roomId: string, startedAt: string): Promise<string> {
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                        board_size, status, started_at)
     VALUES ($1, $2, $3, 'vn', 'none', 15, 'playing', $4)
     RETURNING id`,
    [roomId, B, A, startedAt],
  )
  return rows[0]?.id ?? ''
}

describe('gợi ý — phòng có nhiều ván (Đấu lại)', () => {
  it('ván mới nhất đang playing ⇒ vẫn gợi ý từ ván ĐÃ XONG', async () => {
    const roomId = await makeRoom()
    const finishedId = await addFinished(roomId, '2026-12-01T10:00:00Z')
    await addPlaying(roomId, '2026-12-01T11:00:00Z')

    const found = await hintForFinishedGame(ctx.db, String(CODE), A)
    expect(found).not.toBeNull()
    // Bản cũ chọn ván playing ⇒ `not_finished` (và token đã bị tiêu ở chế độ GAM).
    expect(found?.gameId).toBe(finishedId)
    expect(found?.result.ok).toBe(true)
    expect(found?.result.hint?.notation).toMatch(/^[A-O](0[1-9]|1[0-5])$/)
  })

  it('chỉ có ván đang chơi ⇒ not_finished (đúng: không trợ giúp trong ván)', async () => {
    const roomId = await makeRoom()
    await addPlaying(roomId, '2026-12-01T11:00:00Z')

    const found = await hintForFinishedGame(ctx.db, String(CODE), A)
    expect(found?.result.error).toBe('not_finished')
    expect(await hintAvailability(ctx.db, String(CODE), A)).toBe('not_finished')
  })

  it('ván abandoned đứng trên playing ⇒ not_finished, không lộ ván đang chơi', async () => {
    const roomId = await makeRoom()
    await ctx.db.query(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                          board_size, status, started_at, ended_at)
       VALUES ($1, $2, $3, 'vn', 'none', 15, 'abandoned', '2026-12-01T09:00:00Z', '2026-12-01T09:30:00Z')`,
      [roomId, A, B],
    )
    await addPlaying(roomId, '2026-12-01T11:00:00Z')
    expect(await hintAvailability(ctx.db, String(CODE), A)).toBe('not_finished')
  })
})

describe('hintAvailability — chặn TRƯỚC khi mở phiên quảng cáo', () => {
  it('ván đã xong ⇒ ok', async () => {
    const roomId = await makeRoom()
    await addFinished(roomId, '2026-12-01T10:00:00Z')
    expect(await hintAvailability(ctx.db, String(CODE), A)).toBe('ok')
  })

  it('người ngoài ván ⇒ not_a_player', async () => {
    const roomId = await makeRoom()
    await addFinished(roomId, '2026-12-01T10:00:00Z')
    const outsider = 'cccccccc-dddd-4eee-8fff-111111111111'
    await ensurePlayer(ctx.db, outsider)
    expect(await hintAvailability(ctx.db, String(CODE), outsider)).toBe('not_a_player')
  })

  it('mã không tồn tại ⇒ not_found', async () => {
    expect(await hintAvailability(ctx.db, '000001', A)).toBe('not_found')
  })
})
