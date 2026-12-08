/**
 * Hồi quy 2026-12-07 — đổi / xoá tên hiển thị phải có hiệu lực NGAY trên bảng
 * xếp hạng, không bị cache 5 phút giữ lại tên cũ.
 *
 * ── Lỗi đo được ────────────────────────────────────────────────────────────
 * `weeklyTop` cache kết quả 5 phút trong biến module-level `leaderboardCache`.
 * Cache chỉ bị xoá bởi `recordGameResult` và `recomputeLeaderboard`. KHÔNG chỗ
 * nào xoá nó khi:
 *
 *   - người chơi đổi tên (`setDisplayName`), hoặc
 *   - người chơi bấm "Xóa dữ liệu của tôi" (`anonymizePlayer` set
 *     `display_name = NULL`).
 *
 * Hệ quả với PII (F-13 AC5 / NFR-S6): người chơi xoá dữ liệu xong vẫn thấy
 * TÊN THẬT của mình nằm trên bảng xếp hạng công khai tới 5 phút nữa. Đây đúng
 * loại rò rỉ mà "Xóa dữ liệu của tôi" hứa là đã chấm dứt.
 *
 * Hệ quả với F-14 AC5: đổi tên không thấy đổi trên bảng xếp hạng — người dùng
 * tưởng nút đổi tên hỏng.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { anonymizePlayer, ensurePlayer } from '../../src/server/repo/players'
import {
  recordGameResult,
  resetLeaderboardCache,
  weeklyTop,
} from '../../src/server/repo/leaderboard'
import { setDisplayName } from '../../src/server/repo/names'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = 'a1111111-1111-4111-8111-111111111111'
const B = 'b2222222-2222-4222-8222-222222222222'
const NOW = new Date('2026-12-07T12:00:00Z')

let ctx: TestDb

beforeEach(async () => {
  resetLeaderboardCache()
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, A)
  await ensurePlayer(ctx.db, B)
})

afterEach(async () => {
  await ctx.close()
})

describe('bảng xếp hạng không giữ tên hiển thị cũ', () => {
  it('đổi tên ⇒ weeklyTop thấy tên MỚI ngay (không phải tên đã cache)', async () => {
    await setDisplayName(ctx.db, A, 'TenCu')
    await recordGameResult(ctx.db, { playerA: A, playerB: B, winner: 'black', endedAt: NOW })

    // Lần đọc đầu tiên nạp cache với 'TenCu'.
    const before = await weeklyTop(ctx.db, NOW)
    expect(before.find((e) => e.playerId === A)?.displayName).toBe('TenCu')

    // Đổi tên — KHÔNG có ván mới, nên không có gì xoá cache ngoài chính
    // `setDisplayName`.
    await setDisplayName(ctx.db, A, 'TenMoi')

    const after = await weeklyTop(ctx.db, NOW)
    expect(after.find((e) => e.playerId === A)?.displayName).toBe('TenMoi')
  })

  it('"Xóa dữ liệu của tôi" ⇒ weeklyTop KHÔNG còn tên thật (PII)', async () => {
    await setDisplayName(ctx.db, A, 'NguyenVanA')
    await recordGameResult(ctx.db, { playerA: A, playerB: B, winner: 'black', endedAt: NOW })

    const before = await weeklyTop(ctx.db, NOW)
    expect(before.find((e) => e.playerId === A)?.displayName).toBe('NguyenVanA')

    await anonymizePlayer(ctx.db, A)

    const after = await weeklyTop(ctx.db, NOW)
    const row = after.find((e) => e.playerId === A)
    // Ván vẫn được GIỮ (F-13 AC5: lịch sử đối thủ không mất) — chỉ tên là mất.
    expect(row).toBeDefined()
    expect(row?.displayName).toBe('Người chơi Ẩn danh')
  })
})
