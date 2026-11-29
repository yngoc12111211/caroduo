#!/usr/bin/env node
/**
 * check-alerts.mjs — NFR-O5: đánh giá ngưỡng cảnh báo từ `/metrics`.
 *
 *   node scripts/check-alerts.mjs https://caroduo.com
 *   ALERT_WEBHOOK_URL=https://... node scripts/check-alerts.mjs https://caroduo.com --state ./alerts-state.json
 *
 * Ngưỡng (PRD 9.5 NFR-O5):
 *   - tỉ lệ lỗi > 5% trong cửa sổ 5 phút (caroduo_error_rate_5m)
 *   - WCM 7 ngày giảm > 30% so với 7 ngày trước (caroduo_wcm_last7 / prev7)
 *
 * Exit 0 = không có alert. Exit 1 = có alert HOẶC không đọc được /metrics
 * (monitoring chết thì cũng phải báo — im lặng là nguy hiểm nhất).
 * Exit 2 = thiếu URL.
 *
 * ── Không dependency ────────────────────────────────────────────────────────
 * Chạy được trên VPS chỉ có Node, kể cả khi `node_modules` chưa cài. Webhook
 * là tuỳ chọn: dùng chung được với Telegram Bot (đưa chat_id trong URL) hoặc
 * Slack incoming webhook — chỉ cần nhận POST JSON có field `text`.
 *
 * ── Không spam ──────────────────────────────────────────────────────────────
 * `--state` lưu mã alert gần nhất; cùng một tập mã trong `ALERT_COOLDOWN_MS`
 * (mặc định 1 giờ) sẽ không gửi lại webhook. Exit code vẫn phản ánh sự cố.
 */

import { readFileSync, writeFileSync, renameSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const ERROR_RATE_THRESHOLD = 0.05
export const WCM_DROP_THRESHOLD = 0.30
export const DEFAULT_COOLDOWN_MS = 60 * 60_000
const DEFAULT_TIMEOUT_MS = 10_000

/**
 * Đọc body Prometheus-lite thành map số. Bỏ comment, bỏ nhãn `{...}` để tránh
 * lẫn cả route label vào key. Dòng sai format bị bỏ qua (không làm crash cron).
 */
export function parseMetrics(body) {
  const out = {}
  for (const raw of body.split('\n')) {
    const line = raw.trim()
    if (line === '' || line.startsWith('#')) continue
    const match = /^([a-zA-Z_]\w*)(?:\{[^}]*\})?\s+(-?\d+(?:\.\d+)?)$/.exec(line)
    if (match !== null) out[match[1]] = Number(match[2])
  }
  return out
}

/**
 * Đánh giá 2 ngưỡng NFR-O5. Hàm thuần — không fetch, không env, không README.
 * `caroduo_error_rate_5m = -1` nghĩa là "chưa có request trong cửa sổ" ⇒ bỏ qua,
 * KHÔNG báo động giả lúc app vừa boot. WCM chỉ so khi baseline > 0 (không chia
 * cho 0, không báo "giảm 100%" khi tuần trước chưa có ván nào).
 */
export function evaluateAlerts(metrics) {
  const alerts = []

  const rate = metrics.caroduo_error_rate_5m
  if (typeof rate === 'number' && rate >= 0 && rate > ERROR_RATE_THRESHOLD) {
    alerts.push({
      code: 'error_rate_high',
      severity: 'critical',
      message: `Tỉ lệ lỗi 5 phút ${(rate * 100).toFixed(1)}% > 5%`,
      value: rate,
      threshold: ERROR_RATE_THRESHOLD,
    })
  }

  const current = metrics.caroduo_wcm_last7
  const previous = metrics.caroduo_wcm_prev7
  if (typeof current === 'number' && current >= 0 &&
      typeof previous === 'number' && previous > 0) {
    const drop = (previous - current) / previous
    if (drop > WCM_DROP_THRESHOLD) {
      alerts.push({
        code: 'wcm_drop',
        severity: 'warning',
        message: `WCM 7 ngày ${current} (tuần trước ${previous}) giảm ${(drop * 100).toFixed(1)}% > 30%`,
        value: drop,
        threshold: WCM_DROP_THRESHOLD,
      })
    }
  }

  return alerts
}

/** Trả true khi nên gửi webhook: khác mã, hoặc đã quá cooldown. */
export function shouldSendAlert(codes, state, nowMs = Date.now(), cooldownMs = DEFAULT_COOLDOWN_MS) {
  const key = [...codes].sort().join(',')
  if (key === '') return false
  if (state === null || typeof state !== 'object') return true
  if (state.codes !== key) return true
  const last = typeof state.at === 'number' ? state.at : 0
  return nowMs - last >= cooldownMs
}

/** Fetch /metrics — trả { ok, body, detail }, KHÔNG ném khi mạng chết. */
export async function fetchMetrics(baseUrl, { fetchImpl = fetch, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const url = `${baseUrl.replace(/\/$/, '')}/metrics`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetchImpl(url, { signal: controller.signal })
    const body = await response.text()
    if (response.status < 200 || response.status >= 300) {
      return { ok: false, body, detail: `HTTP ${response.status}` }
    }
    if (!body.includes('caroduo_wcm_week')) {
      return { ok: false, body, detail: 'thiếu caroduo_wcm_week' }
    }
    return { ok: true, body, detail: `HTTP ${response.status}` }
  } catch (err) {
    return { ok: false, body: '', detail: err instanceof Error ? err.message : String(err) }
  } finally {
    clearTimeout(timer)
  }
}

/** Kết hợp fetch + parse + evaluate cho test và CLI. */
export async function runAlertCheck(baseUrl, options = {}) {
  const fetched = await fetchMetrics(baseUrl, options)
  if (!fetched.ok) return { ok: false, alerts: [], detail: fetched.detail }
  return {
    ok: true,
    alerts: evaluateAlerts(parseMetrics(fetched.body)),
    detail: fetched.detail,
  }
}

function readState(file) {
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8'))
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

function writeState(file, codes, nowMs) {
  const key = [...codes].sort().join(',')
  const tmp = `${file}.tmp`
  writeFileSync(tmp, `${JSON.stringify({ codes: key, at: nowMs })}\n`, 'utf8')
  renameSync(tmp, file)
}

async function sendWebhook(url, alerts, { fetchImpl = fetch, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const text = alerts.map((a) => `[${a.severity}] ${a.message}`).join('\n')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: controller.signal,
    })
    return response.status >= 200 && response.status < 300
      ? { ok: true, detail: `HTTP ${response.status}` }
      : { ok: false, detail: `HTTP ${response.status}` }
  } catch (err) {
    return { ok: false, detail: err instanceof Error ? err.message : String(err) }
  } finally {
    clearTimeout(timer)
  }
}

async function main() {
  const args = process.argv.slice(2)
  const baseUrl = args.find((a) => !a.startsWith('--'))
  if (baseUrl === undefined) {
    console.error('Dùng: node scripts/check-alerts.mjs https://caroduo.com [--state ./alerts-state.json]')
    process.exit(2)
  }

  const stateIndex = args.indexOf('--state')
  const stateFile = stateIndex >= 0 ? args[stateIndex + 1] : undefined
  if (stateIndex >= 0 && (stateFile === undefined || stateFile.startsWith('--'))) {
    console.error('--state cần đường dẫn file')
    process.exit(2)
  }

  const result = await runAlertCheck(baseUrl)
  const problems = result.ok ? result.alerts : [{
    code: 'metrics_unreachable',
    severity: 'critical',
    message: `Không đọc được /metrics: ${result.detail}`,
  }]

  for (const alert of problems) {
    console.log(`✗ [${alert.code}][${alert.severity}] ${alert.message}`)
  }
  if (problems.length === 0) console.log('✓ Không có alert (lỗi < 5%, WCM không giảm > 30%)')

  const webhookUrl = process.env.ALERT_WEBHOOK_URL ?? ''
  if (problems.length > 0 && webhookUrl !== '') {
    const now = Date.now()
    const codes = problems.map((a) => a.code)
    const state = stateFile === undefined ? null : readState(stateFile)
    const cooldown = Number(process.env.ALERT_COOLDOWN_MS ?? DEFAULT_COOLDOWN_MS)
    if (shouldSendAlert(codes, state, now, Number.isFinite(cooldown) ? cooldown : DEFAULT_COOLDOWN_MS)) {
      const sent = await sendWebhook(webhookUrl, problems)
      console.log(`${sent.ok ? '✓' : '✗'} Webhook ${sent.ok ? 'đã gửi' : `LỖI (${sent.detail})`}`)
      if (stateFile !== undefined && sent.ok) writeState(stateFile, codes, now)
    } else {
      console.log('· Webhook bỏ qua (cùng alert trong cooldown)')
    }
  }

  process.exit(problems.length === 0 ? 0 : 1)
}

if (
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await main()
}
