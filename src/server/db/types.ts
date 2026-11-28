/**
 * Interface trừu tượng cho database — dùng chung cho production (pg) và test (PGlite).
 *
 * ── Vì sao phải có interface thay vì import `pg` trực tiếp ────────────────────
 * 1. **I3** nói chỉ `server/repo/*` được chạy SQL. Nếu `migrate.ts` import `pg`
 *    cứng thì nó cũng chạm DB. Với interface, `migrate.ts` chỉ biết `Db`.
 * 2. **Test không dùng được `pg.Pool` trên PGlite.** Adapter
 *    `@electric-sql/pglite/node-postgres` hỏng connection sau khi một query
 *    CÓ params vi phạm constraint (`Connection terminated unexpectedly`).
 *    Đã kiểm chứng — xem story 1-3, phát hiện 6. Test phải dùng PGlite native.
 * 3. **Cùng một code, hai môi trường.** `migrate(db, dir)` chạy y hệt trên PGlite
 *    và trên PostgreSQL thật — đó là điều làm test có giá trị.
 *
 * ── Vì sao `exec` là method riêng, không gộp vào `query` ──────────────────────
 * Multi-statement qua extended protocol báo
 * `cannot insert multiple commands into a prepared statement`.
 * Đây là ràng buộc của PostgreSQL, không phải lựa chọn thiết kế.
 */

/** Kết quả truy vấn — chỉ `rows`, cố ý không có `rowCount`. */
export interface DbQueryResult<T> {
  rows: T[]
}

export interface Db {
  /**
   * Chạy MỘT câu lệnh, có thể có placeholder `$1`, `$2`...
   *
   * ⚠️ Không truyền nhiều statement vào đây — PostgreSQL sẽ từ chối. Dùng `exec`.
   */
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<DbQueryResult<T>>

  /**
   * Chạy một hoặc nhiều câu lệnh không có placeholder.
   *
   * Dùng cho file migration (nhiều statement) và DDL.
   */
  exec(sql: string): Promise<void>

  /**
   * Chạy `fn` trong một transaction. Throw bên trong `fn` ⇒ rollback.
   *
   * ⚠️ Không lồng nhau được — PGlite không hỗ trợ nested transaction.
   */
  transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T>
}
