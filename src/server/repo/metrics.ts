/**
 * RED metrics tối giản — story 7-2 D2. KHÔNG thêm dependency (prom-client).
 *
 * ── Ring buffer, không giữ vô hạn ────────────────────────────────────────
 * Server chạy VPS $5/tháng — không được phép tăng RAM theo thời gian uptime.
 * Giữ tối đa `MAX_SAMPLES = 10_000` durations gần nhất; older bị ghi đè.
 * Mọi output đều là số tổng hợp — KHÔNG lưu playerId/IP/room code (NFR-S1).
 */

export const MAX_SAMPLES = 10_000

/**
 * Trần số nhãn route. Mỗi nhãn là 1 key trong object ⇒ không giới hạn thì
 * attacker spam path ngẫu nhiên (`/a1`, `/a2`, …) làm RAM tăng vô hạn — đúng
 * thứ ring buffer ở trên đang cố tránh. Vượt trần thì gom vào `__other__`.
 */
export const MAX_ROUTES = 200
const OTHER_ROUTE = '__other__'

const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi
/** Mã phòng 4–8 chữ số là một path segment (`/api/rooms/333444`). */
const CODE_SEGMENT_RE = /\/\d{4,8}(?=\/|$)/g

/**
 * Chuẩn hoá path thành nhãn ổn định — bắt buộc, vì route thật chứa UUID và mã
 * phòng ⇒ mỗi request 1 nhãn mới, vừa nổ cardinality vừa lộ định danh.
 * `/api/rooms/8f14e45f-…` ⇒ `/api/rooms/:id`; `/api/rooms/333444` ⇒ `/api/rooms/:code`.
 */
export function sanitizeRoute(raw: string): string {
  const pathOnly = raw.split('?')[0] ?? ''
  return pathOnly
    .replace(UUID_RE, ':id')
    .replace(CODE_SEGMENT_RE, '/:code')
    .slice(0, 80)
}

export interface RequestSample {
  readonly route: string
  readonly status: number
  readonly durationMs: number
  readonly atMs: number
}

export interface MetricsSnapshot {
  readonly requests: number
  readonly errors: number
  readonly p50Ms: number
  readonly p95Ms: number
  readonly p99Ms: number
  readonly byRoute: Readonly<Record<string, number>>
  readonly buffered: number
}

/**
 * Cửa sổ 5 phút cho NFR-O5. `durations` ở trên chỉ có duration — không có
 * timestamp ⇒ không thể tính "tỉ lệ lỗi TRONG 5 PHÚT GẦN NHẤT". Ring buffer
 * riêng này lưu (thời điểm, có phải 5xx không) cho tối đa MAX_SAMPLES request
 * gần nhất; vẫn bounded RAM như durations.
 */
export const ERROR_WINDOW_MS = 5 * 60_000

interface ErrorWindowEvent {
  readonly atMs: number
  readonly isError: boolean
}

const durations: number[] = []
const windowEvents: ErrorWindowEvent[] = []
let cursor = 0
let windowCursor = 0
let requests = 0
let errors = 0
const byRoute: Record<string, number> = Object.create(null)

export function recordRequest(sample: RequestSample): void {
  const duration = Number.isFinite(sample.durationMs) && sample.durationMs >= 0
    ? sample.durationMs
    : 0
  requests += 1
  if (sample.status >= 500) errors += 1

  const route = sanitizeRoute(sample.route)
  const known = byRoute[route] !== undefined
  if (known) byRoute[route] = (byRoute[route] ?? 0) + 1
  else if (Object.keys(byRoute).length < MAX_ROUTES) byRoute[route] = 1
  else byRoute[OTHER_ROUTE] = (byRoute[OTHER_ROUTE] ?? 0) + 1

  if (durations.length < MAX_SAMPLES) durations.push(duration)
  else {
    durations[cursor] = duration
    cursor = (cursor + 1) % MAX_SAMPLES
  }

  const event: ErrorWindowEvent = { atMs: sample.atMs, isError: sample.status >= 500 }
  if (windowEvents.length < MAX_SAMPLES) windowEvents.push(event)
  else {
    windowEvents[windowCursor] = event
    windowCursor = (windowCursor + 1) % MAX_SAMPLES
  }
}

/**
 * Tỉ lệ lỗi trong cửa sổ `windowMs` tính đến `nowMs` (NFR-O5: >5%/5 phút).
 * Trả `null` khi không có request nào trong cửa sổ — "không có dữ liệu" KHÔNG
 * phải "0 lỗi" (báo động giả khi app vừa khởi động / không có traffic).
 */
export function errorRate(
  windowMs: number = ERROR_WINDOW_MS,
  nowMs: number = Date.now(),
): number | null {
  let total = 0
  let failed = 0
  const from = nowMs - windowMs
  for (const event of windowEvents) {
    // atMs là thời điểm thực; chấp cả mốc tương lai nhẹ (sai số đồng hồ).
    if (event.atMs < from || event.atMs > nowMs + 1_000) continue
    total += 1
    if (event.isError) failed += 1
  }
  return total === 0 ? null : failed / total
}

function percentile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) return 0
  const idx = Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)
  return sorted[Math.max(0, idx)] ?? 0
}

export function snapshot(): MetricsSnapshot {
  const sorted = [...durations].sort((a, b) => a - b)
  return {
    requests,
    errors,
    p50Ms: percentile(sorted, 0.50),
    p95Ms: percentile(sorted, 0.95),
    p99Ms: percentile(sorted, 0.99),
    byRoute: { ...byRoute },
    buffered: durations.length,
  }
}

/** Dùng trong test — xoá sạch state module-level. */
export function resetMetrics(): void {
  durations.length = 0
  windowEvents.length = 0
  cursor = 0
  windowCursor = 0
  requests = 0
  errors = 0
  for (const key of Object.keys(byRoute)) delete byRoute[key]
}
