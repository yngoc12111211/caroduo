/**
 * Bọc PGlite native thành interface `Db` để test.
 *
 * ── Vì sao KHÔNG dùng `pg.Pool` trong test ──────────────────────────────────
 * Adapter `@electric-sql/pglite/node-postgres` HỎNG connection sau khi một query
 * CÓ params vi phạm constraint — query tiếp theo trả
 * `Connection terminated unexpectedly` hoặc
 * `Received unexpected parseComplete message from backend`.
 *
 * Đã cách ly chính xác (story 1-3, phát hiện 6):
 *   | pg.Pool + params + vi phạm CHECK   | ❌ hỏng |
 *   | pg.Pool + KHÔNG params + vi phạm   | ✅ sạch |
 *   | PGlite.query() native + params     | ✅ sạch |
 *
 * Vì test ràng buộc schema LUÔN vi phạm constraint có params, phải dùng native.
 *
 * ── Vì sao `exec` bắt buộc ──────────────────────────────────────────────────
 * File migration có nhiều statement. `query()` báo
 * `cannot insert multiple commands into a prepared statement` (giới hạn của
 * extended protocol, không phải PGlite). `exec()` chạy được.
 */
import { PGlite } from '@electric-sql/pglite'
import type { Db, DbQueryResult } from '../../src/server/db/types'

interface RawQueryable {
  query(sql: string, params?: unknown[]): Promise<{ rows?: unknown[] }>
  exec(sql: string): Promise<unknown>
}

function wrap(raw: RawQueryable): Db {
  return {
    query: async <T>(sql: string, params?: unknown[]): Promise<DbQueryResult<T>> => {
      const result = await raw.query(sql, params ?? [])
      return { rows: (result.rows ?? []) as T[] }
    },
    exec: async (sql: string): Promise<void> => {
      await raw.exec(sql)
    },
    transaction: (): Promise<never> => {
      throw new Error('Db.transaction: chỉ dùng được trên Db gốc, không lồng nhau.')
    },
  }
}

/** Bọc một PGlite instance đã tạo thành `Db`. */
export function createTestDb(pglite: PGlite): Db {
  return {
    ...wrap(pglite as unknown as RawQueryable),
    transaction: async <T>(fn: (tx: Db) => Promise<T>): Promise<T> =>
      pglite.transaction(async (tx) => fn(wrap(tx as unknown as RawQueryable))),
  }
}

export interface TestDb {
  db: Db
  close: () => Promise<void>
}

/** Tạo một database PGlite trống, biệt lập hoàn toàn. */
export async function freshDb(): Promise<TestDb> {
  const pglite = await PGlite.create()
  return {
    db: createTestDb(pglite),
    close: () => pglite.close(),
  }
}
