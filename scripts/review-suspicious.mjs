#!/usr/bin/env node
/**
 * F-20 AC4 — liệt kê các cờ bất thường để NGƯỜI review thủ công.
 *
 *   pnpm build:ws && node scripts/review-suspicious.mjs [limit]
 *
 * Chỉ chạy trên máy có DATABASE_URL (operator). KHÔNG tự ban, KHÔNG sửa DB.
 * UUID bị mask 8 ký tự đầu để log/tracking không lộ định danh đầy đủ.
 */

import pg from 'pg'
import { recentSuspiciousFlags } from '../dist/server/repo/suspicious.js'

const LIMIT = Number(process.argv[2] ?? 50)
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
}

try {
  const flags = await recentSuspiciousFlags(db, LIMIT)
  console.log(`Cờ bất thường gần đây (tối đa ${LIMIT}): ${flags.length}`)
  for (const f of flags) {
    console.log(`  player=${f.playerId.slice(0, 8)}… game=${f.gameId.slice(0, 8)}… ` +
      `streak=${f.winStreak} window=${Math.round(f.windowMs / 1000)}s`)
  }
  if (flags.length === 0) console.log('  (không có)')
  console.log('\nChỉ ĐÁNH DẤU để review thủ công — hệ thống KHÔNG tự ban/khoá player.')
} finally {
  await pool.end()
}
