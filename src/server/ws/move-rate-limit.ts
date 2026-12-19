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

/**
 * Trần số playerId được theo dõi cùng lúc — NFR-O2 "bounded".
 *
 * ── Vì sao cần (sửa 2026-12-06) ────────────────────────────────────────────
 * `hits` là Map theo playerId. Gateway chạy hàng tháng không restart, mà mỗi
 * người chơi MỚI nhận cookie mới (ẩn danh trình duyệt, bot quét link
 * `/r/<mã>`), nên số key tăng theo LƯỢNG TRUY CẬP chứ không theo số người dùng
 * thật. Không có trần ⇒ Map phình tới khi container hết RAM.
 *
 * `IpRateLimiter` đã có `MAX_TRACKED_KEYS = 10_000` từ đầu; limiter này bị bỏ
 * sót. Cùng giá trị để hai lớp có cùng mức chịu tải.
 */
export const MAX_TRACKED_MOVE_KEYS = 10_000

export class MoveRateLimiter {
  private readonly hits = new Map<string, number[]>()

  /**
   * `limit` tuỳ chọn (thêm 2026-12-20): chat nhanh dùng CÙNG thuật toán cửa sổ
   * trượt nhưng ngưỡng thấp hơn nước đi. Mặc định giữ nguyên `MOVE_LIMIT` để
   * caller cũ không đổi hành vi.
   */
  constructor(
    private readonly windowMs: number = MOVE_WINDOW_MS,
    private readonly maxTracked: number = MAX_TRACKED_MOVE_KEYS,
    private readonly limit: number = MOVE_LIMIT,
  ) {}

  /**
   * @returns true nếu ĐƯỢC đi (đã ghi nhận timestamp), false nếu vượt ngưỡng.
   */
  check(playerId: string, now = Date.now()): boolean {
    const cutoff = now - this.windowMs
    const previous = (this.hits.get(playerId) ?? []).filter((ts) => ts > cutoff)
    if (previous.length >= this.limit) {
      this.hits.set(playerId, previous)
      return false
    }
    previous.push(now)
    // Chỉ đẩy key khi THÊM key mới — niềm tin FIFO theo insertion của `Map`.
    // Key đã có được `set` lại nhưng `Map` giữ nguyên vị trí chèn cũ, nên không
    // làm sai thứ tự "cũ nhất".
    if (!this.hits.has(playerId) && this.hits.size >= this.maxTracked) {
      const oldest = this.hits.keys().next().value
      if (oldest !== undefined) this.hits.delete(oldest)
    }
    this.hits.set(playerId, previous)
    return true
  }

  reset(playerId?: string): void {
    if (playerId === undefined) this.hits.clear()
    else this.hits.delete(playerId)
  }

  /** Test/telemetry — số playerId đang được theo dõi (kiểm trần bounded). */
  trackedKeys(): number {
    return this.hits.size
  }

  /** Số request còn lại trong cửa sổ hiện tại — test/telemetry. */
  remaining(playerId: string, now = Date.now()): number {
    const cutoff = now - this.windowMs
    const count = (this.hits.get(playerId) ?? []).filter((ts) => ts > cutoff).length
    return Math.max(0, this.limit - count)
  }
}
