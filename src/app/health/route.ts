/**
 * GET /health — story 7-6 D3. UptimeRobot gọi endpoint này.
 *
 * ── Trả 503 khi DB chết ──────────────────────────────────────────────────
 * App sống mà DB chết = không chơi được. Trả 200 lúc đó là nói dối monitoring.
 *
 * ── Không lộ hạ tầng ─────────────────────────────────────────────────────
 * Chỉ `status` + `db`. KHÔNG version, commit, hostname, tên DB, thông điệp lỗi
 * gốc (có thể chứa host/user trong connection string).
 */

import { getDb } from '../../server/db/pool'
import { dbHealthy } from '../../server/repo/health'

export const dynamic = 'force-dynamic'

export async function GET() {
  const configured = (process.env.DATABASE_URL ?? '') !== ''
  if (!configured) {
    // ENV1 (chưa cấu hình DB) — app vẫn phục vụ trang tĩnh được.
    return json({ status: 'ok', db: 'skipped' }, 200)
  }

  const db = await dbHealthy(getDb())
  if (db === 'error') {
    return json({ status: 'degraded', db: 'error' }, 503)
  }
  return json({ status: 'ok', db: 'ok' }, 200)
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}
