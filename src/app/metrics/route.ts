/**
 * GET /metrics — story 7-2 D3. text/plain, Prometheus-lite, KHÔNG PII.
 *
 * Monitoring (UptimeRobot 7-6) gọi route này — public nhưng chỉ trả số tổng hợp.
 * DB chưa cấu hình (ENV1) ⇒ WCM = 0 thay vì 500.
 */

import { getDb } from '../../server/db/pool'
import { ERROR_WINDOW_MS, errorRate, snapshot } from '../../server/repo/metrics'
import {
  wcmForWeek,
  wcmLast7Days,
  wcmPrevious7Days,
} from '../../server/repo/wcm'

export const dynamic = 'force-dynamic'

export async function GET() {
  const snap = snapshot()
  let wcm = 0
  let wcm7 = 0
  let wcmPrev7 = 0
  if ((process.env.DATABASE_URL ?? '') !== '') {
    try {
      const db = getDb()
      wcm = await wcmForWeek(db)
      wcm7 = await wcmLast7Days(db)
      wcmPrev7 = await wcmPrevious7Days(db)
    } catch {
      // Monitoring không được làm crash app — trả 0 + vẫn 200.
      wcm = 0
      wcm7 = 0
      wcmPrev7 = 0
    }
  }

  // -1 = chưa có request trong cửa sổ (khác với 0 = có request, không lỗi).
  const rate = errorRate()
  const lines: string[] = [
    '# HELP caroduo_requests_total Số request đã ghi nhận',
    `caroduo_requests_total ${snap.requests}`,
    `caroduo_request_errors_total ${snap.errors}`,
    `caroduo_request_duration_p50_ms ${snap.p50Ms}`,
    `caroduo_request_duration_p95_ms ${snap.p95Ms}`,
    `caroduo_request_duration_p99_ms ${snap.p99Ms}`,
    `caroduo_metrics_buffered ${snap.buffered}`,
    `caroduo_error_rate_5m ${rate === null ? -1 : rate.toFixed(6)}`,
    `caroduo_error_window_ms ${ERROR_WINDOW_MS}`,
    `caroduo_wcm_week ${wcm}`,
    `caroduo_wcm_last7 ${wcm7}`,
    `caroduo_wcm_prev7 ${wcmPrev7}`,
  ]
  for (const [route, count] of Object.entries(snap.byRoute).sort(([a], [b]) => a.localeCompare(b))) {
    lines.push(`caroduo_requests_by_route{route="${route.replace(/"/g, '')}"} ${count}`)
  }

  return new Response(`${lines.join('\n')}\n`, {
    status: 200,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  })
}
