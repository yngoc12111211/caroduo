/**
 * NFR-S3 — 100 request/phút/IP. Limiter thuần (không mạng, không DB).
 */

import { describe, it, expect, beforeEach } from 'vitest'

import { IpRateLimiter, clientIp, isExemptIp } from '../../src/server/ip-rate-limit'

describe('IpRateLimiter', () => {
  let limiter: IpRateLimiter
  const windowMs = 60_000
  const max = 100

  beforeEach(() => {
    limiter = new IpRateLimiter(windowMs, max)
  })

  it('cho phép tới đúng max trong cửa sổ, request thứ max+1 bị 429', () => {
    for (let i = 0; i < max; i += 1) {
      expect(limiter.check('1.2.3.4', 1_000).limited).toBe(false)
    }
    const blocked = limiter.check('1.2.3.4', 1_000)
    expect(blocked.limited).toBe(true)
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1)
  })

  it('hết cửa sổ ⇒ được phép lại', () => {
    for (let i = 0; i < max; i += 1) limiter.check('1.2.3.4', 1_000)
    expect(limiter.check('1.2.3.4', 1_000).limited).toBe(true)
    // 60s sau — cửa sổ cũ rơi hết.
    expect(limiter.check('1.2.3.4', 1_000 + windowMs + 1).limited).toBe(false)
  })

  it('mỗi IP có cửa sổ riêng — IP khác không bị ảnh hưởng', () => {
    for (let i = 0; i < max; i += 1) limiter.check('1.2.3.4', 5_000)
    expect(limiter.check('1.2.3.4', 5_000).limited).toBe(true)
    expect(limiter.check('5.6.7.8', 5_000).limited).toBe(false)
  })

  it('bounded: khi đầy, xoá key cũ nhất thay vì tăng RAM vô hạn', () => {
    const small = new IpRateLimiter(windowMs, 2, 3) // tối đa 3 IP được track
    small.check('ip-a', 1)
    small.check('ip-b', 1)
    small.check('ip-c', 1)
    // Thêm ip-d khi đã đầy 3 key ⇒ ip-a (cũ nhất) bị xoá.
    small.check('ip-d', 1)
    // ip-a giờ như IP mới — không bị chặn dù trước đó đã dùng 1 hit.
    expect(small.check('ip-a', 1).limited).toBe(false)
    expect(small.check('ip-a', 1).limited).toBe(false) // hit 2
    expect(small.check('ip-a', 1).limited).toBe(true)  // hit 3 > max 2
  })

  it('Retry-After làm tròn lên, tối thiểu 1s', () => {
    const tiny = new IpRateLimiter(10_000, 1)
    tiny.check('ip', 1_000)
    const blocked = tiny.check('ip', 9_500) // còn 1500ms
    expect(blocked.limited).toBe(true)
    expect(blocked.retryAfterSeconds).toBe(2)
  })

  it('reset() xoá state', () => {
    for (let i = 0; i < max; i += 1) limiter.check('ip', 1)
    expect(limiter.check('ip', 1).limited).toBe(true)
    limiter.reset()
    expect(limiter.check('ip', 1).limited).toBe(false)
  })
})

describe('clientIp', () => {
  it('lấy phần tử CUỐI của X-Forwarded-For (proxy gần nhất ghi, client không bịa được)', () => {
    // `203.0.113.1` là giá trị client tự gửi ⇒ KHÔNG được tin. Caddy nối IP
    // thật vào cuối. Lấy phần tử đầu = tự mở cửa cho spam đổi bucket.
    const req = new Request('https://x.test', {
      headers: { 'x-forwarded-for': '203.0.113.1, 10.0.0.1' },
    })
    expect(clientIp(req)).toBe('10.0.0.1')
  })

  it('XFF một phần tử thì lấy chính nó', () => {
    const req = new Request('https://x.test', { headers: { 'x-forwarded-for': '203.0.113.9' } })
    expect(clientIp(req)).toBe('203.0.113.9')
  })

  it('bỏ phần tử rỗng/khoảng trắng trong XFF', () => {
    const req = new Request('https://x.test', {
      headers: { 'x-forwarded-for': '1.1.1.1,  , 2.2.2.2 ,' },
    })
    expect(clientIp(req)).toBe('2.2.2.2')
  })

  it('TRUSTED_PROXY_HOPS=1 lùi thêm 1 hop khi có CDN phía trước', () => {
    const req = new Request('https://x.test', {
      headers: { 'x-forwarded-for': '203.0.113.5, 172.70.1.1' },
    })
    process.env.TRUSTED_PROXY_HOPS = '1'
    try {
      // Cloudflare thêm `172.70.1.1` ở cuối ⇒ IP thật là phần tử trước đó.
      expect(clientIp(req)).toBe('203.0.113.5')
    } finally {
      delete process.env.TRUSTED_PROXY_HOPS
    }
  })

  it('TRUSTED_PROXY_HOPS rác/số âm ⇒ coi như 0 (an toàn)', () => {
    const req = new Request('https://x.test', {
      headers: { 'x-forwarded-for': '203.0.113.5, 10.0.0.1' },
    })
    for (const bad of ['abc', '-1', '']) {
      process.env.TRUSTED_PROXY_HOPS = bad
      try {
        expect(clientIp(req)).toBe('10.0.0.1')
      } finally {
        delete process.env.TRUSTED_PROXY_HOPS
      }
    }
  })

  it('TRUSTED_PROXY_HOPS lớn hơn số phần tử ⇒ kẹp về phần tử đầu', () => {
    const req = new Request('https://x.test', {
      headers: { 'x-forwarded-for': '203.0.113.5, 10.0.0.1' },
    })
    process.env.TRUSTED_PROXY_HOPS = '99'
    try {
      expect(clientIp(req)).toBe('203.0.113.5')
    } finally {
      delete process.env.TRUSTED_PROXY_HOPS
    }
  })

  it('fallback x-real-ip rồi unknown', () => {
    expect(clientIp(new Request('https://x.test', { headers: { 'x-real-ip': '10.0.0.9' } }))).toBe('10.0.0.9')
    expect(clientIp(new Request('https://x.test'))).toBe('unknown')
  })
})

describe('isExemptIp', () => {
  it('miễn loopback + private/link-local; KHÔNG miễn public/unknown', () => {
    for (const ip of ['127.0.0.1', '::1', '::ffff:127.0.0.1', '10.0.0.5', '192.168.1.2', '172.18.0.3', '169.254.1.1', 'fd00::1', 'fe80::1']) {
      expect(isExemptIp(ip)).toBe(true)
    }
    for (const ip of ['203.0.113.7', '8.8.8.8', '2001:db8::1', 'unknown', '']) {
      expect(isExemptIp(ip)).toBe(false)
    }
  })
})
