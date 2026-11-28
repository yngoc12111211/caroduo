/** Story 7-2 AC3 — wrapper đo RED + route `/metrics` trả text/plain, không PII. */

import { describe, it, expect, beforeEach } from 'vitest'

import { resetMetrics, snapshot } from '../../src/server/repo/metrics'
import { withMetrics } from '../../src/server/repo/metrics-wrap'
import { GET as getMetrics } from '../../src/app/metrics/route'

beforeEach(() => {
  resetMetrics()
})

describe('withMetrics', () => {
  it('ghi 1 sample với status + route đã sanitize', async () => {
    const handler = withMetrics('/api/rooms/:code/state', async () => new Response('ok', { status: 200 }))
    const response = await handler()
    expect(response.status).toBe(200)
    const snap = snapshot()
    expect(snap.requests).toBe(1)
    expect(snap.errors).toBe(0)
    expect(snap.byRoute['/api/rooms/:code/state']).toBe(1)
  })

  it('handler ném lỗi ⇒ ghi 500 rồi vẫn ném nguyên', async () => {
    const boom = new Error('nổ')
    const handler = withMetrics('/api/x', async () => { throw boom })
    await expect(handler()).rejects.toBe(boom)
    expect(snapshot()).toMatchObject({ requests: 1, errors: 1 })
  })

  it('status 4xx không tính là error, 5xx có', async () => {
    const notFound = withMetrics('/api/x', async () => new Response('', { status: 404 }))
    const bad = withMetrics('/api/x', async () => new Response('', { status: 503 }))
    await notFound()
    await bad()
    expect(snapshot()).toMatchObject({ requests: 2, errors: 1 })
  })

  it('route chứa UUID trong path thật ⇒ nhãn vẫn ổn định', async () => {
    const uuid = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
    const handler = withMetrics(`/api/rooms/${uuid}`, async () => new Response('', { status: 200 }))
    await handler()
    expect(JSON.stringify(snapshot())).not.toContain(uuid)
    expect(snapshot().byRoute['/api/rooms/:id']).toBe(1)
  })
})

describe('GET /metrics', () => {
  it('trả 200 text/plain, có RED + WCM', async () => {
    const response = await getMetrics()
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('text/plain')
    const body = await response.text()
    expect(body).toContain('caroduo_requests_total')
    expect(body).toContain('caroduo_request_errors_total')
    expect(body).toContain('caroduo_request_duration_p95_ms')
    expect(body).toContain('caroduo_wcm_week')
  })

  it('không chứa UUID / mã phòng dù đã đo route động', async () => {
    const handler = withMetrics('/api/rooms/333444/state', async () => new Response('', { status: 200 }))
    await handler()
    const body = await (await getMetrics()).text()
    expect(body).not.toContain('333444')
    expect(body).toContain('route="/api/rooms/:code/state"')
  })
})
