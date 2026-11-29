/** Story 7-2 AC3/AC4 — RED metrics RAM, ring buffer 10k, không PII. */

import { describe, it, expect, beforeEach } from 'vitest'

import {
  ERROR_WINDOW_MS,
  MAX_ROUTES,
  MAX_SAMPLES,
  errorRate,
  recordRequest,
  resetMetrics,
  sanitizeRoute,
  snapshot,
} from '../../src/server/repo/metrics'

beforeEach(() => {
  resetMetrics()
})

describe('AC4 — ring buffer giới hạn', () => {
  it('ghi 10_005 mẫu ⇒ buffered = 10_000, requests vẫn đếm đủ', () => {
    for (let i = 0; i < MAX_SAMPLES + 5; i += 1) {
      recordRequest({ route: '/api/rooms', status: 200, durationMs: i, atMs: i })
    }
    const snap = snapshot()
    expect(snap.buffered).toBe(MAX_SAMPLES)
    expect(snap.requests).toBe(MAX_SAMPLES + 5)
  })

  it('mẫu cũ nhất bị ghi đè: 200 mẫu chậm mới ⇒ p99 = 500, p50 vẫn 1', () => {
    for (let i = 0; i < MAX_SAMPLES; i += 1) {
      recordRequest({ route: '/api/rooms', status: 200, durationMs: 1, atMs: i })
    }
    // 200/10_000 = 2% ⇒ vắt qua ngưỡng p99 (1%) nên p99 phải thấy mẫu mới.
    // 100 mẫu (1%) rơi đúng biên, p99 vẫn là mẫu cũ ⇒ test cũ sai số học.
    for (let i = 0; i < 200; i += 1) {
      recordRequest({ route: '/api/rooms', status: 200, durationMs: 500, atMs: i })
    }
    expect(snapshot().p50Ms).toBe(1)
    expect(snapshot().p99Ms).toBe(500)
    expect(snapshot().buffered).toBe(MAX_SAMPLES)
  })
})

describe('AC3 — RED + không PII', () => {
  it('errors đếm status >= 500, không đếm 4xx', () => {
    recordRequest({ route: '/api/rooms', status: 200, durationMs: 10, atMs: 1 })
    recordRequest({ route: '/api/rooms', status: 404, durationMs: 10, atMs: 2 })
    recordRequest({ route: '/api/rooms', status: 500, durationMs: 10, atMs: 3 })
    expect(snapshot()).toMatchObject({ requests: 3, errors: 1 })
  })

  it('p50/p95/p99 đúng cho dãy 1..100', () => {
    for (let i = 1; i <= 100; i += 1) {
      recordRequest({ route: '/api/rooms', status: 200, durationMs: i, atMs: i })
    }
    const snap = snapshot()
    expect(snap.p50Ms).toBe(50)
    expect(snap.p95Ms).toBe(95)
    expect(snap.p99Ms).toBe(99)
  })

  it('snapshot KHÔNG chứa UUID / mã phòng / IP', () => {
    const uuid = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
    recordRequest({ route: `/api/rooms/${uuid}`, status: 200, durationMs: 1, atMs: 1 })
    recordRequest({ route: '/api/rooms/333444', status: 200, durationMs: 1, atMs: 2 })
    const json = JSON.stringify(snapshot())
    expect(json).not.toContain(uuid)
    expect(json).not.toContain('333444')
    expect(json).not.toContain('127.0.0.1')
    expect(json).toContain('/api/rooms/:id')
    expect(json).toContain('/api/rooms/:code')
  })

  it('duration âm/NaN ⇒ 0 (không làm hỏng percentile)', () => {
    recordRequest({ route: '/api/x', status: 200, durationMs: Number.NaN, atMs: 1 })
    recordRequest({ route: '/api/x', status: 200, durationMs: -5, atMs: 2 })
    expect(snapshot().p95Ms).toBe(0)
  })
})

describe('sanitizeRoute — nhãn ổn định, chặn nổ cardinality', () => {
  it('thay UUID và mã phòng bằng placeholder', () => {
    expect(sanitizeRoute('/api/rooms/8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11')).toBe('/api/rooms/:id')
    expect(sanitizeRoute('/api/rooms/333444/seat')).toBe('/api/rooms/:code/seat')
    expect(sanitizeRoute('/api/player/name')).toBe('/api/player/name')
  })

  it('bỏ query string (không giữ giá trị người dùng gửi)', () => {
    expect(sanitizeRoute('/join?code=333444&name=Cường')).toBe('/join')
  })

  it('cắt 80 ký tự để path rác không phình key', () => {
    expect(sanitizeRoute(`/${'x'.repeat(300)}`)).toHaveLength(80)
  })

  it(`quá ${MAX_ROUTES} route lạ ⇒ gom vào __other__, số key bị chặn`, () => {
    for (let i = 0; i < MAX_ROUTES + 50; i += 1) {
      recordRequest({ route: `/api/spam-${i}`, status: 200, durationMs: 1, atMs: i })
    }
    const keys = Object.keys(snapshot().byRoute)
    expect(keys.length).toBeLessThanOrEqual(MAX_ROUTES + 1)
    expect(snapshot().byRoute['__other__']).toBe(50)
    // Vẫn đếm đủ request, chỉ gộp nhãn.
    expect(snapshot().requests).toBe(MAX_ROUTES + 50)
  })
})

describe('NFR-O5 — errorRate trong cửa sổ 5 phút', () => {
  it('không có request ⇒ null (khác với 0 lỗi)', () => {
    expect(errorRate(ERROR_WINDOW_MS, 1_000_000)).toBeNull()
  })

  it('6 lỗi / 100 request trong cửa sổ ⇒ 0.06', () => {
    const now = 1_000_000
    for (let i = 0; i < 100; i += 1) {
      recordRequest({
        route: '/api/x',
        status: i < 6 ? 500 : 200,
        durationMs: 1,
        atMs: now - i * 1000,
      })
    }
    expect(errorRate(ERROR_WINDOW_MS, now)).toBeCloseTo(0.06)
  })

  it('request cũ hơn 5 phút bị loại khỏi cửa sổ', () => {
    const now = 1_000_000
    for (let i = 0; i < 10; i += 1) {
      recordRequest({ route: '/api/x', status: 500, durationMs: 1, atMs: now - ERROR_WINDOW_MS - 1 })
    }
    recordRequest({ route: '/api/x', status: 200, durationMs: 1, atMs: now })
    expect(errorRate(ERROR_WINDOW_MS, now)).toBe(0)
  })

  it('resetMetrics cũng xoá cửa sổ', () => {
    recordRequest({ route: '/api/x', status: 500, durationMs: 1, atMs: 1_000_000 })
    resetMetrics()
    expect(errorRate(ERROR_WINDOW_MS, 1_000_000)).toBeNull()
  })
})
