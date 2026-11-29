#!/usr/bin/env node
/**
 * F-12 AC2 — đo AI win rate từ ván NGƯỜI THẬT trên production/staging.
 *
 *   pnpm build:ws && node scripts/ai-winrate.mjs 30
 *
 * Đọc dist/server/repo/ai-winrate.js (SQL ở repo, I3). Không ghi DB.
 * Kết quả 40–60% là AC2; nằm ngoài ⇒ cần tune calibration (6-5).
 */

import pg from 'pg'
import { aiWinRate } from '../dist/server/repo/ai-winrate.js'

const DAYS = Number(process.argv[2] ?? 0)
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
  transaction: async (fn) => {
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const tx = {
        query: async (sql, params = []) => {
          const r = await client.query(sql, params)
          return { rows: r.rows }
        },
        exec: async (sql) => { await client.query(sql) },
        transaction: async () => { throw new Error('nested') },
      }
      const result = await fn(tx)
      await client.query('COMMIT')
      return result
    } catch (e) {
      await client.query('ROLLBACK')
      throw e
    } finally {
      client.release()
    }
  },
}

try {
  const r = await aiWinRate(db, { sinceDays: DAYS })
  console.log(`AI win rate (${DAYS === 0 ? 'mọi thời kỳ' : `${DAYS} ngày gần đây`})`)
  console.log(`  ván AI đã xong : ${r.games}`)
  console.log(`  AI thắng       : ${r.aiWins}`)
  console.log(`  người thắng    : ${r.humanWins}`)
  console.log(`  hòa            : ${r.draws}`)
  console.log(`  bỏ cuộc        : ${r.abandoned} (không tính vào rate)`)
  console.log(`  win rate       : ${r.aiWinRate === null ? 'N/A' : `${(r.aiWinRate * 100).toFixed(1)}%`}`)
  console.log(`\n${r.aiWinRate === null ? 'CHƯA ĐỦ MẪU' : r.inTargetBand ? 'PASS — nằm trong dải 40–60%' : 'FAIL — ngoài dải 40–60%, cần tune calibration'}`)
  if (r.aiWinRate !== null && !r.inTargetBand) process.exit(1)
} finally {
  await pool.end()
}
