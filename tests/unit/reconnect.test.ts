/** Story 5-1 AC1–AC3 — backoff + connectionReducer thuần. */

import { describe, it, expect } from 'vitest'

import {
  MAX_RECONNECT_ATTEMPTS,
  RECONNECT_BASE_MS,
  RECONNECT_MAX_MS,
  backoffDelay,
  connectionReducer,
  createConnectionState,
  missedMoves,
  type ConnectionState,
} from '../../src/client/room/reconnect'

describe('backoffDelay — AC1 / NFR-P7', () => {
  it('tăng theo cấp số nhân và chặn ở max', () => {
    const delays = [0, 1, 2, 3, 4, 5, 10].map((attempt) => backoffDelay(attempt, () => 1))
    expect(delays).toEqual([
      RECONNECT_BASE_MS,
      RECONNECT_BASE_MS * 2,
      RECONNECT_BASE_MS * 4,
      RECONNECT_BASE_MS * 8,
      RECONNECT_MAX_MS,
      RECONNECT_MAX_MS,
      RECONNECT_MAX_MS,
    ])
  })

  it('jitter nằm trong [nửa, đầy đủ] độ trễ danh nghĩa', () => {
    for (const attempt of [0, 1, 2, 3]) {
      const nominal = Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * 2 ** attempt)
      expect(backoffDelay(attempt, () => 0)).toBe(Math.round(nominal / 2))
      expect(backoffDelay(attempt, () => 1)).toBe(nominal)
      const mid = backoffDelay(attempt, () => 0.5)
      expect(mid).toBeGreaterThanOrEqual(Math.round(nominal / 2))
      expect(mid).toBeLessThanOrEqual(nominal)
    }
  })

  it('3 lần thử đầu cộng lại < 3000ms (NFR-P7 < 3s)', () => {
    const worst = [0, 1, 2].reduce((sum, attempt) => sum + backoffDelay(attempt, () => 1), 0)
    expect(worst).toBeLessThan(3_000)
    const best = [0, 1, 2].reduce((sum, attempt) => sum + backoffDelay(attempt, () => 0), 0)
    expect(best).toBeLessThan(worst)
  })

  it('attempt âm hoặc lẻ không phá công thức', () => {
    expect(backoffDelay(-3, () => 1)).toBe(RECONNECT_BASE_MS)
    expect(backoffDelay(1.7, () => 1)).toBe(RECONNECT_BASE_MS * 2)
  })

  it('options override base/max', () => {
    expect(backoffDelay(0, () => 1, { baseMs: 10, maxMs: 40 })).toBe(10)
    expect(backoffDelay(5, () => 1, { baseMs: 10, maxMs: 40 })).toBe(40)
  })
})

describe('connectionReducer — AC2', () => {
  it('open ⇒ online, attempt 0', () => {
    const next = connectionReducer(
      { ...createConnectionState(), phase: 'reconnecting', attempt: 3 },
      { type: 'open' },
    )
    expect(next.phase).toBe('online')
    expect(next.attempt).toBe(0)
    expect(next.awaitingResync).toBe(true)
  })

  it('open lần đầu (attempt 0) KHÔNG đánh dấu resync', () => {
    const next = connectionReducer(createConnectionState(), { type: 'open' })
    expect(next.awaitingResync).toBe(false)
  })

  it('closed ⇒ reconnecting, attempt tăng dần', () => {
    let state = connectionReducer(createConnectionState(), { type: 'open' })
    for (let i = 1; i <= 3; i += 1) {
      state = connectionReducer(state, { type: 'closed' })
      expect(state.phase).toBe('reconnecting')
      expect(state.attempt).toBe(i)
    }
  })

  it(`vượt ${MAX_RECONNECT_ATTEMPTS} lần ⇒ offline`, () => {
    let state: ConnectionState = { ...createConnectionState(), phase: 'online' }
    for (let i = 0; i < MAX_RECONNECT_ATTEMPTS - 1; i += 1) {
      state = connectionReducer(state, { type: 'closed' })
    }
    expect(state.phase).toBe('reconnecting')
    state = connectionReducer(state, { type: 'closed' })
    expect(state.phase).toBe('offline')
  })

  it('give_up ⇒ offline ngay, reset ⇒ trạng thái mới', () => {
    const offline = connectionReducer(
      { ...createConnectionState(), phase: 'reconnecting', attempt: 2 },
      { type: 'give_up' },
    )
    expect(offline.phase).toBe('offline')
    expect(connectionReducer(offline, { type: 'reset' })).toEqual(createConnectionState())
  })
})

describe('connectionReducer — AC3 resync notice', () => {
  it('mở trang lần đầu: snapshot không báo nước bị lỡ', () => {
    const opened = connectionReducer(createConnectionState(), { type: 'open' })
    const synced = connectionReducer(opened, { type: 'snapshot', moves: 6 })
    expect(synced.resyncNotice).toBe('')
    expect(synced.lastSyncedMoves).toBe(6)
  })

  it('mất kết nối rồi nối lại: báo đúng số nước bị lỡ', () => {
    let state = connectionReducer(createConnectionState(), { type: 'open' })
    state = connectionReducer(state, { type: 'snapshot', moves: 4 })
    state = connectionReducer(state, { type: 'closed' })
    state = connectionReducer(state, { type: 'open' })
    state = connectionReducer(state, { type: 'snapshot', moves: 7 })
    expect(state.resyncNotice).toBe('Đã đồng bộ lại 3 nước bị lỡ.')
    expect(state.lastSyncedMoves).toBe(7)
    expect(state.awaitingResync).toBe(false)
  })

  it('nối lại nhưng không có nước mới ⇒ không báo gì', () => {
    let state = connectionReducer(createConnectionState(), { type: 'open' })
    state = connectionReducer(state, { type: 'snapshot', moves: 4 })
    state = connectionReducer(state, { type: 'closed' })
    state = connectionReducer(state, { type: 'open' })
    state = connectionReducer(state, { type: 'snapshot', moves: 4 })
    expect(state.resyncNotice).toBe('')
  })

  it('báo resync chỉ MỘT lần — snapshot kế tiếp xóa notice', () => {
    let state = connectionReducer(createConnectionState(), { type: 'open' })
    state = connectionReducer(state, { type: 'snapshot', moves: 2 })
    state = connectionReducer(state, { type: 'closed' })
    state = connectionReducer(state, { type: 'open' })
    state = connectionReducer(state, { type: 'snapshot', moves: 5 })
    expect(state.resyncNotice).not.toBe('')
    state = connectionReducer(state, { type: 'snapshot', moves: 6 })
    expect(state.resyncNotice).toBe('')
  })

  it('missedMoves không trả số âm', () => {
    expect(missedMoves(6, 4)).toBe(0)
    expect(missedMoves(4, 9)).toBe(5)
  })
})
