/** Story 5-5 AC1/AC2 — helper poll thuần, không React/DOM. */

import { describe, it, expect } from 'vitest'

import {
  FOCUS_DEBOUNCE_MS,
  POLL_INTERVAL_MS,
  nextPollDelay,
  shouldRefetchOnFocus,
} from '../../src/client/room/correspondence-poll'

const NOW = 1_800_000_000_000

describe('AC1 — nextPollDelay', () => {
  it('chưa từng fetch ⇒ fetch ngay (0)', () => {
    expect(nextPollDelay(NOW, null)).toBe(0)
  })

  it('ngay sau fetch ⇒ 15_000ms', () => {
    expect(nextPollDelay(NOW, NOW)).toBe(POLL_INTERVAL_MS)
    expect(POLL_INTERVAL_MS).toBe(15_000)
  })

  it('mới fetch 5s trước ⇒ còn 10s', () => {
    expect(nextPollDelay(NOW, NOW - 5_000)).toBe(10_000)
  })

  it('quá hạn ⇒ 0, KHÔNG âm', () => {
    expect(nextPollDelay(NOW, NOW - 20_000)).toBe(0)
    expect(nextPollDelay(NOW, NOW - 100_000)).toBe(0)
  })

  it('interval injectable', () => {
    expect(nextPollDelay(NOW, NOW - 3_000, 5_000)).toBe(2_000)
  })
})

describe('AC2 — shouldRefetchOnFocus', () => {
  it('chưa từng ẩn ⇒ false (focus tab đang mở không spam)', () => {
    expect(shouldRefetchOnFocus(NOW, null)).toBe(false)
  })

  it('ẩn < 500ms ⇒ false', () => {
    expect(shouldRefetchOnFocus(NOW, NOW - 100)).toBe(false)
    expect(shouldRefetchOnFocus(NOW, NOW - (FOCUS_DEBOUNCE_MS - 1))).toBe(false)
  })

  it('ẩn đúng / quá 500ms ⇒ true', () => {
    expect(shouldRefetchOnFocus(NOW, NOW - FOCUS_DEBOUNCE_MS)).toBe(true)
    expect(shouldRefetchOnFocus(NOW, NOW - 60_000)).toBe(true)
  })

  it('debounce injectable', () => {
    expect(shouldRefetchOnFocus(NOW, NOW - 900, 1_000)).toBe(false)
    expect(shouldRefetchOnFocus(NOW, NOW - 1_000, 1_000)).toBe(true)
  })
})
