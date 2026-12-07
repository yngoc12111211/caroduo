/**
 * Hồi quy 2026-12-07 — sau "Xóa dữ liệu của tôi", cookie cũ KHÔNG được ghi lại
 * dữ liệu cá nhân.
 *
 * ── Lỗi đo được trên DB production ─────────────────────────────────────────
 * Cookie là HMAC stateless nên chữ ký không mang thông tin "đã xoá": sau khi
 * `anonymizePlayer` set `deleted_at`, middleware vẫn verify thành công và mọi
 * route vẫn thấy ĐÚNG `playerId` cũ. Chỉ `issueReward`/`solveForDay` kiểm
 * `deleted_at`; còn `setDisplayName`, `createRoom`, `joinRoomSeat`,
 * `createAiGame`, `createMatchRoom` thì gọi `ensurePlayer` rồi ghi tiếp.
 *
 * Đo thật trên stack Docker (2026-12-07): bấm "Xóa dữ liệu" → PATCH
 * `/api/player/name` trả 200 và `players.display_name` thành "SauKhiXoa" trong
 * khi `deleted_at` đã set. Đúng thứ F-13 AC5/NFR-S6 hứa là đã xoá.
 *
 * ── Bất biến được khoá ở đây ───────────────────────────────────────────────
 *  1. `ensurePlayer` NÉM `PlayerDeletedError` cho row đã anonymize.
 *  2. `setDisplayName` không ghi tên vào row đã xoá.
 *  3. `getDisplayName` không trả tên từ row đã xoá.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import {
  anonymizePlayer,
  ensurePlayer,
  PlayerDeletedError,
} from '../../src/server/repo/players'
import { getDisplayName, setDisplayName } from '../../src/server/repo/names'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const ID = 'c1a2b3c4-d5e6-4f70-8a91-b2c3d4e5f601'

let ctx: TestDb

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
})

afterEach(async () => {
  await ctx.close()
})

describe('sau "Xóa dữ liệu của tôi", cookie cũ không ghi lại dữ liệu', () => {
  it('ensurePlayer NÉM thay vì lặng lẽ no-op', async () => {
    await ensurePlayer(ctx.db, ID)
    await anonymizePlayer(ctx.db, ID)
    await expect(ensurePlayer(ctx.db, ID)).rejects.toBeInstanceOf(PlayerDeletedError)
  })

  it('setDisplayName KHÔNG hồi sinh display_name đã xoá', async () => {
    await ensurePlayer(ctx.db, ID)
    await setDisplayName(ctx.db, ID, 'TruocKhiXoa')
    await anonymizePlayer(ctx.db, ID)

    // Đây là thao tác đã tái hiện lỗi: PATCH /api/player/name bằng cookie cũ.
    await expect(setDisplayName(ctx.db, ID, 'SauKhiXoa')).rejects.toBeInstanceOf(
      PlayerDeletedError,
    )

    const { rows } = await ctx.db.query<{ display_name: string | null; deleted_at: unknown }>(
      'SELECT display_name, deleted_at FROM players WHERE id = $1',
      [ID],
    )
    expect(rows[0]?.display_name).toBeNull()
    expect(rows[0]?.deleted_at).not.toBeNull()
  })

  it('getDisplayName không trả tên từ row đã xoá', async () => {
    await ensurePlayer(ctx.db, ID)
    await setDisplayName(ctx.db, ID, 'TenCu')
    expect(await getDisplayName(ctx.db, ID)).toBe('TenCu')

    await anonymizePlayer(ctx.db, ID)
    expect(await getDisplayName(ctx.db, ID)).toBeNull()
  })

  it('getDisplayName vẫn trả tên bình thường cho player còn sống', async () => {
    await ensurePlayer(ctx.db, ID)
    await setDisplayName(ctx.db, ID, 'ConSong')
    expect(await getDisplayName(ctx.db, ID)).toBe('ConSong')
  })

  it('anonymize 2 lần vẫn idempotent (không ném)', async () => {
    await ensurePlayer(ctx.db, ID)
    await anonymizePlayer(ctx.db, ID)
    await expect(anonymizePlayer(ctx.db, ID)).resolves.toMatchObject({ gamesKept: 0 })
  })
})
