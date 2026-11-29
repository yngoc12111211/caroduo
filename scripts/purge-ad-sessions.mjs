#!/usr/bin/env node
/**
 * Dọn `ad_reward_sessions` hết hạn (bỏ xem ad giữa chừng).
 *
 *   pnpm build:ws && node scripts/purge-ad-sessions.mjs
 *
 * `openRewardSession` chỉ dọn session cũ của CHÍNH player đang xin session
 * mới — người không quay lại thì session nằm mãi. Chạy script này bằng cron
 * trên VPS (xem docs/deploy.md) để bảng không phình vô hạn.
 *
 * Chỉ xoá session `completed_at IS NULL` và quá `AD_SESSION_TTL_MS`.
 * KHÔNG xoá `ad_rewards` — reward đã cấp là dữ liệu tính cap.
 */

import pg from 'pg'
import { purgeExpiredSessions } from '../dist/server/repo/ad-sessions.js'

const url = process.env.DATABASE_URL
if (url === undefined || url.length === 0) {
  console.error('Cần DATABASE_URL (xem .env / docs/deploy.md).')
  process.exit(1)
}

const pool = new pg.Pool({ connectionString: url })
const db = {
  query: async (sql, params = []) => {
    const r = await pool.query(sql, params)
    return { rows: r.rows }
  },
  exec: async (sql) => { await pool.query(sql) },
  transaction: async () => { throw new Error('không cần transaction ở script này') },
}

try {
  const purged = await purgeExpiredSessions(db)
  console.log(`Đã xoá ${purged} reward session hết hạn.`)
} catch (e) {
  console.error('PURGE CRASH:', e instanceof Error ? e.message : String(e))
  process.exitCode = 1
} finally {
  await pool.end()
}
