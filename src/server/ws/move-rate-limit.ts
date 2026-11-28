/**
 * Rate limit nước đi — story 4-6 D1. RAM sliding window, KHÔNG Redis.
 *
 * F-20 AC3: > 10 move / 5s / playerId ⇒ chặn. Đếm TRƯỚC validate (D2) —
 * kể cả nước sai lượt cũng tiêu quota, nếu không attacker spam nước sai
 * vượt qua giới hạn. Restart gateway reset counter — chấp nhận v1 (như 3-6
 * dùng DB thay counter, nhưng move quá ngắn hạn nên RAM là đủ).
 *
 * `now` injectable để test không sleep 5s (D3).
 */

export const MOVE_LIMIT = 10
export const MOVE_WINDOW_MS = 5_000

export class MoveRateLimiter {
  private readonly hits = new Map<string, number[]>()

  constructor(private readonly windowMs: number = MOVE_WINDOW_MS) {}

  /**
   * @returns true nếu ĐƯỢC đi (đã ghi nhận timestamp), false nếu vượt ngưỡng.
   */
  check(playerId: string, now = Date.now()): boolean {
    const cutoff = now - this.windowMs
    const previous = (this.hits.get(playerId) ?? []).filter((ts) => ts > cutoff)
    if (previous.length >= MOVE_LIMIT) {
      this.hits.set(playerId, previous)
      return false
    }
    previous.push(now)
    this.hits.set(playerId, previous)
    return true
  }

  reset(playerId?: string): void {
    if (playerId === undefined) this.hits.clear()
    else this.hits.delete(playerId)
  }

  /** Số request còn lại trong cửa sổ hiện tại — test/telemetry. */
  remaining(playerId: string, now = Date.now()): number {
    const cutoff = now - this.windowMs
    const count = (this.hits.get(playerId) ?? []).filter((ts) => ts > cutoff).length
    return Math.max(0, MOVE_LIMIT - count)
  }
}
