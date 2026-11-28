/** Story 4-6 AC1–AC3 — sliding window 10/5s, now injectable. */

import { describe, it, expect } from 'vitest'

import {
  MOVE_LIMIT,
  MOVE_WINDOW_MS,
  MoveRateLimiter,
} from '../../src/server/ws/move-rate-limit'

describe('MoveRateLimiter', () => {
  it('10 nước đầu được, nước 11 bị chặn (AC1)', () => {
    const limiter = new MoveRateLimiter()
    const now = 100_000
    for (let i = 0; i < MOVE_LIMIT; i += 1) {
      expect(limiter.check('p1', now + i)).toBe(true)
    }
    expect(limiter.check('p1', now + MOVE_LIMIT)).toBe(false)
    expect(limiter.remaining('p1', now + MOVE_LIMIT)).toBe(0)
  })

  it('quá 5s ⇒ cho đi tiếp (AC2)', () => {
    const limiter = new MoveRateLimiter()
    for (let i = 0; i < 10; i += 1) expect(limiter.check('p1', 1000 + i)).toBe(true)
    expect(limiter.check('p1', 1000 + 10)).toBe(false)
    expect(limiter.check('p1', 1000 + MOVE_WINDOW_MS + 1)).toBe(true)
    // Tại now=6001, cutoff=1001 ⇒ chỉ 8 timestamp cũ (1002..1009) còn lại.
    expect(limiter.remaining('p1', 1000 + MOVE_WINDOW_MS + 1)).toBe(MOVE_LIMIT - 9)
  })

  it('mỗi playerId một quota riêng (AC3 — attacker không ảnh hưởng người khác)', () => {
    const limiter = new MoveRateLimiter()
    for (let i = 0; i < 10; i += 1) expect(limiter.check('attacker', 100 + i)).toBe(true)
    expect(limiter.check('attacker', 110)).toBe(false)
    expect(limiter.check('victim', 110)).toBe(true)
  })

  it('reset theo player / toàn bộ', () => {
    const limiter = new MoveRateLimiter()
    for (let i = 0; i < 10; i += 1) limiter.check('p1', i)
    limiter.check('p2', 0)
    limiter.reset('p1')
    expect(limiter.check('p1', 11)).toBe(true)
    expect(limiter.check('p2', 1)).toBe(true) // p2 vẫn còn quota
    limiter.reset()
    expect(limiter.check('p2', 2)).toBe(true)
  })

  it('timestamp cũ bị lọc dần — không rò rỉ bộ nhớ vô hạn', () => {
    const limiter = new MoveRateLimiter()
    for (let i = 0; i < 10; i += 1) limiter.check('p1', i)
    for (let i = 10; i < 100; i += 1) {
      limiter.check('p1', i) // mỗi lần chỉ giữ 10 timestamp gần nhất
    }
    expect(limiter.remaining('p1', 100)).toBe(0)
    expect(limiter.check('p1', 100 + MOVE_WINDOW_MS + 1)).toBe(true)
  })
})
