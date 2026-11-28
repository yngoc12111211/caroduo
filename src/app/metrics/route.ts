/**
 * GET /metrics — story 7-2 D3. text/plain, Prometheus-lite, KHÔNG PII.
 *
 * Monitoring (UptimeRobot 7-6) gọi route này — public nhưng chỉ trả số tổng hợp.
 * DB chưa cấu hình (ENV1) ⇒ WCM = 0 thay vì 500.
 */

import { getDb } from '../../server/db/pool'
import { snapshot } from '../../server/repo/metrics'
import { wcmForWeek } from '../../server/repo/wcm'

export const dynamic = 'force-dynamic'

export async function GET() {
  const snap = snapshot()
  let wcm = 0
  if ((process.env.DATABASE_URL ?? '') !== '') {
    try {
      wcm = await wcmForWeek(getDb())
    } catch {
      // Monitoring không được làm crash app — trả 0 + vẫn 200.
      wcm = 0
    }
  }

  const lines: string[] = [
    '# HELP caroduo_requests_total Số request đã ghi nhận',
    `caroduo_requests_total ${snap.requests}`,
    `caroduo_request_errors_total ${snap.errors}`,
    `caroduo_request_duration_p50_ms ${snap.p50Ms}`,
    `caroduo_request_duration_p95_ms ${snap.p95Ms}`,
    `caroduo_request_duration_p99_ms ${snap.p99Ms}`,
    `caroduo_metrics_buffered ${snap.buffered}`,
    `caroduo_wcm_week ${wcm}`,
  ]
  for (const [route, count] of Object.entries(snap.byRoute).sort(([a], [b]) => a.localeCompare(b))) {
    lines.push(`caroduo_requests_by_route{route="${route.replace(/"/g, '')}"} ${count}`)
  }

  return new Response(`${lines.join('\n')}\n`, {
    status: 200,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  })
}
