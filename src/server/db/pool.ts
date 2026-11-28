/**
 * `pg.Pool` singleton cho route handlers — I3: chỉ `server/repo/*` chạy SQL;
 * file này chỉ tạo connection, không chạy query nào.
 *
 * Dùng `globalThis` để không tạo pool mới khi Next hot-reload trong dev.
 */

import pg from 'pg'
import type { Db } from './types'
import { createPgDb } from './pg-adapter'

interface PoolGlobal {
  __caroduoDb?: Db
}

const globalRef = globalThis as typeof globalThis & PoolGlobal

/** Lấy Db dùng chung. Gọi lần đầu sẽ tạo pool từ `DATABASE_URL`. */
export function getDb(): Db {
  if (globalRef.__caroduoDb === undefined) {
    const url = process.env.DATABASE_URL
    if (url === undefined || url === '') {
      throw new Error('DATABASE_URL chưa được cấu hình — xem .env.example')
    }
    globalRef.__caroduoDb = createPgDb(new pg.Pool({ connectionString: url, max: 10 }))
  }
  return globalRef.__caroduoDb
}

/** Chỉ dùng trong test — reset singleton về trạng thái chưa khởi tạo. */
export function resetDbForTest(): void {
  delete globalRef.__caroduoDb
}
