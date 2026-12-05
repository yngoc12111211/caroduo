#!/usr/bin/env node
/**
 * health-check.mjs — kiểm cả 3 tầng sau deploy (story 7-6 D5).
 *
 *   node scripts/health-check.mjs https://caroduo.com
 *
 * Exit 0 = mọi tầng ok. Exit 1 = ít nhất một tầng hỏng (dùng được cho cron
 * cảnh báo hoặc UptimeRobot keyword check).
 *
 * ── Vì sao kiểm cả /metrics chứ không chỉ /health ─────────────────────────
 * `/health` trả 200 kể cả khi request đang bị lỗi hàng loạt. Đọc
 * `caroduo_request_errors_total` mới biết app có đang hỏng nghiệp vụ không.
 *
 * ── Vì sao không dùng dependency ──────────────────────────────────────────
 * Node 22 có `fetch` sẵn. Script này phải chạy được trên VPS chỉ có Node, kể cả
 * khi `node_modules` chưa cài.
 */

const DEFAULT_TIMEOUT_MS = 10_000

/** Kiểm tra một URL trả 2xx và (tuỳ chọn) chứa chuỗi mong đợi. */
export async function checkEndpoint(url, { fetchImpl = fetch, timeoutMs = DEFAULT_TIMEOUT_MS, expect } = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetchImpl(url, { signal: controller.signal })
    const body = await response.text()
    if (response.status < 200 || response.status >= 300) {
      return { name: url, ok: false, detail: `HTTP ${response.status}` }
    }
    if (expect !== undefined && !body.includes(expect)) {
      return { name: url, ok: false, detail: `thiếu "${expect}"` }
    }
    return { name: url, ok: true, detail: `HTTP ${response.status}`, body }
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err)
    return { name: url, ok: false, detail }
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Đọc `caroduo_request_errors_total` từ body Prometheus-lite.
 * Trả `null` nếu không tìm thấy (không phải lỗi — chỉ là không đọc được).
 */
export function parseErrorsTotal(body) {
  const match = /^caroduo_request_errors_total\s+(\d+)$/m.exec(body)
  return match === null ? null : Number(match[1])
}

/**
 * Kiểm `/metrics` — tầng DUY NHẤT cho biết app có đang hỏng nghiệp vụ không.
 *
 * ── Vì sao không dùng `checkEndpoint` với 1 keyword ────────────────────────
 * Đây là lỗi đã có trong bản trước: script chỉ grep `caroduo_wcm_week`, nên
 * một app ĐÃ MẤT counter lỗi (hỏng đúng phần monitoring cần nhất) vẫn báo
 * `4/4 tầng ok`. Chính header của file này giải thích rằng `/health` trả 200
 * kể cả khi request đang lỗi hàng loạt — vậy mà không đọc counter lỗi.
 *
 * Nay bắt buộc CẢ HAI: `caroduo_wcm_week` (route còn phục vụ) VÀ
 * `caroduo_request_errors_total` (còn đo được lỗi). Thiếu counter lỗi ⇒ hỏng,
 * vì "không đo được" khác "đo ra 0".
 */
export async function checkMetrics(url, options = {}) {
  const result = await checkEndpoint(url, options)
  if (!result.ok) return { ...result, errorsTotal: null }

  const body = result.body ?? ''
  if (!body.includes('caroduo_wcm_week')) {
    return { name: url, ok: false, detail: 'thiếu "caroduo_wcm_week"', errorsTotal: null }
  }
  const errorsTotal = parseErrorsTotal(body)
  if (errorsTotal === null) {
    return {
      name: url,
      ok: false,
      detail: 'thiếu "caroduo_request_errors_total" — không đo được lỗi nghiệp vụ',
      errorsTotal: null,
    }
  }
  return { ...result, errorsTotal }
}

export async function runHealthCheck(baseUrl, options = {}) {
  const base = baseUrl.replace(/\/$/, '')
  const results = []

  results.push(await checkEndpoint(`${base}/health`, options))
  results.push(await checkEndpoint(`${base}/rules`, { ...options, expect: 'Luật caro' }))
  results.push(await checkMetrics(`${base}/metrics`, options))
  results.push(await checkEndpoint(`${base}/robots.txt`, { ...options, expect: 'Sitemap:' }))

  return results
}

async function main() {
  const baseUrl = process.argv[2]
  if (baseUrl === undefined) {
    console.error('Dùng: node scripts/health-check.mjs https://caroduo.com')
    process.exit(2)
  }

  const results = await runHealthCheck(baseUrl)
  let failed = 0
  for (const result of results) {
    const mark = result.ok ? '✓' : '✗'
    console.log(`${mark} ${result.name} — ${result.detail}`)
    if (!result.ok) failed += 1
  }

  if (failed > 0) {
    console.error(`\n${failed}/${results.length} tầng HỎNG`)
    process.exit(1)
  }
  console.log(`\n${results.length}/${results.length} tầng ok`)
}

// Chỉ tự chạy khi gọi trực tiếp — import trong test không kích hoạt main().
// Dùng pathToFileURL thay vì ghép chuỗi thủ công: trên Windows `argv[1]` là
// `C:\...`, ghép thành `file://C:/...` (thiếu dấu /) nên CLI KHÔNG BAO GIỜ chạy.
import { pathToFileURL } from 'node:url'
if (
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await main()
}
