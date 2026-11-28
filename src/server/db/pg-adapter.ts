/**
 * Adapter `pg.Pool` → interface `Db`.
 *
 * Dùng ở production. Trong test, dùng `tests/helpers/pglite.ts` thay thế.
 *
 * ── Vì sao bọc `pool.connect()` cho transaction ──────────────────────────────
 * `pool.query('BEGIN')` không giữ được cùng một connection cho câu lệnh kế tiếp
 * — pool có thể cấp connection khác, nên `BEGIN` và `COMMIT` rơi vào hai phiên
 * khác nhau. Phải `connect()` để khoá một connection cho cả transaction.
 */
import pg from 'pg'
import type { Db, DbQueryResult } from './types'

/** Bọc một `pg.Pool` thành `Db`. */
export function createPgDb(pool: pg.Pool): Db {
  /** Bọc một connection đã khoá (bên trong transaction) — không cho lồng tiếp. */
  const wrapClient = (client: pg.PoolClient): Db => ({
    query: async <T>(sql: string, params?: unknown[]): Promise<DbQueryResult<T>> => {
      const r = await client.query(sql, params)
      return { rows: r.rows as T[] }
    },
    exec: async (sql: string): Promise<void> => {
      await client.query(sql)
    },
    transaction: (): Promise<never> => {
      throw new Error(
        'Db.transaction: không hỗ trợ lồng nhau. PGlite và adapter pg đều không có nested transaction.',
      )
    },
  })

  return {
    query: async <T>(sql: string, params?: unknown[]): Promise<DbQueryResult<T>> => {
      const r = await pool.query(sql, params)
      return { rows: r.rows as T[] }
    },

    exec: async (sql: string): Promise<void> => {
      await pool.query(sql)
    },

    transaction: async <T>(fn: (tx: Db) => Promise<T>): Promise<T> => {
      // Phải `connect()` để khoá một connection cho cả transaction —
      // `pool.query('BEGIN')` không giữ được connection cho câu lệnh kế tiếp.
      const client = await pool.connect()
      try {
        await client.query('BEGIN')
        const result = await fn(wrapClient(client))
        await client.query('COMMIT')
        return result
      } catch (err) {
        try {
          await client.query('ROLLBACK')
        } catch {
          // Connection có thể đã chết — lỗi gốc mới là thông tin quan trọng.
        }
        throw err
      } finally {
        client.release()
      }
    },
  }
}
