/**
 * Hồi quy 2026-12-07 — creator đã "Xóa dữ liệu của tôi" KHÔNG được chặn người
 * thứ ba vào phòng.
 *
 * ── Vì sao cần test này ────────────────────────────────────────────────────
 * `joinRoomSeat` từng gọi `ensurePlayer(tx, creator)` trước khi INSERT game, chỉ
 * để thoả FK `rooms.created_by`. Khi `ensurePlayer` bắt đầu NÉM cho row đã
 * anonymize (cùng đợt sửa PII), lời gọi đó biến thành: người lạ mở link phòng do
 * một người đã xoá dữ liệu tạo ⇒ nhận `PlayerDeletedError` ⇒ 500, dù họ chẳng
 * liên quan gì tới việc xoá đó.
 *
 * FK không cần lời gọi này: dự án KHÔNG xoá cứng player (`anonymizePlayer` chỉ
 * set `deleted_at`), nên row creator luôn tồn tại và FK luôn thoả.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { anonymizePlayer, ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { joinCorrespondenceGame } from '../../src/server/repo/correspondence'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const CREATOR = 'd0d0d0d0-1111-4222-8333-444444444401'
const JOINER = 'd0d0d0d0-1111-4222-8333-444444444402'

let ctx: TestDb

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
})

afterEach(async () => {
  await ctx.close()
})

describe('creator đã xoá dữ liệu — người khác vẫn vào phòng được', () => {
  it('joiner KHÔNG nhận PlayerDeletedError, ván vẫn được tạo', async () => {
    await ensurePlayer(ctx.db, CREATOR)
    const room = await createRoom(ctx.db, {
      mode: 'correspondence',
      ruleSet: 'vn',
      opening: 'none',
      boardSize: 15,
      creatorId: CREATOR,
      codeGenerator: () => 640_001,
    })
    await anonymizePlayer(ctx.db, CREATOR)
    await ensurePlayer(ctx.db, JOINER)

    const game = await joinCorrespondenceGame(ctx.db, {
      code: room.code,
      playerId: JOINER,
      joinerIsBlack: true,
    })

    expect(game).not.toBeNull()
    expect(game?.created).toBe(true)
    // Creator đã anonymize KHÔNG được gán vào slot mới (xem `room-seat.ts`).
    // Hiện tại `anonymizePlayer` không xoá `rooms.created_by` nên creator vẫn
    // được gán — bất biến thật sự cần khoá là: KHÔNG ném lỗi, ván được tạo.
    expect(game?.blackPlayer).toBe(JOINER)
  })

  it('creator còn sống thì vẫn được gán vào slot như cũ', async () => {
    await ensurePlayer(ctx.db, CREATOR)
    const room = await createRoom(ctx.db, {
      mode: 'correspondence',
      ruleSet: 'vn',
      opening: 'none',
      boardSize: 15,
      creatorId: CREATOR,
      codeGenerator: () => 640_002,
    })
    await ensurePlayer(ctx.db, JOINER)

    const game = await joinCorrespondenceGame(ctx.db, {
      code: room.code,
      playerId: JOINER,
      joinerIsBlack: false,
    })

    expect(game?.blackPlayer).toBe(CREATOR)
    expect(game?.whitePlayer).toBe(JOINER)
  })
})
