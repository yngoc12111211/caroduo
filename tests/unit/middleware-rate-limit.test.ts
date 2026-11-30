/**
 * NFR-S3 — middleware chặn 100 request/phút/IP.
 * Tách khỏi middleware-session.test.ts để không làm nhiễu test session cũ.
 */

import { describe, it, expect } from 'vitest'
import { NextRequest } from 'next/server'

import { applySession } from '../../src/middleware'
import { IpRateLimiter } from '../../src/server/ip-rate-limit'
import { createSessionConfig } from '../../src/server/session'

const config = createSessionConfig({ COOKIE_HMAC_SECRET: 'z'.repeat(48), NODE_ENV: 'test' })

function req(path = '/api/rooms', ip = '203.0.113.7'): NextRequest {
  return new NextRequest(`https://localhost${path}`, {
    headers: { 'x-forwarded-for': ip },
  })
}

describe('NFR-S3 — IP rate limit trong middleware', () => {
  it('request thứ 101 trong 1 phút bị 429 + Retry-After', async () => {
    const limiter = new IpRateLimiter(60_000, 100)
    for (let i = 0; i < 100; i += 1) {
      const res = applySession(req(), config, { limiter, nowMs: 10_000 })
      expect(res.status).not.toBe(429)
    }
    const blocked = applySession(req(), config, { limiter, nowMs: 10_000 })
    expect(blocked.status).toBe(429)
    expect(blocked.headers.get('Retry-After')).toBeTruthy()
    expect(blocked.headers.get('Cache-Control')).toBe('no-store')
    const body = (await blocked.json()) as { error: string }
    expect(body.error).toBe('rate_limited')
  })

  it('IP khác có cửa sổ riêng', () => {
    const limiter = new IpRateLimiter(60_000, 2)
    expect(applySession(req('/api/a', '1.1.1.1'), config, { limiter, nowMs: 1 }).status).not.toBe(429)
    expect(applySession(req('/api/a', '1.1.1.1'), config, { limiter, nowMs: 1 }).status).not.toBe(429)
    expect(applySession(req('/api/a', '1.1.1.1'), config, { limiter, nowMs: 1 }).status).toBe(429)
    expect(applySession(req('/api/a', '2.2.2.2'), config, { limiter, nowMs: 1 }).status).not.toBe(429)
  })

  it('/health và /metrics được miễn để monitor/alert checker không tự khóa mình', () => {
    const limiter = new IpRateLimiter(60_000, 1)
    expect(applySession(req('/health', '203.0.113.9'), config, { limiter, nowMs: 1 }).status).not.toBe(429)
    expect(applySession(req('/health', '203.0.113.9'), config, { limiter, nowMs: 1 }).status).not.toBe(429)
    expect(applySession(req('/metrics', '203.0.113.9'), config, { limiter, nowMs: 1 }).status).not.toBe(429)
  })

  it('request bị chặn KHÔNG gắn cookie player mới', () => {
    const limiter = new IpRateLimiter(60_000, 1)
    applySession(req('/api/rooms', '3.3.3.3'), config, { limiter, nowMs: 1 })
    const blocked = applySession(req('/api/rooms', '3.3.3.3'), config, { limiter, nowMs: 1 })
    expect(blocked.status).toBe(429)
    expect(blocked.headers.get('set-cookie')).toBeNull()
  })
})
