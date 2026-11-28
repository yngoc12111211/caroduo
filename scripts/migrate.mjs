#!/usr/bin/env node
/**
 * CLI: `pnpm db:migrate`
 *
 * Chạy migration trên PostgreSQL thật (dùng `DATABASE_URL`).
 *
 * ── Vì sao file này là .mjs, không phải .ts ──────────────────────────────────
 * Nó phải chạy được TRƯỚC khi có bước build nào — kể cả trong container mới
 * khởi động, nơi `dist/` chưa tồn tại. .mjs chạy thẳng bằng node.
 * Nó import `dist/server/db/migrate.js` — bản đã biên dịch bởi `pnpm build:ws`.
 *
 * ⚠️ Gotcha: `Db` cho production phải có `transaction` dùng `pool.connect()`.
 * `pool.query('BEGIN')` không giữ connection → BEGIN và COMMIT rơi vào hai
 * phiên khác nhau. Xem `src/server/db/pg-adapter.ts`.
 */
import pg from 'pg'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// Nạp .env thủ công — tránh thêm dependency `dotenv` chỉ cho việc này.
function loadEnvFile() {
  const candidates = ['.env.local', '.env']
  for (const name of candidates) {
    try {
      const content = readFileSync(path.join(repoRoot, name), 'utf8')
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim()
        if (!line || line.startsWith('#')) continue
        const eq = line.indexOf('=')
        if (eq === -1) continue
        const key = line.slice(0, eq).trim()
        let value = line.slice(eq + 1).trim()
        if (
          (value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))
        ) {
          value = value.slice(1, -1)
        }
        if (!(key in process.env)) process.env[key] = value
      }
      return name
    } catch {
      // File không tồn tại — thử file tiếp theo.
    }
  }
  return null
}

const envFile = loadEnvFile()
const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  console.error('LỖI: thiếu DATABASE_URL.')
  console.error(`  Đã thử đọc: ${envFile ?? '(không tìm thấy .env)'}`)
  console.error('  Tạo .env từ .env.example: cp .env.example .env')
  process.exit(1)
}

const migrationsDir = path.join(repoRoot, 'db/migrations')
const distDir = path.join(repoRoot, 'dist/server/db')
const toUrl = (p) => `file://${p.replace(/\\/g, '/')}`

let migrate
let createPgDb
try {
  // Dùng bản ĐÃ BIÊN DỊCH của code production — không copy lại logic ở đây.
  // Trước đó file này tự viết lại createPgDb, tạo hai nguồn sự thật có thể lệch nhau.
  ;({ migrate } = await import(toUrl(path.join(distDir, 'migrate.js'))))
  ;({ createPgDb } = await import(toUrl(path.join(distDir, 'pg-adapter.js'))))
} catch (err) {
  console.error('LỖI: không import được code đã biên dịch trong dist/server/db/')
  console.error(`  Đường dẫn: ${distDir}`)
  console.error('  Chạy `pnpm build:ws` trước, hoặc dùng `pnpm db:migrate` (đã tự build).')
  console.error(`  Chi tiết: ${err.message}`)
  process.exit(1)
}

const pool = new pg.Pool({ connectionString: databaseUrl, max: 4 })
const db = createPgDb(pool)

// Che mật khẩu khi in ra log.
function safeUrl(url) {
  try {
    const u = new URL(url)
    if (u.password) u.password = '***'
    return u.toString()
  } catch {
    return '(không parse được URL)'
  }
}

console.log(`Migration: ${safeUrl(databaseUrl)}`)
console.log(`Thư mục:   ${migrationsDir}`)

try {
  const applied = await migrate(db, migrationsDir, (message) => console.log(`  ${message}`))
  if (applied.length === 0) {
    console.log('Không có migration mới. Database đã up-to-date.')
  } else {
    console.log(`Xong: đã apply ${applied.length} migration.`)
  }
} catch (err) {
  console.error(`\nLỖI migration: ${err.message}`)
  process.exitCode = 1
} finally {
  await pool.end()
}
