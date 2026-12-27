/**
 * Integration test — migration runner (AC1, AC2, AC3).
 *
 * Chạy trên PGlite (PostgreSQL 19 biên dịch WASM, trong process). Cùng một
 * `migrate()` dùng cho production, chỉ khác `Db` được tiêm vào.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { migrate } from '../../src/server/db/migrate'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')

/** 8 bảng nghiệp vụ — không tính `schema_migrations`. */
const BUSINESS_TABLES = [
  'ad_reward_sessions',
  'ad_rewards',
  'consents',
  'daily_puzzle_progress',
  'daily_streaks',
  'games',
  'leaderboard_weekly',
  'players',
  'rooms',
  'suspicious_activity',
  'wcm_daily',
]

describe('migration runner', () => {
  let ctx: TestDb

  beforeEach(async () => {
    ctx = await freshDb()
  })

  afterEach(async () => {
    await ctx.close()
  })

  it('AC1: tạo đủ 11 bảng nghiệp vụ + schema_migrations + 16 index', async () => {
    const applied = await migrate(ctx.db, MIGRATIONS_DIR)

    expect(applied).toEqual([
      '001_init',
      '002_indexes',
      '003_append_only',
      '004_room_creator_index',
      '005_ai_flag',
      '006_disconnected_player',
      '007_last_move_at',
      '008_ad_rewards',
      '009_ad_reward_sessions',
      '010_reward_token_derived',
      '011_daily_puzzle_streak',
      '012_suspicious_activity',
      '013_game_ledger',
      '014_rooms_finished_backfill',
      '015_room_created_via',
      '016_resign_end_reason',
      '017_turn_seconds',
      '018_best_of',
    ])

    const tables = await ctx.db.query<{ table_name: string }>(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
       ORDER BY table_name`,
    )
    const names = tables.rows.map((r) => r.table_name)

    for (const expected of BUSINESS_TABLES) {
      expect(names, `thiếu bảng ${expected}`).toContain(expected)
    }
    expect(names).toContain('schema_migrations')
    expect(names).toHaveLength(BUSINESS_TABLES.length + 1)

    // 17 index tự tạo — không tính primary key index.
    const indexes = await ctx.db.query<{ indexname: string }>(
      `SELECT indexname FROM pg_indexes
       WHERE schemaname = 'public' AND indexname NOT LIKE '%_pkey'
       ORDER BY indexname`,
    )
    expect(indexes.rows.map((r) => r.indexname)).toEqual([
      'ad_reward_sessions_session_id_key',
      'ad_rewards_token_hash_key',
      'idx_ad_reward_sessions_expiry',
      'idx_ad_reward_sessions_player_recent',
      'idx_ad_rewards_cap',
      'idx_games_disconnected',
      'idx_games_last_move',
      'idx_games_player_black',
      'idx_games_player_white',
      'idx_games_room',
      'idx_lb_week_wins',
      'idx_rooms_code_active',
      'idx_rooms_creator_recent',
      'idx_rooms_creator_source_recent',
      'idx_rooms_expires',
      'suspicious_activity_player_created_idx',
      'suspicious_activity_player_game_uq',
    ])

    // Trigger I6 đã được tạo.
    const triggers = await ctx.db.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM pg_trigger WHERE NOT tgisinternal',
    )
    expect(triggers.rows[0]?.count).toBe(1)
  })

  it('AC1: chạy lần hai không apply lại gì (idempotent)', async () => {
    const first = await migrate(ctx.db, MIGRATIONS_DIR)
    expect(first).toHaveLength(18)

    const second = await migrate(ctx.db, MIGRATIONS_DIR)
    expect(second).toEqual([])

    const rows = await ctx.db.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM schema_migrations',
    )
    expect(rows.rows[0]?.count).toBe(18)
  })

  it('AC2: migration lỗi giữa đường thì rollback toàn bộ file đó', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'caroduo-mig-bad-'))
    try {
      await writeFile(path.join(dir, '001_ok.sql'), 'CREATE TABLE ok1 (id int);')
      // Statement 1 tạo bảng, statement 2 cố tạo lại `ok1` → lỗi.
      await writeFile(
        path.join(dir, '002_bad.sql'),
        'CREATE TABLE bad1 (id int);\nCREATE TABLE ok1 (id int);',
      )

      await expect(migrate(ctx.db, dir)).rejects.toThrow(/already exists/)

      // File 001 đã commit (transaction riêng) → tồn tại.
      const ok1 = await ctx.db.query<{ count: number }>(
        `SELECT count(*)::int AS count FROM pg_class WHERE relname = 'ok1'`,
      )
      expect(ok1.rows[0]?.count).toBe(1)

      // File 002 rollback → `bad1` không tồn tại.
      const bad1 = await ctx.db.query<{ count: number }>(
        `SELECT count(*)::int AS count FROM pg_class WHERE relname = 'bad1'`,
      )
      expect(bad1.rows[0]?.count).toBe(0)

      // File 002 không được ghi vào schema_migrations.
      const applied = await ctx.db.query<{ id: string }>(
        'SELECT id FROM schema_migrations ORDER BY id',
      )
      expect(applied.rows.map((r) => r.id)).toEqual(['001_ok'])
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('AC3: sửa file đã apply thì phát hiện drift và không apply gì thêm', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'caroduo-mig-drift-'))
    try {
      const file = path.join(dir, '001_x.sql')
      await writeFile(file, 'CREATE TABLE x1 (id int);')

      await migrate(ctx.db, dir)

      // Sửa nội dung file đã apply.
      await writeFile(file, 'CREATE TABLE x1 (id int); -- sua sau khi apply\n')

      await expect(migrate(ctx.db, dir)).rejects.toThrow(/001_x/)

      // Không có migration mới nào được ghi.
      const applied = await ctx.db.query<{ count: number }>(
        'SELECT count(*)::int AS count FROM schema_migrations',
      )
      expect(applied.rows[0]?.count).toBe(1)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('AC3: drift được phát hiện TRƯỚC khi apply migration mới', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'caroduo-mig-drift2-'))
    try {
      const first = path.join(dir, '001_a.sql')
      await writeFile(first, 'CREATE TABLE a1 (id int);')
      await migrate(ctx.db, dir)

      // Sửa file cũ ĐỒNG THỜI thêm file mới.
      await writeFile(first, 'CREATE TABLE a1 (id int); -- sua\n')
      await writeFile(path.join(dir, '002_b.sql'), 'CREATE TABLE b1 (id int);')

      await expect(migrate(ctx.db, dir)).rejects.toThrow(/001_a/)

      // File mới KHÔNG được apply — vì drift phải chặn trước.
      const b1 = await ctx.db.query<{ count: number }>(
        `SELECT count(*)::int AS count FROM pg_class WHERE relname = 'b1'`,
      )
      expect(b1.rows[0]?.count).toBe(0)

      const applied = await ctx.db.query<{ id: string }>(
        'SELECT id FROM schema_migrations ORDER BY id',
      )
      expect(applied.rows.map((r) => r.id)).toEqual(['001_a'])
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('bỏ qua file không khớp mẫu số-thứ-tự', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'caroduo-mig-skip-'))
    try {
      await writeFile(path.join(dir, '001_real.sql'), 'CREATE TABLE r1 (id int);')
      await writeFile(path.join(dir, 'notes.sql'), 'CREATE TABLE phai_bo_qua (id int);')
      await writeFile(path.join(dir, 'README.md'), 'khong phai sql')

      const applied = await migrate(ctx.db, dir)
      expect(applied).toEqual(['001_real'])

      const skipped = await ctx.db.query<{ count: number }>(
        `SELECT count(*)::int AS count FROM pg_class WHERE relname = 'phai_bo_qua'`,
      )
      expect(skipped.rows[0]?.count).toBe(0)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
