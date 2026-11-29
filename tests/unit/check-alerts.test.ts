/**
 * NFR-O5 — alert khi error rate > 5%/5phút hoặc WCM giảm > 30%.
 * Test hàm thuần + CLI exit code bằng HTTP server thật (như health-check).
 */

import { describe, it, expect, afterEach } from 'vitest'
import { createServer, type Server } from 'node:http'
import { execFile } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  ERROR_RATE_THRESHOLD,
  WCM_DROP_THRESHOLD,
  evaluateAlerts,
  fetchMetrics,
  parseMetrics,
  runAlertCheck,
  shouldSendAlert,
} from '../../scripts/check-alerts.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const script = path.join(root, 'scripts/check-alerts.mjs')

const HEALTHY = [
  'caroduo_wcm_week 12',
  'caroduo_error_rate_5m 0.010000', // 1%
  'caroduo_wcm_last7 100',
  'caroduo_wcm_prev7 100',
  '',
].join('\n')

function fakeFetch(routes: Record<string, { status: number; body: string }>) {
  return async (url: string) => {
    const key = new URL(url).pathname
    const response = routes[key] ?? { status: 404, body: 'not found' }
    return { status: response.status, text: async () => response.body }
  }
}

function runCli(args: string[]) {
  return new Promise<{ code: number; stdout: string; stderr: string }>((resolve) => {
    const child = execFile(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' })
    let stdout = ''
    let stderr = ''
    child.stdout?.on('data', (chunk: string) => { stdout += chunk })
    child.stderr?.on('data', (chunk: string) => { stderr += chunk })
    child.on('close', (code) => resolve({ code: code ?? -1, stdout, stderr }))
  })
}

describe('parseMetrics', () => {
  it('đọc số, bỏ comment và nhãn route', () => {
    const parsed = parseMetrics([
      '# HELP caroduo_requests_total Số request',
      'caroduo_requests_total 42',
      'caroduo_requests_by_route{route="/api/rooms/:code"} 7',
      'caroduo_error_rate_5m 0.051234',
      'dòng rác',
      '',
    ].join('\n'))
    expect(parsed).toEqual({
      caroduo_requests_total: 42,
      caroduo_requests_by_route: 7,
      caroduo_error_rate_5m: 0.051234,
    })
  })
})

describe('evaluateAlerts — 2 ngưỡng NFR-O5', () => {
  it('error rate 5.1% > 5% ⇒ báo', () => {
    const alerts = evaluateAlerts({ caroduo_error_rate_5m: 0.051 })
    expect(alerts.map((a: { code: string }) => a.code)).toContain('error_rate_high')
  })

  it('error rate đúng 5% KHÔNG báo (ngưỡng là > 5%)', () => {
    expect(evaluateAlerts({ caroduo_error_rate_5m: ERROR_RATE_THRESHOLD })).toEqual([])
  })

  it('error rate -1 (chưa có request) KHÔNG báo động giả', () => {
    expect(evaluateAlerts({ caroduo_error_rate_5m: -1 })).toEqual([])
  })

  it('WCM giảm 31% ⇒ báo', () => {
    const alerts = evaluateAlerts({ caroduo_wcm_last7: 69, caroduo_wcm_prev7: 100 })
    expect(alerts.map((a: { code: string }) => a.code)).toContain('wcm_drop')
  })

  it('WCM giảm đúng 30% KHÔNG báo', () => {
    const alerts = evaluateAlerts({
      caroduo_wcm_last7: 70,
      caroduo_wcm_prev7: 100,
    })
    expect(alerts.map((a: { code: string }) => a.code)).not.toContain('wcm_drop')
    expect(WCM_DROP_THRESHOLD).toBe(0.30)
  })

  it('baseline = 0 (tuần trước chưa có ván) KHÔNG báo', () => {
    expect(evaluateAlerts({ caroduo_wcm_last7: 0, caroduo_wcm_prev7: 0 })).toEqual([])
  })

  it('thiếu metric ⇒ không báo (để metrics-unreachable lo phần mạng)', () => {
    expect(evaluateAlerts({})).toEqual([])
  })
})

describe('shouldSendAlert — chống spam webhook', () => {
  const now = 1_000_000_000
  it('lần đầu ⇒ gửi', () => {
    expect(shouldSendAlert(['wcm_drop'], null, now)).toBe(true)
  })
  it('cùng mã trong cooldown ⇒ bỏ qua', () => {
    expect(shouldSendAlert(['wcm_drop'], { codes: 'wcm_drop', at: now - 1000 }, now)).toBe(false)
  })
  it('hết cooldown ⇒ gửi lại', () => {
    expect(shouldSendAlert(['wcm_drop'], { codes: 'wcm_drop', at: now - 3_600_001 }, now)).toBe(true)
  })
  it('đổi mã alert ⇒ gửi ngay', () => {
    expect(shouldSendAlert(['error_rate_high'], { codes: 'wcm_drop', at: now }, now)).toBe(true)
  })
  it('không có alert ⇒ không gửi', () => {
    expect(shouldSendAlert([], null, now)).toBe(false)
  })
})

describe('fetchMetrics / runAlertCheck', () => {
  it('đọc /metrics thành công, không alert', async () => {
    const result = await runAlertCheck('https://x/', {
      fetchImpl: fakeFetch({ '/metrics': { status: 200, body: HEALTHY } }),
    })
    expect(result.ok).toBe(true)
    expect(result.alerts).toEqual([])
  })

  it('metrics có lỗi 6% ⇒ trả alert', async () => {
    const body = HEALTHY.replace('0.010000', '0.060000')
    const result = await runAlertCheck('https://x', {
      fetchImpl: fakeFetch({ '/metrics': { status: 200, body } }),
    })
    expect(result.alerts.map((a: { code: string }) => a.code)).toEqual(['error_rate_high'])
  })

  it('mạng chết ⇒ ok:false, KHÔNG ném', async () => {
    const result = await fetchMetrics('https://x', {
      fetchImpl: async () => { throw new Error('ECONNREFUSED') },
    })
    expect(result.ok).toBe(false)
    expect(result.detail).toContain('ECONNREFUSED')
  })
})

describe('CLI exit code (dùng cho cron)', () => {
  let server: Server

  const listen = (body: string, status = 200) =>
    new Promise<void>((resolve) => {
      server = createServer((req, res) => {
        res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8' })
        res.end(req.url === '/metrics' ? body : 'not found')
      })
      server.listen(0, '127.0.0.1', resolve)
    })

  afterEach(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()))
  })

  it('không alert ⇒ exit 0', async () => {
    await listen(HEALTHY)
    const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`
    const { code, stdout } = await runCli([base])
    expect(code).toBe(0)
    expect(stdout).toContain('Không có alert')
  })

  it('có alert ⇒ exit 1', async () => {
    await listen(HEALTHY.replace('0.010000', '0.090000'))
    const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`
    const { code, stdout } = await runCli([base])
    expect(code).toBe(1)
    expect(stdout).toContain('error_rate_high')
    expect(stdout).toContain('9.0%')
  })

  it('/metrics hỏng ⇒ exit 1 (im lặng là nguy hiểm)', async () => {
    await listen('', 503)
    const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`
    const { code, stdout } = await runCli([base])
    expect(code).toBe(1)
    expect(stdout).toContain('metrics_unreachable')
  })

  it('không truyền URL ⇒ exit 2', async () => {
    const { code, stderr } = await runCli([])
    expect(code).toBe(2)
    expect(stderr).toContain('Dùng:')
  })
})
