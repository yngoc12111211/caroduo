/**
 * Integration test — ràng buộc schema (AC4, AC5, AC6, AC7).
 *
 * Nguyên tắc: mọi test vi phạm constraint phải assert ĐÚNG MÃ LỖI PostgreSQL,
 * không chỉ "có throw". Nếu chỉ assert throw, một lỗi gõ cú pháp SQL cũng
 * "pass" — và test trở thành vô nghĩa.
 *
 *   23514 check_violation
 *   23505 unique_violation
 *   23503 foreign_key_violation
 *   23502 not_null_violation
 *   P0001 raise_exception (trigger RAISE EXCEPTION)
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { migrate } from '../../src/server/db/migrate'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')

interface PgError {
  code?: string
  message?: string
}

/** Chạy SQL, trả về mã lỗi PostgreSQL (hoặc null nếu thành công). */
async function trySql(db: TestDb['db'], sql: string, params?: unknown[]): Promise<PgError | null> {
  try {
    await db.query(sql, params)
    return null
  } catch (err) {
    const e = err as PgError
    return { code: e.code, message: e.message }
  }
}

/** Assert SQL thất bại với đúng mã lỗi. */
async function expectError(
  db: TestDb['db'],
  sql: string,
  code: string,
  params?: unknown[],
): Promise<void> {
  const err = await trySql(db, sql, params)
  expect(err, `kỳ vọng lỗi ${code} nhưng câu lệnh thành công: ${sql}`).not.toBeNull()
  expect(err?.code, `sai mã lỗi cho: ${sql}\n  message: ${err?.message}`).toBe(code)
}

describe('ràng buộc schema', () => {
  let ctx: TestDb

  beforeEach(async () => {
    ctx = await freshDb()
    await migrate(ctx.db, MIGRATIONS_DIR)
  })

  afterEach(async () => {
    await ctx.close()
  })

  // -------------------------------------------------------------------------
  // AC4 — mã phòng
  // -------------------------------------------------------------------------
  describe('AC4 — mã phòng 6 số', () => {
    const insertRoom = (code: string, status = 'waiting') =>
      `INSERT INTO rooms (code, mode, status) VALUES ('${code}', 'realtime', '${status}')`

    it('chặn mã chứa chữ cái', async () => {
      await expectError(ctx.db, insertRoom('ABC123'), '23514')
    })

    it('chặn mã 5 số', async () => {
      await expectError(ctx.db, insertRoom('12345'), '23514')
    })

    it('chặn mã 7 số', async () => {
      await expectError(ctx.db, insertRoom('1234567'), '23514')
    })

    it('chặn mã có khoảng trắng', async () => {
      await expectError(ctx.db, insertRoom('12 456'), '23514')
    })

    it('chặn chuỗi rỗng', async () => {
      await expectError(ctx.db, insertRoom(''), '23514')
    })

    it('chấp nhận mã hợp lệ, kể cả 000000 và 999999', async () => {
      expect(await trySql(ctx.db, insertRoom('000000'))).toBeNull()
      expect(await trySql(ctx.db, insertRoom('999999'))).toBeNull()
    })

    it('chặn hai phòng active trùng mã', async () => {
      expect(await trySql(ctx.db, insertRoom('123456', 'waiting'))).toBeNull()
      await expectError(ctx.db, insertRoom('123456', 'playing'), '23505')
      await expectError(ctx.db, insertRoom('123456', 'waiting'), '23505')
    })

    it('cho phép tái sử dụng mã sau khi phòng finished/expired', async () => {
      await ctx.db.query(insertRoom('123456', 'waiting'))
      await ctx.db.query(`UPDATE rooms SET status = 'finished' WHERE code = '123456'`)

      expect(await trySql(ctx.db, insertRoom('123456', 'waiting'))).toBeNull()

      await ctx.db.query(`UPDATE rooms SET status = 'expired' WHERE code = '123456' AND status = 'waiting'`)
      expect(await trySql(ctx.db, insertRoom('123456', 'playing'))).toBeNull()
    })
  })

  // -------------------------------------------------------------------------
  // AC5 — giá trị hợp lệ + nhất quán trạng thái
  // -------------------------------------------------------------------------
  describe('AC5 — ràng buộc giá trị', () => {
    const insertGame = (cols: string, values: string) =>
      `INSERT INTO games (rule_set, board_size${cols}) VALUES ('vn', 15${values})`

    it('chặn rule_set ngoài danh sách', async () => {
      await expectError(
        ctx.db,
        `INSERT INTO games (rule_set, board_size) VALUES ('gomoku', 15)`,
        '23514',
      )
    })

    it('chặn opening_rule ngoài danh sách', async () => {
      await expectError(
        ctx.db,
        `INSERT INTO games (rule_set, board_size, opening_rule) VALUES ('vn', 15, 'swap3')`,
        '23514',
      )
    })

    it('chặn board_size ngoài (15, 19)', async () => {
      await expectError(
        ctx.db,
        `INSERT INTO games (rule_set, board_size) VALUES ('vn', 17)`,
        '23514',
      )
    })

    it('chặn mode ngoài danh sách', async () => {
      await expectError(
        ctx.db,
        `INSERT INTO rooms (code, mode) VALUES ('111111', 'blitz')`,
        '23514',
      )
    })

    it('turn_seconds: nhận 0/15/30/60, chặn giá trị khác (migration 017)', async () => {
      for (const value of [0, 15, 30, 60]) {
        const code = String(600_000 + value).padStart(6, '0')
        expect(
          await trySql(
            ctx.db,
            `INSERT INTO rooms (code, mode, turn_seconds) VALUES ($1, 'realtime', $2)`,
            [code, value],
          ),
          `turn_seconds=${value} phải hợp lệ`,
        ).toBeNull()
      }
      for (const bad of [-1, 1, 10, 45, 120]) {
        const code = String(700_000 + Math.abs(bad) + 1000).padStart(6, '0')
        await expectError(
          ctx.db,
          `INSERT INTO rooms (code, mode, turn_seconds) VALUES ($1, 'realtime', $2)`,
          '23514',
          [code, bad],
        )
      }
    })

    it('chặn status gõ sai', async () => {
      await expectError(
        ctx.db,
        `INSERT INTO rooms (code, mode, status) VALUES ('111111', 'realtime', 'waitting')`,
        '23514',
      )
    })

    it('chặn end_reason ngoài danh sách', async () => {
      await expectError(
        ctx.db,
        `INSERT INTO games (rule_set, board_size, status, ended_at, end_reason)
         VALUES ('vn', 15, 'black_win', now(), 'loai_khac')`,
        '23514',
      )
    })

    it("cho phép end_reason = 'resign' (migration 016)", async () => {
      expect(
        await trySql(
          ctx.db,
          `INSERT INTO games (rule_set, board_size, status, ended_at, end_reason)
           VALUES ('vn', 15, 'white_win', now(), 'resign')`,
        ),
      ).toBeNull()
    })

    it('chặn black_win mà không có ended_at', async () => {
      await expectError(
        ctx.db,
        `INSERT INTO games (rule_set, board_size, status) VALUES ('vn', 15, 'black_win')`,
        '23514',
      )
    })

    it('chặn playing mà đã có ended_at', async () => {
      await expectError(
        ctx.db,
        `INSERT INTO games (rule_set, board_size, status, ended_at)
         VALUES ('vn', 15, 'playing', now())`,
        '23514',
      )
    })

    it('cho phép abandoned không cần ended_at', async () => {
      expect(await trySql(ctx.db, insertGame('', ''))).toBeNull()
      expect(
        await trySql(
          ctx.db,
          `INSERT INTO games (rule_set, board_size, status) VALUES ('vn', 15, 'abandoned')`,
        ),
      ).toBeNull()
    })

    it('move_count: nhận 0 và 361, chặn 362 và -1', async () => {
      expect(await trySql(ctx.db, insertGame(', move_count', ', 0'))).toBeNull()
      expect(await trySql(ctx.db, insertGame(', move_count', ', 361'))).toBeNull()
      await expectError(ctx.db, insertGame(', move_count', ', 362'), '23514')
      await expectError(ctx.db, insertGame(', move_count', ', -1'), '23514')
    })

    it('leaderboard: chặn wins > games', async () => {
      const player = await ctx.db.query<{ id: string }>(
        `INSERT INTO players DEFAULT VALUES RETURNING id`,
      )
      const playerId = player.rows[0]?.id
      expect(playerId).toBeDefined()

      expect(
        await trySql(
          ctx.db,
          `INSERT INTO leaderboard_weekly (week_start, player_id, wins, games)
           VALUES ('2026-11-23', $1, 3, 5)`,
          [playerId],
        ),
      ).toBeNull()

      await expectError(
        ctx.db,
        `INSERT INTO leaderboard_weekly (week_start, player_id, wins, games)
         VALUES ('2026-11-30', $1, 5, 3)`,
        '23514',
        [playerId],
      )
    })
  })

  // -------------------------------------------------------------------------
  // AC6 — trigger I6
  // -------------------------------------------------------------------------
  describe('AC6 — I6 append-only', () => {
    let gameId: string

    beforeEach(async () => {
      const row = await ctx.db.query<{ id: string }>(
        `INSERT INTO games (rule_set, board_size, move_log, move_count)
         VALUES ('vn', 15, 'H8J8', 2) RETURNING id`,
      )
      gameId = row.rows[0]!.id
    })

    it('cho phép UPDATE cột khác không chạm move_log', async () => {
      expect(
        await trySql(ctx.db, `UPDATE games SET status = 'abandoned' WHERE id = $1`, [gameId]),
      ).toBeNull()
    })

    it('cho phép gán move_log = chính nó', async () => {
      expect(
        await trySql(ctx.db, `UPDATE games SET move_log = move_log WHERE id = $1`, [gameId]),
      ).toBeNull()
    })

    it('cho phép append thật', async () => {
      expect(
        await trySql(
          ctx.db,
          `UPDATE games SET move_log = move_log || 'K9', move_count = move_count + 1 WHERE id = $1`,
          [gameId],
        ),
      ).toBeNull()

      const row = await ctx.db.query<{ move_log: string; move_count: number }>(
        'SELECT move_log, move_count FROM games WHERE id = $1',
        [gameId],
      )
      expect(row.rows[0]?.move_log).toBe('H8J8K9')
      expect(row.rows[0]?.move_count).toBe(3)
    })

    it('chặn ghi đè move_log', async () => {
      const err = await trySql(ctx.db, `UPDATE games SET move_log = 'ZZ' WHERE id = $1`, [gameId])
      expect(err?.code).toBe('P0001')
      expect(err?.message).toMatch(/^I6:/)
    })

    it('chặn xóa bớt move_log', async () => {
      const err = await trySql(ctx.db, `UPDATE games SET move_log = 'H8' WHERE id = $1`, [gameId])
      expect(err?.code).toBe('P0001')
    })

    it('chặn sửa giữa chuỗi', async () => {
      const err = await trySql(
        ctx.db,
        `UPDATE games SET move_log = 'H8X8K9' WHERE id = $1`,
        [gameId],
      )
      expect(err?.code).toBe('P0001')
    })

    it('kết thúc ván vẫn được dù có trigger', async () => {
      expect(
        await trySql(
          ctx.db,
          `UPDATE games SET status = 'black_win', ended_at = now(), end_reason = 'five' WHERE id = $1`,
          [gameId],
        ),
      ).toBeNull()
    })

    it('move_log vẫn nguyên vẹn sau các lần bị chặn', async () => {
      await trySql(ctx.db, `UPDATE games SET move_log = 'ZZ' WHERE id = $1`, [gameId])
      const row = await ctx.db.query<{ move_log: string }>(
        'SELECT move_log FROM games WHERE id = $1',
        [gameId],
      )
      expect(row.rows[0]?.move_log).toBe('H8J8')
    })

    it('chặn cả khi move_log chứa % và _ (left() không phải LIKE)', async () => {
      const row = await ctx.db.query<{ id: string }>(
        `INSERT INTO games (rule_set, board_size, move_log, move_count)
         VALUES ('vn', 15, 'A%_B', 4) RETURNING id`,
      )
      const id = row.rows[0]!.id

      // Append hợp lệ phải được nhận — nếu dùng LIKE, 'A%_B' sẽ khớp mọi thứ.
      expect(
        await trySql(ctx.db, `UPDATE games SET move_log = 'A%_BC' WHERE id = $1`, [id]),
      ).toBeNull()

      // Ghi đè phải bị chặn.
      expect((await trySql(ctx.db, `UPDATE games SET move_log = 'ZZZ' WHERE id = $1`, [id]))?.code).toBe(
        'P0001',
      )
    })
  })

  // -------------------------------------------------------------------------
  // AC7 — xóa player không làm mất kết quả ván
  // -------------------------------------------------------------------------
  describe('AC7 — xóa player giữ kết quả ván', () => {
    it('ván còn nguyên, status còn, vẫn biết bên đen thắng', async () => {
      const black = (
        await ctx.db.query<{ id: string }>(`INSERT INTO players DEFAULT VALUES RETURNING id`)
      ).rows[0]!.id
      const white = (
        await ctx.db.query<{ id: string }>(`INSERT INTO players DEFAULT VALUES RETURNING id`)
      ).rows[0]!.id

      const game = (
        await ctx.db.query<{ id: string }>(
          `INSERT INTO games (rule_set, board_size, black_player, white_player,
                              status, ended_at, end_reason, move_log, move_count)
           VALUES ('vn', 15, $1, $2, 'black_win', now(), 'five', 'H8J8', 2)
           RETURNING id`,
          [black, white],
        )
      ).rows[0]!.id

      // NFR-S6: xóa dữ liệu người chơi phải thực hiện được.
      expect(await trySql(ctx.db, `DELETE FROM players WHERE id = $1`, [black])).toBeNull()

      const row = await ctx.db.query<{
        status: string
        ended_at: Date | null
        black_player: string | null
        white_player: string | null
        move_log: string
      }>(
        `SELECT status, ended_at, black_player, white_player, move_log
         FROM games WHERE id = $1`,
        [game],
      )

      expect(row.rows).toHaveLength(1)
      const g = row.rows[0]!
      expect(g.status).toBe('black_win') // vẫn biết bên đen thắng
      expect(g.ended_at).not.toBeNull()
      expect(g.black_player).toBeNull() // player đã bị xóa
      expect(g.white_player).toBe(white) // player còn lại vẫn giữ
      expect(g.move_log).toBe('H8J8') // lịch sử nước đi nguyên vẹn
    })

    it('xóa player không kéo theo ván (không CASCADE trên games)', async () => {
      const p = (
        await ctx.db.query<{ id: string }>(`INSERT INTO players DEFAULT VALUES RETURNING id`)
      ).rows[0]!.id
      await ctx.db.query(
        `INSERT INTO games (rule_set, board_size, black_player) VALUES ('vn', 15, $1)`,
        [p],
      )

      await ctx.db.query(`DELETE FROM players WHERE id = $1`, [p])

      const count = await ctx.db.query<{ count: number }>(
        'SELECT count(*)::int AS count FROM games',
      )
      expect(count.rows[0]?.count).toBe(1)
    })

    it('players.deleted_at tồn tại để anonymize thay vì xóa cứng', async () => {
      const p = (
        await ctx.db.query<{ id: string }>(`INSERT INTO players DEFAULT VALUES RETURNING id`)
      ).rows[0]!.id

      expect(
        await trySql(ctx.db, `UPDATE players SET deleted_at = now() WHERE id = $1`, [p]),
      ).toBeNull()

      const row = await ctx.db.query<{ deleted_at: Date | null }>(
        'SELECT deleted_at FROM players WHERE id = $1',
        [p],
      )
      expect(row.rows[0]?.deleted_at).not.toBeNull()
    })
  })
})
