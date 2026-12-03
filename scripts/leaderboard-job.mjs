#!/usr/bin/env node
/**
 * Tính lại bảng xếp hạng tuần từ bảng `games` — nguồn sự thật.
 *
 *   docker compose --profile tools run --rm jobs node scripts/leaderboard-job.mjs
 *   docker compose --profile tools run --rm jobs node scripts/leaderboard-job.mjs --weeks 20
 *
 * ── Vì sao cần ──────────────────────────────────────────────────────────────
 * `recordGameResult` chỉ CỘNG DỒN (`wins = wins + 1`) và không idempotent. Trước
 * bản sửa bug #1 (2026-12-03), bốn đường kết thúc ván không gọi ghi sổ: claim_win,
 * sweep 10 phút, reconcile sau restart, REST /moves của phòng đánh theo lượt.
 *
 * Đo trên DB thật:
 *   tuần 2026-11-30: bảng ghi 2032 ván / thực tế 2423  (thiếu 391)
 *   tuần 2026-11-23: bảng ghi   24 ván / thực tế   90  (thiếu 66 — 73%)
 *
 * WCM đã có `recomputeWcm` (idempotent) từ trước; bảng xếp hạng thì chưa, nên
 * số thiếu đó không có đường sửa. Script này là đường đó.
 *
 * Chạy lại nhiều lần vô hại: mỗi tuần trong cửa sổ được xoá rồi ghi lại toàn bộ
 * từ `games`. Tuần ngoài cửa sổ không bị đụng.
 *
 * Logic nằm ở `src/server/repo/leaderboard.ts` — script chỉ là lớp CLI, KHÔNG SQL.
 */

import pg from 'pg'
import { createPgDb } from '../dist/server/db/pg-adapter.js'
import { recomputeLeaderboard } from '../dist/server/repo/leaderboard.js'

const url = process.env.DATABASE_URL
if (url === undefined || url.length === 0) {
  console.error('Cần DATABASE_URL (xem .env / docs/deploy.md).')
  process.exit(1)
}

const weeksArg = process.argv.indexOf('--weeks')
const weeks = weeksArg >= 0 ? Number(process.argv[weeksArg + 1] ?? 8) : 8
if (!Number.isInteger(weeks) || weeks < 1) {
  console.error('--weeks phải là số nguyên >= 1')
  process.exit(2)
}

const pool = new pg.Pool({ connectionString: url, max: 2 })
const db = createPgDb(pool)

try {
  const result = await recomputeLeaderboard(db, new Date(), weeks)
  // JSON một dòng — NFR-O1: cron ghi log chung, không in bảng.
  console.log(JSON.stringify({
    event: 'leaderboard.recomputed',
    weeks: result.weeks,
    rows: result.rows,
    from: result.from,
    to: result.to,
    ts: new Date().toISOString(),
  }))
} catch (err) {
  console.error(JSON.stringify({
    event: 'error.leaderboard_recompute',
    message: err instanceof Error ? err.message : String(err),
    ts: new Date().toISOString(),
  }))
  process.exitCode = 1
} finally {
  await pool.end()
}
