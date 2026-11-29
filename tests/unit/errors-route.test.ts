/** NFR-O2 — POST /api/errors: playerId từ middleware header, log JSON, rate limit. */

import { describe, it, expect, vi, beforeEach } from 'vitest'

const logJson = vi.fn()

vi.mock('../../src/server/log', () => ({
  logJson: (...args: unknown[]) => logJson(...args),
}))

import { NextRequest } from 'next/server'
import { POST } from '../../src/app/api/errors/route'
import { PLAYER_HEADER } from '../../src/server/session'

function post(body: unknown, withPlayer = true, playerId = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'): NextRequest {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (withPlayer) headers[PLAYER_HEADER] = playerId
  return new NextRequest(new URL('/api/errors', 'http://localhost:3100'), {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('POST /api/errors', () => {
  it('thiếu header ⇒ 401, không log', async () => {
    const res = await POST(post({ message: 'boom' }, false))
    expect(res.status).toBe(401)
    expect(logJson).not.toHaveBeenCalled()
  })

  it('JSON hỏng ⇒ 400, không log', async () => {
    const res = await POST(post('{not json'))
    expect(res.status).toBe(400)
    expect(logJson).not.toHaveBeenCalled()
  })

  it('không có message ⇒ 400', async () => {
    const res = await POST(post({ stack: 'x' }))
    expect(res.status).toBe(400)
    expect(logJson).not.toHaveBeenCalled()
  })

  it('body giả playerId ⇒ vẫn dùng header thật', async () => {
    const res = await POST(post({
      message: 'boom', source: 'client', playerId: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
    }))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    expect(logJson).toHaveBeenCalledWith(
      'error', 'error.client',
      expect.objectContaining({ playerId: '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11' }),
    )
  })

  it('sanitize token trong message/stack trước khi log', async () => {
    await POST(post({
      message: 'boom token=abc123',
      stack: 'Error: boom\ncookie=secret',
      source: 'client',
      url: 'https://example.com/r/123456',
      atMs: 1000,
    }))
    const fields = logJson.mock.calls[0]?.[2] as Record<string, string>
    expect(fields.message).not.toContain('abc123')
    expect(fields.stack).not.toContain('secret')
    expect(fields.url).toBe('https://example.com/r/123456')
    expect(fields.source).toBe('client')
  })

  it('spam > ngưỡng ⇒ 429, không log thêm', async () => {
    // ID riêng — limiter là module-level, test khác cũng dùng cùng process.
    const spammer = 'aaaaaaaa-1111-4bbb-8ccc-dddddddddddd'
    for (let i = 0; i < 20; i += 1) {
      const res = await POST(post({ message: `e${i}` }, true, spammer))
      expect(res.status).toBe(200)
    }
    const before = logJson.mock.calls.length
    const limited = await POST(post({ message: 'spam' }, true, spammer))
    expect(limited.status).toBe(429)
    expect(await limited.json()).toEqual({ ok: false, rateLimited: true })
    expect(logJson.mock.calls.length).toBe(before)
  })
})
