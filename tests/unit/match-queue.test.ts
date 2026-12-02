/** Story 4-4 AC2 — picker tier ±20%, widen sau 7.5s. */

import { describe, it, expect } from 'vitest'
import type { WebSocket } from 'ws'

import {
  MatchQueue,
  pickOpponent,
  tierOf,
  WIDEN_AFTER_MS,
} from '../../src/server/ws/match-queue'

function entry(playerId: string, wins: number, losses: number, enqueuedAt: number) {
  return {
    playerId,
    socket: {} as WebSocket,
    wins,
    losses,
    enqueuedAt,
    ruleSet: 'vn',
    boardSize: 15 as const,
  }
}

describe('tierOf', () => {
  it('played=0 ⇒ 5 (giữa thang), không NaN', () => {
    expect(tierOf({ wins: 0, losses: 0 })).toBe(5)
  })
  it('tỷ lệ thắng → tier 0..10', () => {
    expect(tierOf({ wins: 10, losses: 0 })).toBe(10)
    expect(tierOf({ wins: 0, losses: 10 })).toBe(0)
    expect(tierOf({ wins: 1, losses: 1 })).toBe(5)
    expect(tierOf({ wins: 3, losses: 1 })).toBe(8)
  })
})

describe('pickOpponent — AC2', () => {
  const now = 100_000

  it('ưu tiên tier GẦN NHẤT, không phải người chờ lâu nhất', () => {
    const candidates = [
      entry('far-old', 0, 10, now - 9_000), // tier 0, chờ lâu
      entry('near-new', 5, 5, now - 1_000), // tier 5
    ]
    const self = entry('self', 5, 5, now)
    expect(pickOpponent(candidates, self, now)).toBe(1)
  })

  it('cùng tier ⇒ người chờ lâu hơn thắng', () => {
    const candidates = [
      entry('new', 5, 5, now - 1_000),
      entry('old', 5, 5, now - 5_000),
    ]
    const self = entry('self', 5, 5, now)
    expect(pickOpponent(candidates, self, now)).toBe(1)
  })

  it('chênh > 2 tier ⇒ KHÔNG ghép trước 7.5s', () => {
    const candidates = [entry('weak', 0, 10, now - 1_000)]
    const self = entry('self', 9, 1, now) // tier 9 vs 0
    expect(pickOpponent(candidates, self, now)).toBe(-1)
  })

  it('sau 7.5s ⇒ nới ngưỡng, vẫn ghép được (< 15s)', () => {
    const candidates = [entry('weak', 0, 10, now - 8_000)]
    const self = entry('self', 9, 1, now)
    expect(pickOpponent(candidates, self, now + WIDEN_AFTER_MS)).toBe(0)
  })

  it('không ghép chính mình / khác luật / khác bàn', () => {
    const self = entry('self', 5, 5, now)
    const wrongRule = { ...entry('other', 5, 5, now), ruleSet: 'freestyle' }
    const wrongBoard = { ...entry('other2', 5, 5, now), boardSize: 19 as const }
    expect(pickOpponent([self], self, now)).toBe(-1)
    expect(pickOpponent([wrongRule], self, now)).toBe(-1)
    expect(pickOpponent([wrongBoard], self, now)).toBe(-1)
  })

  /**
   * ── LỖI 1 (sửa 2026-12-02) ───────────────────────────────────────────────
   * Ngưỡng nới được tính trên `self` — người VỪA bấm nút — nên nó luôn bằng 2
   * cho tới khi chính họ chờ đủ 7.5s. Hệ quả: người đã chờ 14s mà vẫn bị so
   * bằng ngưỡng hẹp, rồi một người lệch 10 tier vừa bấm thì CẢ HAI không được
   * ghép — dù đôi đó là lựa chọn duy nhất còn lại trước timeout 15s.
   *
   * Kịch bản thật: giải đấu 200 người, phần lớn người mới (tier 5), một nhóm
   * cao thủ (tier 9-10). Cao thủ chờ mãi rồi timeout dù có người chờ cùng lúc.
   */
  it('người chờ đã lâu được nới ngưỡng, dù người mới vào còn trong hạn', () => {
    const strong = entry('strong', 9, 1, now - 14_000) // chờ 14s → đã được nới
    const weak = entry('weak', 0, 10, now) // vừa vào → ngưỡng hẹp
    expect(pickOpponent([strong], weak, now)).toBe(0)
  })

  it('nới ngưỡng dựa trên người chờ LÂU HƠN, không nới sớm', () => {
    // Cả hai chưa chờ đủ 7.5s ⇒ vẫn ngưỡng hẹp.
    const fresh = entry('fresh', 9, 1, now - 1_000)
    const self = entry('self', 0, 10, now)
    expect(pickOpponent([fresh], self, now)).toBe(-1)
  })
})

describe('MatchQueue', () => {
  it('add/remove/has, enqueue lại thay thế entry cũ', () => {
    const queue = new MatchQueue()
    const a = entry('a', 1, 1, 1)
    queue.add(a)
    expect(queue.size).toBe(1)
    expect(queue.has('a')).toBe(true)
    queue.add({ ...a, enqueuedAt: 2 })
    expect(queue.size).toBe(1)
    expect(queue.remove('a')).toBe(true)
    expect(queue.remove('a')).toBe(false)
    expect(queue.size).toBe(0)
  })

  it('takePair gỒI đối thủ ra khỏi queue', () => {
    const queue = new MatchQueue()
    const a = entry('a', 5, 5, 100)
    const b = entry('b', 5, 5, 90)
    queue.add(a)
    queue.add(b)
    const picked = queue.takePair(a, 100)
    expect(picked?.playerId).toBe('b')
    expect(queue.size).toBe(1)
    expect(queue.has('b')).toBe(false)
  })

  it('clear làm rỗng (shutdown không treo)', () => {
    const queue = new MatchQueue()
    queue.add(entry('a', 0, 0, 0))
    queue.clear()
    expect(queue.size).toBe(0)
  })
})
