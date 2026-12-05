/** Story 3-6 AC1 — helper Retry-After thuần. */

import { describe, it, expect } from 'vitest'

import {
  retryAfterSeconds,
  ROOM_RATE_LIMIT,
  ROOM_RATE_WINDOW_MS,
  SYSTEM_ROOM_RATE_LIMIT,
  SYSTEM_ROOM_SOURCES,
} from '../../src/shared/rate-limit'

const NOW = new Date('2026-11-28T12:00:00Z')

describe('hằng số — F-20 AC2', () => {
  it('20 phòng mời bạn / 1 giờ', () => {
    expect(ROOM_RATE_LIMIT).toBe(20)
    expect(ROOM_RATE_WINDOW_MS).toBe(3_600_000)
  })

  it('ngưỡng nhóm hệ thống rộng hơn hẳn người chơi thật chạm tới', () => {
    // Người thật: ván nhanh nhất ~2 phút ⇒ dưới 60 phòng/giờ cho cả ai+match.
    expect(SYSTEM_ROOM_RATE_LIMIT).toBeGreaterThan(ROOM_RATE_LIMIT)
    expect(SYSTEM_ROOM_RATE_LIMIT).toBeGreaterThanOrEqual(60)
    expect(SYSTEM_ROOM_SOURCES).toEqual(['ai', 'match'])
  })
})

describe('retryAfterSeconds', () => {
  it('phòng vừa tạo ⇒ 3600 giây', () => {
    expect(retryAfterSeconds(NOW, NOW)).toBe(3600)
  })

  it('phòng cũ 10 phút ⇒ 3000 giây (làm tròn)', () => {
    const oldest = new Date(NOW.getTime() - 10 * 60_000)
    expect(retryAfterSeconds(oldest, NOW)).toBe(3000)
  })

  it('làm tròn LÊN — còn 1500ms ⇒ 2 giây', () => {
    const oldest = new Date(NOW.getTime() - (ROOM_RATE_WINDOW_MS - 1500))
    expect(retryAfterSeconds(oldest, NOW)).toBe(2)
  })

  it('quá cửa sổ ⇒ tối thiểu 1 giây (KHÔNG trả 0/âm)', () => {
    const oldest = new Date(NOW.getTime() - ROOM_RATE_WINDOW_MS - 60_000)
    expect(retryAfterSeconds(oldest, NOW)).toBe(1)
  })

  it('oldestAt trong tương lai (clock skew) ⇒ đợi đủ cửa sổ', () => {
    expect(retryAfterSeconds(new Date(NOW.getTime() + 5000), NOW)).toBe(3600)
  })
})
