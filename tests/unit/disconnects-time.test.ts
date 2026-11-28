/** Story 5-3 AC1 — graceRemainingMs thuần. */

import { describe, it, expect } from 'vitest'

import {
  DISCONNECT_GRACE_MS,
  graceRemainingMs,
} from '../../src/server/repo/disconnects'

describe('graceRemainingMs', () => {
  it('vừa rớt ⇒ còn gần đủ grace', () => {
    const now = 1_000_000
    expect(graceRemainingMs(now, now)).toBe(DISCONNECT_GRACE_MS)
  })

  it('đã trôi 20s ⇒ còn 40s', () => {
    const now = 1_000_000
    expect(graceRemainingMs(now - 20_000, now)).toBe(40_000)
  })

  it('quá grace ⇒ 0, KHÔNG âm', () => {
    const now = 1_000_000
    expect(graceRemainingMs(now - 5 * 60_000, now)).toBe(0)
  })

  it('đúng mốc grace ⇒ 0', () => {
    const now = 1_000_000
    expect(graceRemainingMs(now - DISCONNECT_GRACE_MS, now)).toBe(0)
  })

  it('grace tuỳ biến (test injectable)', () => {
    const now = 1_000_000
    expect(graceRemainingMs(now - 500, now, 1_000)).toBe(500)
    expect(graceRemainingMs(now - 1_500, now, 1_000)).toBe(0)
  })
})
