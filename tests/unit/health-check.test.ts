/**
 * Story 7-6 AC4 — health-check.mjs phải chạy được trên VPS chỉ có Node.
 *
 * Không dùng dependency (fetch có sẵn từ Node 18+). Test cả hàm thuần lẫn
 * exit code của CLI bằng HTTP server thật — vì exit code là thứ cron/UptimeRobot
 * dùng, test hàm thôi chưa đủ.
 *
 * ⚠️ Dùng `execFile` async, KHÔNG `execFileSync`: sync chặn event loop của
 * worker vitest ⇒ server test không trả lời được ⇒ CLI thấy 4/4 HỎNG dù server
 * vẫn sống (đây là deadlock, không phải lỗi script).
 */

import { describe, it, expect, afterEach } from 'vitest'
import { createServer, type Server } from 'node:http'
import { execFile } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  checkEndpoint,
  checkMetrics,
  parseErrorsTotal,
  runHealthCheck,
} from '../../scripts/health-check.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const script = path.join(root, 'scripts/health-check.mjs')

interface FetchResponse {
  status: number
  body: string
}

function fakeFetch(routes: Record<string, FetchResponse>) {
  return async (url: string) => {
    const key = new URL(url).pathname
    const response = routes[key] ?? { status: 404, body: 'not found' }
    return {
      status: response.status,
      text: async () => response.body,
    }
  }
}

const HEALTHY = {
  '/health': { status: 200, body: '{"status":"ok","db":"ok"}' },
  '/rules': { status: 200, body: '<h1>Luật caro Việt Nam</h1>' },
  '/metrics': {
    status: 200,
    body: 'caroduo_wcm_week 12\ncaroduo_request_errors_total 0\ncaroduo_requests_total 900\n',
  },
  '/robots.txt': { status: 200, body: 'Sitemap: https://caroduo.com/sitemap.xml\n' },
}

/** Chạy CLI, trả { code, stdout, stderr } không ném khi exit != 0. */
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

describe('checkEndpoint', () => {
  it('2xx + có chuỗi mong đợi ⇒ ok', async () => {
    const result = await checkEndpoint('https://x/health', { fetchImpl: fakeFetch(HEALTHY) })
    expect(result.ok).toBe(true)
    expect(result.detail).toContain('200')
  })

  it('500 ⇒ fail kèm HTTP status', async () => {
    const result = await checkEndpoint('https://x/health', {
      fetchImpl: fakeFetch({ '/health': { status: 503, body: 'degraded' } }),
    })
    expect(result.ok).toBe(false)
    expect(result.detail).toBe('HTTP 503')
  })

  it('200 nhưng thiếu keyword ⇒ fail (trả 200 sai nội dung vẫn là hỏng)', async () => {
    const result = await checkEndpoint('https://x/health', {
      fetchImpl: fakeFetch({ '/health': { status: 200, body: 'wrong body' } }),
      expect: 'status',
    })
    expect(result.ok).toBe(false)
    expect(result.detail).toContain('thiếu')
  })

  it('fetch ném lỗi (mạng chết) ⇒ fail, KHÔNG throw', async () => {
    const result = await checkEndpoint('https://x/health', {
      fetchImpl: async () => { throw new Error('ECONNREFUSED') },
    })
    expect(result.ok).toBe(false)
    expect(result.detail).toContain('ECONNREFUSED')
  })
})

describe('parseErrorsTotal', () => {
  it('đọc được counter từ Prometheus-lite', () => {
    expect(parseErrorsTotal('caroduo_request_errors_total 42\n')).toBe(42)
  })

  it('không có counter ⇒ null (không phải lỗi)', () => {
    expect(parseErrorsTotal('caroduo_wcm_week 1\n')).toBeNull()
  })
})

describe('checkMetrics — /metrics phải nói được app có đang hỏng nghiệp vụ không', () => {
  it('/metrics đủ counter ⇒ ok', async () => {
    const result = await checkMetrics('https://x/metrics', { fetchImpl: fakeFetch(HEALTHY) })
    expect(result.ok).toBe(true)
    expect(result.errorsTotal).toBe(0)
  })

  /**
   * Header của script nói rõ: đọc `caroduo_request_errors_total` mới biết app có
   * đang hỏng nghiệp vụ không, "`/health` trả 200 kể cả khi request đang bị lỗi
   * hàng loạt". Nếu body /metrics KHÔNG có counter đó thì script không thể biết
   * — phải là HỎNG, không được báo "4/4 tầng ok".
   */
  it('/metrics thiếu caroduo_request_errors_total ⇒ fail', async () => {
    const result = await checkMetrics('https://x/metrics', {
      fetchImpl: fakeFetch({
        '/metrics': { status: 200, body: 'caroduo_wcm_week 12\ncaroduo_requests_total 900\n' },
      }),
    })
    expect(result.ok).toBe(false)
    expect(result.detail).toContain('caroduo_request_errors_total')
  })

  it('/metrics 200 nhưng không có caroduo_wcm_week ⇒ fail', async () => {
    const result = await checkMetrics('https://x/metrics', {
      fetchImpl: fakeFetch({
        '/metrics': { status: 200, body: 'caroduo_request_errors_total 0\n' },
      }),
    })
    expect(result.ok).toBe(false)
  })

  it('/metrics 500 ⇒ fail kèm HTTP status', async () => {
    const result = await checkMetrics('https://x/metrics', {
      fetchImpl: fakeFetch({ '/metrics': { status: 500, body: 'boom' } }),
    })
    expect(result.ok).toBe(false)
    expect(result.detail).toBe('HTTP 500')
  })
})

describe('runHealthCheck', () => {
  it('kiểm đủ 4 tầng: health / rules / metrics / robots', async () => {
    const results = await runHealthCheck('https://x/', { fetchImpl: fakeFetch(HEALTHY) })
    expect(results).toHaveLength(4)
    expect(results.map((r) => r.ok)).toEqual([true, true, true, true])
    expect(results.map((r) => new URL(r.name).pathname)).toEqual([
      '/health', '/rules', '/metrics', '/robots.txt',
    ])
  })

  it('một tầng hỏng ⇒ vẫn trả đủ 4 kết quả, tầng đó ok:false', async () => {
    const results = await runHealthCheck('https://x', {
      fetchImpl: fakeFetch({ ...HEALTHY, '/metrics': { status: 200, body: 'empty' } }),
    })
    expect(results).toHaveLength(4)
    expect(results[2]?.ok).toBe(false)
  })

  /** Ca xấu nhất: app sống, /health 200, nhưng /metrics mất counter lỗi. */
  it('/metrics mất counter lỗi ⇒ tầng metrics hỏng', async () => {
    const results = await runHealthCheck('https://x', {
      fetchImpl: fakeFetch({
        ...HEALTHY,
        '/metrics': { status: 200, body: 'caroduo_wcm_week 12\n' },
      }),
    })
    expect(results[2]?.ok).toBe(false)
  })
})

describe('CLI exit code (dùng cho cron / UptimeRobot)', () => {
  let server: Server

  const listen = (routes: Record<string, FetchResponse>) =>
    new Promise<void>((resolve) => {
      server = createServer((req, res) => {
        const response = routes[req.url ?? ''] ?? { status: 404, body: 'not found' }
        res.writeHead(response.status, { 'content-type': 'text/plain; charset=utf-8' })
        res.end(response.body)
      })
      server.listen(0, '127.0.0.1', resolve)
    })

  afterEach(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()))
  })

  it('mọi tầng ok ⇒ exit 0, in 4/4', async () => {
    await listen(HEALTHY)
    const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`
    const { code, stdout } = await runCli([base])
    expect(code).toBe(0)
    expect(stdout).toContain('4/4 tầng ok')
    expect(stdout).toContain('✓')
  })

  it('có tầng hỏng ⇒ exit 1', async () => {
    await listen({})
    const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`
    const { code, stderr } = await runCli([base])
    expect(code).toBe(1)
    expect(stderr).toContain('tầng HỎNG')
  })

  /**
   * App vẫn 200 mọi route nhưng /metrics mất counter lỗi ⇒ cron phải kêu.
   * Trước bản sửa, `caroduo_wcm_week` có mặt là đủ nên ca này lọt lưới.
   */
  it('/metrics 200 nhưng thiếu counter lỗi ⇒ exit 1', async () => {
    await listen({
      ...HEALTHY,
      '/metrics': { status: 200, body: 'caroduo_wcm_week 12\n' },
    })
    const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`
    const { code, stdout } = await runCli([base])
    expect(code).toBe(1)
    expect(stdout).toContain('✗')
  })

  it('không truyền URL ⇒ exit 2 + hướng dẫn', async () => {
    const { code, stderr } = await runCli([])
    expect(code).toBe(2)
    expect(stderr).toContain('Dùng:')
  })
})
