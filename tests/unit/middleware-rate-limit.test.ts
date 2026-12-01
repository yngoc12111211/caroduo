/**
 * NFR-S3 — middleware chặn 100 request/phút/IP.
 * Tách khỏi middleware-session.test.ts để không làm nhiễu test session cũ.
 */

import { describe, it, expect } from 'vitest'
import { NextRequest } from 'next/server'

import { applySession } from '../../src/middleware'
import { IpRateLimiter } from '../../src/server/ip-rate-limit'
import { COOKIE_NAME, createSessionConfig, signPlayerId } from '../../src/server/session'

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

describe('NFR-S3 — 200 người chung MỘT IP (quán cà phê / lớp học / sự kiện)', () => {
  /**
   * Đây là hồi quy cho lỗi thiết kế đo được 2026-12-02: NFR-S3 khoá theo IP
   * khiến người thứ 20 trở đi bị 429 dù cả 200 người chỉ đang chơi bình thường.
   * Xem giải thích trong `shared/rate-limit.ts`.
   */
  const SHARED_IP = '203.0.113.50'

  it('40 người cùng IP, mỗi người 5 request ⇒ KHÔNG ai bị 429', () => {
    // Limiter IP đặt như production (trần cao) + limiter người 100/phút.
    const ipLimiter = new IpRateLimiter(60_000, 1200)
    const playerLimiter = new IpRateLimiter(60_000, 100)
    for (let player = 0; player < 40; player += 1) {
      // Mỗi người có cookie riêng ⇒ playerId riêng ⇒ cửa sổ riêng.
      const cookie = signPlayerId(config, `00000000-0000-4000-8000-${String(player).padStart(12, '0')}`)
      for (let n = 0; n < 5; n += 1) {
        const response = applySession(cookieReq(SHARED_IP, cookie), config, {
          limiter: ipLimiter,
          playerLimiter,
          nowMs: 5_000,
        })
        expect(response.status).not.toBe(429)
      }
    }
  })

  it('MỘT người spam 101 request ⇒ bị chặn ở request 101 (dù IP còn quota)', () => {
    const ipLimiter = new IpRateLimiter(60_000, 1200)
    const playerLimiter = new IpRateLimiter(60_000, 100)
    const cookie = signPlayerId(config)
    for (let i = 0; i < 100; i += 1) {
      const response = applySession(cookieReq(SHARED_IP, cookie), config, {
        limiter: ipLimiter,
        playerLimiter,
        nowMs: 5_000,
      })
      expect(response.status).not.toBe(429)
    }
    const blocked = applySession(cookieReq(SHARED_IP, cookie), config, {
      limiter: ipLimiter,
      playerLimiter,
      nowMs: 5_000,
    })
    expect(blocked.status).toBe(429)
  })

  it('người chơi A bị chặn KHÔNG ảnh hưởng người chơi B cùng IP', () => {
    const ipLimiter = new IpRateLimiter(60_000, 1200)
    const playerLimiter = new IpRateLimiter(60_000, 2)
    const cookieA = signPlayerId(config)
    const cookieB = signPlayerId(config)
    // A dùng hết quota (2) rồi bị chặn; B mới dùng 1 nên còn quota.
    for (let i = 0; i < 2; i += 1) {
      applySession(cookieReq(SHARED_IP, cookieA), config, { limiter: ipLimiter, playerLimiter, nowMs: 1 })
    }
    applySession(cookieReq(SHARED_IP, cookieB), config, { limiter: ipLimiter, playerLimiter, nowMs: 1 })

    expect(
      applySession(cookieReq(SHARED_IP, cookieA), config, { limiter: ipLimiter, playerLimiter, nowMs: 1 }).status,
    ).toBe(429)
    expect(
      applySession(cookieReq(SHARED_IP, cookieB), config, { limiter: ipLimiter, playerLimiter, nowMs: 1 }).status,
    ).not.toBe(429)
  })

  it('trần IP vẫn chặn flood thô: 1201 request từ 1 IP', () => {
    const ipLimiter = new IpRateLimiter(60_000, 1200)
    const playerLimiter = new IpRateLimiter(60_000, 100_000)
    for (let i = 0; i < 1200; i += 1) {
      const response = applySession(cookieReq(SHARED_IP, signPlayerId(config)), config, {
        limiter: ipLimiter,
        playerLimiter,
        nowMs: 1,
      })
      expect(response.status).not.toBe(429)
    }
    const blocked = applySession(cookieReq(SHARED_IP, signPlayerId(config)), config, {
      limiter: ipLimiter,
      playerLimiter,
      nowMs: 1,
    })
    expect(blocked.status).toBe(429)
  })

  it('X-Forwarded-For giả KHÔNG đổi được bucket (chống bypass)', () => {
    const ipLimiter = new IpRateLimiter(60_000, 2)
    const playerLimiter = new IpRateLimiter(60_000, 100_000)
    // Caddy nối IP thật vào CUỐI; client bịa phần đầu. Nếu code lấy phần đầu
    // thì mỗi request rơi bucket mới và không bao giờ bị chặn.
    const realIp = '203.0.113.77'
    for (let i = 0; i < 2; i += 1) {
      const request = new NextRequest('https://localhost/api/rooms', {
        headers: { 'x-forwarded-for': `10.9.9.${i}, ${realIp}` },
      })
      expect(applySession(request, config, { limiter: ipLimiter, playerLimiter, nowMs: 1 }).status).not.toBe(429)
    }
    const spoofed = new NextRequest('https://localhost/api/rooms', {
      headers: { 'x-forwarded-for': '10.9.9.99, 203.0.113.77' },
    })
    expect(applySession(spoofed, config, { limiter: ipLimiter, playerLimiter, nowMs: 1 }).status).toBe(429)
  })
})

/** Request có cookie hợp lệ của một người chơi cụ thể. */
function cookieReq(ip: string, cookie: string): NextRequest {
  return new NextRequest('https://localhost/api/rooms', {
    headers: { 'x-forwarded-for': ip, cookie: `${COOKIE_NAME}=${cookie}` },
  })
}
