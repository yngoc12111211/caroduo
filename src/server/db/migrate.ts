/**
 * Migration runner — áp dụng file SQL theo thứ tự, một lần duy nhất.
 *
 * ── Nguyên tắc thiết kế ──────────────────────────────────────────────────────
 * 1. **Mỗi migration trong MỘT transaction.** DDL của PostgreSQL rollback được
 *    (đã kiểm chứng), nên file lỗi giữa đường không để lại bảng mồ côi.
 * 2. **Ghi checksum sau khi apply.** Sửa file đã apply ⇒ phát hiện được drift
 *    thay vì âm thầm lệch giữa các môi trường.
 * 3. **Phát hiện drift TRƯỚC khi apply bất cứ gì.** Không được apply nửa chừng
 *    rồi mới báo "file kia bị sửa".
 * 4. **Không phụ thuộc `pg`.** Nhận `Db` qua tham số ⇒ chạy được trên PGlite
 *    trong test (xem `tests/helpers/pglite.ts`).
 */
import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Db } from './types'

const CREATE_MIGRATIONS_TABLE = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  id         text PRIMARY KEY,
  checksum   text NOT NULL,
  applied_at timestamptz NOT NULL DEFAULT now()
)`

export interface Migration {
  /** Tên file không có `.sql`, ví dụ `001_init`. */
  id: string
  sql: string
  /** SHA-256 của toàn bộ nội dung file. */
  checksum: string
}

/** Đọc mọi file `.sql` trong `dir`, sắp xếp theo tên. */
export async function loadMigrations(dir: string): Promise<Migration[]> {
  const entries = await readdir(dir)
  const files = entries.filter((f) => /^\d+.*\.sql$/.test(f)).sort()

  const migrations: Migration[] = []
  for (const file of files) {
    const sql = await readFile(path.join(dir, file), 'utf8')
    migrations.push({
      id: file.replace(/\.sql$/, ''),
      sql,
      checksum: createHash('sha256').update(sql).digest('hex'),
    })
  }
  return migrations
}

/**
 * Áp dụng mọi migration chưa chạy.
 *
 * @returns Danh sách `id` vừa được apply (rỗng nếu đã up-to-date).
 * @throws Nếu một migration lỗi, hoặc nếu file đã apply bị sửa nội dung.
 */
export async function migrate(
  db: Db,
  dir: string,
  log: (message: string) => void = () => {},
): Promise<string[]> {
  await db.exec(CREATE_MIGRATIONS_TABLE)

  const migrations = await loadMigrations(dir)
  const existing = await db.query<{ id: string; checksum: string }>(
    'SELECT id, checksum FROM schema_migrations',
  )
  const applied = new Map(existing.rows.map((row) => [row.id, row.checksum]))

  // Kiểm tra drift TRƯỚC khi apply — nếu không, ta có thể đã apply vài file
  // mới rồi mới phát hiện file cũ bị sửa.
  const drifted = migrations
    .filter((m) => applied.has(m.id) && applied.get(m.id) !== m.checksum)
    .map((m) => m.id)
  if (drifted.length > 0) {
    throw new Error(
      `Migration da apply nhung bi sua noi dung: ${drifted.join(', ')}. ` +
        'Tao migration moi thay vi sua file cu.',
    )
  }

  const appliedNow: string[] = []
  for (const migration of migrations) {
    if (applied.has(migration.id)) continue

    await db.transaction(async (tx) => {
      // `exec` vì file có nhiều statement — `query` sẽ báo
      // "cannot insert multiple commands into a prepared statement".
      await tx.exec(migration.sql)
      await tx.query('INSERT INTO schema_migrations (id, checksum) VALUES ($1, $2)', [
        migration.id,
        migration.checksum,
      ])
    })

    appliedNow.push(migration.id)
    log(`apply ${migration.id}`)
  }

  return appliedNow
}
