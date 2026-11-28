/** Story 3-4 AC3 — helpers thuần. */

import { describe, it, expect } from 'vitest'

import { isStale, STALE_AFTER_DAYS, turnOf } from '../../src/shared/game-list'

const NOW = new Date('2026-11-28T12:00:00Z')
const day = (n: number) => new Date(NOW.getTime() - n * 24 * 60 * 60 * 1000)

describe('turnOf — AC1 lượt ai đi', () => {
  it('0 nước ⇒ Đen, 1 nước ⇒ Trắng, 2 ⇒ Đen…', () => {
    expect(turnOf(0)).toBe('black')
    expect(turnOf(1)).toBe('white')
    expect(turnOf(2)).toBe('black')
    expect(turnOf(361)).toBe('white')
  })
})

describe('isStale — AC3 7 ngày', () => {
  it(`đúng ${STALE_AFTER_DAYS} ngày ⇒ stale`, () => {
    expect(isStale(day(STALE_AFTER_DAYS), NOW)).toBe(true)
  })

  it('8 ngày ⇒ stale', () => {
    expect(isStale(day(8), NOW)).toBe(true)
  })

  it('6 ngày 23h ⇒ chưa stale', () => {
    expect(isStale(new Date(NOW.getTime() - (6 * 24 + 23) * 3600_000), NOW)).toBe(false)
  })

  it('ván vừa tạo ⇒ chưa stale', () => {
    expect(isStale(NOW, NOW)).toBe(false)
  })

  it('started_at trong tương lai (clock skew) ⇒ chưa stale', () => {
    expect(isStale(new Date(NOW.getTime() + 3600_000), NOW)).toBe(false)
  })
})
