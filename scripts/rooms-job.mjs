#!/usr/bin/env node
/**
 * Dọn phòng trống hết hạn — F-03 AC4 (phòng trống quá 30 phút thì hủy).
 *
 *   docker compose --profile tools run --rm jobs node scripts/rooms-job.mjs
 *   # hoặc trên host (đã build dist + export DATABASE_URL):
 *   pnpm rooms:job
 *
 * ── Vì sao file này phải tồn tại ────────────────────────────────────────────
 * `expireStaleRooms` có từ story 3-2 nhưng KHÔNG có caller nào trong production:
 * chỉ test nhắc tới nó, và story ghi "job cron ở story 7-x" nhưng chưa ai làm.
 * Hệ quả (đo 2026-12-03 trên DB thật):
 *
 *   - Phòng "Đang chờ đối thủ" không ai vào nằm mãi ở `status='waiting'`.
 *   - `idx_rooms_code_active` (partial, WHERE status IN ('waiting','playing'))
 *     giữ mã đó vĩnh viễn ⇒ 900.000 mã cạn dần. Ở 15.000 ván/tuần, hết mã sau
 *     ~11 tháng; mỗi phòng bỏ hoang làm nhanh hơn.
 *
 * ── Hai lớp chạy ───────────────────────────────────────────────────────────
 * Gateway cũng gọi `expireStaleRooms` in-process mỗi 10 phút. Script này là lưới
 * thứ hai cho trường hợp gateway chết / chưa restart sau deploy — và là cách
 * duy nhất nếu ai đó chạy app không kèm gateway.
 *
 * Idempotent: chỉ đụng `waiting` quá `expires_at` và KHÔNG có game. Chạy 2 lần
 * liên tiếp, lần hai trả `expired: 0`.
 *
 * Logic nằm ở `src/server/repo/rooms.ts` — script chỉ là lớp CLI, KHÔNG copy SQL.
 */

import pg from 'pg'
import { createPgDb } from '../dist/server/db/pg-adapter.js'
import { expireStaleRooms, abandonStaleGames } from '../dist/server/repo/rooms.js'

const url = process.env.DATABASE_URL
if (url === undefined || url.length === 0) {
  console.error('Cần DATABASE_URL (xem .env / docs/deploy.md).')
  process.exit(1)
}

const pool = new pg.Pool({ connectionString: url })
const db = createPgDb(pool)

try {
  const now = new Date()
  const expired = await expireStaleRooms(db, now)
  // Ván kẹt không có đường kết thúc (thiếu người chơi / ván AI bỏ dở) — xem
  // `abandonStaleGames`. Cùng cửa job để cron chỉ cần một dòng.
  const abandoned = await abandonStaleGames(db, now)
  // Log JSON một dòng — NFR-O1: cron ghi vào log chung, không in bảng.
  console.log(JSON.stringify({
    event: 'rooms.expired',
    expired: expired.expired,
    abandoned: abandoned.abandoned,
    roomsClosed: abandoned.roomsClosed,
    ts: new Date().toISOString(),
  }))
} catch (err) {
  console.error(JSON.stringify({
    event: 'error.rooms_expire',
    message: err instanceof Error ? err.message : String(err),
    ts: new Date().toISOString(),
  }))
  process.exitCode = 1
} finally {
  await pool.end()
}
