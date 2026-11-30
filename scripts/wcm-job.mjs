#!/usr/bin/env node
/**
 * NFR-O4 — job tính lại WCM mỗi giờ.
 *
 *   docker compose --profile tools run --rm jobs node scripts/wcm-job.mjs
 *   # hoặc trên host (đã build dist + export DATABASE_URL):
 *   pnpm wcm:job
 *
 * Khác `recordWcm` (gọi inline lúc ván kết thúc): job này **recompute từ bảng
 * games** nên chạy lại nhiều lần không nhân đôi, và sửa được ván bị sót khi
 * gateway crash. Logic nằm ở `src/server/repo/wcm-backfill.ts` — script này
 * chỉ là lớp CLI, KHÔNG copy SQL.
 *
 * Exit 0 = thành công. Exit 1 = DB lỗi / không đọc được DATABASE_URL.
 * Exit 2 = sai --lookback.
 */

import pg from 'pg'
import { createPgDb } from '../dist/server/db/pg-adapter.js'
import { DEFAULT_LOOKBACK_DAYS, recomputeWcm } from '../dist/server/repo/wcm-backfill.js'

const url = process.env.DATABASE_URL
if (url === undefined || url.length === 0) {
  console.error('Cần DATABASE_URL (xem .env / docs/deploy.md).')
  process.exit(1)
}

const lookbackArg = process.argv.indexOf('--lookback')
const lookback = lookbackArg >= 0
  ? Number(process.argv[lookbackArg + 1] ?? DEFAULT_LOOKBACK_DAYS)
  : DEFAULT_LOOKBACK_DAYS
if (!Number.isInteger(lookback) || lookback < 1) {
  console.error('--lookback phải là số nguyên >= 1')
  process.exit(2)
}

const pool = new pg.Pool({ connectionString: url, max: 2 })
// Dùng adapter production thật (có transaction khoá 1 connection) thay vì bọc
// tay — recomputeWcm chạy trong transaction để tránh cửa sổ wcm_daily rỗng.
const db = createPgDb(pool)

try {
  const result = await recomputeWcm(db, new Date(), lookback)
  console.log(
    `WCM recomputed ${result.from}..${result.to}: ${result.matches} trận / ${result.days} ngày.`,
  )
} catch (e) {
  console.error('WCM JOB CRASH:', e instanceof Error ? e.message : String(e))
  process.exitCode = 1
} finally {
  await pool.end()
}
