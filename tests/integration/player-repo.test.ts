/**
 * Story 3-1 AC5/AC6 — repo players trên PGlite thật.
 * Dùng pattern migrate + freshDb từ story 1-3, KHÔNG dùng pg.Pool.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { anonymizePlayer, ensurePlayer, findActivePlayer, PlayerDeletedError } from '../../src/server/repo/players'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const ID = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'

let ctx: TestDb

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
})

afterEach(async () => {
  await ctx.close()
})

describe('ensurePlayer — lazy create', () => {
  it('tạo row mới, deleted_at = null', async () => {
    await ensurePlayer(ctx.db, ID)
    const row = await findActivePlayer(ctx.db, ID)
    expect(row?.id).toBe(ID)
    expect(row?.deleted_at).toBeNull()
  })

  it('gọi lại ⇒ không duplicate (PK), vẫn 1 row', async () => {
    await ensurePlayer(ctx.db, ID)
    await ensurePlayer(ctx.db, ID)
    const { rows } = await ctx.db.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM players WHERE id = $1',
      [ID],
    )
    expect(rows[0]?.count).toBe(1)
  })

  it('id đã anonymize ⇒ ensurePlayer KHÔNG hồi sinh mà NÉM PlayerDeletedError', async () => {
    await ensurePlayer(ctx.db, ID)
    await anonymizePlayer(ctx.db, ID)
    // Trước 2026-12-07 hàm này lặng lẽ no-op ⇒ caller ghi tiếp dữ liệu cá nhân
    // dưới mã đã xoá (đo được: display_name sống lại sau khi "Xóa dữ liệu").
    await expect(ensurePlayer(ctx.db, ID)).rejects.toBeInstanceOf(PlayerDeletedError)
    expect(await findActivePlayer(ctx.db, ID)).toBeNull()
    const { rows } = await ctx.db.query<{ deleted_at: Date | string | null }>(
      'SELECT deleted_at FROM players WHERE id = $1',
      [ID],
    )
    expect(rows[0]?.deleted_at).not.toBeNull()
  })

  it('PlayerDeletedError mang đúng playerId và không tạo row mới', async () => {
    await ensurePlayer(ctx.db, ID)
    await anonymizePlayer(ctx.db, ID)
    const err = await ensurePlayer(ctx.db, ID).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(PlayerDeletedError)
    expect((err as PlayerDeletedError).playerId).toBe(ID)
    const { rows } = await ctx.db.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM players WHERE id = $1',
      [ID],
    )
    expect(rows[0]?.count).toBe(1)
  })
})

describe('findActivePlayer — AC5', () => {
  it('id không tồn tại ⇒ null', async () => {
    expect(await findActivePlayer(ctx.db, ID)).toBeNull()
  })

  it('id đã xoá ⇒ null (không khôi phục hint đã xoá)', async () => {
    await ensurePlayer(ctx.db, ID)
    await anonymizePlayer(ctx.db, ID)
    expect(await findActivePlayer(ctx.db, ID)).toBeNull()
  })

  it('id active ⇒ trả đúng row, không lộ field không cần thiết', async () => {
    await ensurePlayer(ctx.db, ID)
    const row = await findActivePlayer(ctx.db, ID)
    expect(Object.keys(row ?? {}).sort()).toEqual([
      'created_at',
      'deleted_at',
      'display_name',
      'id',
      'last_seen_at',
    ])
  })
})

describe('anonymizePlayer — AC6', () => {
  it('player không tồn tại ⇒ no-op, không throw', async () => {
    expect(await anonymizePlayer(ctx.db, ID)).toEqual({
      gamesKept: 0,
      consentsDeleted: false,
      deletedAt: null,
    })
  })

  it('xoá consents, giữ games (cả ván đã kết thúc)', async () => {
    await ensurePlayer(ctx.db, ID)
    await ctx.db.query(
      `INSERT INTO consents (player_id, is_minor) VALUES ($1, true)`,
      [ID],
    )
    await ctx.db.query(
      `INSERT INTO games (black_player, rule_set, board_size, move_log, move_count, status, started_at, ended_at)
       VALUES ($1, 'vn', 15, 'H8J8', 2, 'black_win', now() - interval '1 minute', now())`,
      [ID],
    )

    const result = await anonymizePlayer(ctx.db, ID)

    expect(result).toMatchObject({ gamesKept: 1, consentsDeleted: true })
    expect(result.deletedAt).not.toBeNull()
    const consents = await ctx.db.query('SELECT 1 FROM consents WHERE player_id = $1', [ID])
    expect(consents.rows).toHaveLength(0)
    const games = await ctx.db.query('SELECT id FROM games WHERE black_player = $1', [ID])
    expect(games.rows).toHaveLength(1)
    // deletedAt phải KHỚP cột trong DB — không phải now+24h bịa ra.
    const row = await ctx.db.query<{ deleted_at: Date | string }>(
      'SELECT deleted_at FROM players WHERE id = $1',
      [ID],
    )
    expect(new Date(result.deletedAt as Date | string).getTime())
      .toBe(new Date(row.rows[0]?.deleted_at as Date | string).getTime())
  })

  it('display_name bị xoá, deleted_at được set', async () => {
    await ensurePlayer(ctx.db, ID)
    await ctx.db.query("UPDATE players SET display_name = 'Bí danh' WHERE id = $1", [ID])
    await anonymizePlayer(ctx.db, ID)

    const { rows } = await ctx.db.query<{
      display_name: string | null
      deleted_at: Date | string | null
    }>('SELECT display_name, deleted_at FROM players WHERE id = $1', [ID])
    expect(rows[0]?.display_name).toBeNull()
    expect(rows[0]?.deleted_at).not.toBeNull()
  })

  it('gọi lại lần 2 ⇒ no-op (idempotent)', async () => {
    await ensurePlayer(ctx.db, ID)
    // Lần 1 có tác dụng (true), lần 2 no-op (false) vì WHERE deleted_at IS NULL
    // không match nữa — idempotent đúng nghĩa.
    expect(await anonymizePlayer(ctx.db, ID)).toMatchObject({
      gamesKept: 0,
      consentsDeleted: true,
    })
    const second = await anonymizePlayer(ctx.db, ID)
    expect(second).toEqual({ gamesKept: 0, consentsDeleted: false, deletedAt: null })
  })

  it('leaderboard_weekly vẫn còn sau khi anonymize', async () => {
    await ensurePlayer(ctx.db, ID)
    await ctx.db.query(
      `INSERT INTO leaderboard_weekly (week_start, player_id, wins, games)
       VALUES (date_trunc('week', now())::date, $1, 3, 5)`,
      [ID],
    )
    await anonymizePlayer(ctx.db, ID)
    const { rows } = await ctx.db.query<{ wins: number }>(
      'SELECT wins FROM leaderboard_weekly WHERE player_id = $1',
      [ID],
    )
    expect(rows[0]?.wins).toBe(3)
  })
})
