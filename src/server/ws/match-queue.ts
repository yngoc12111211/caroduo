/**
 * Hàng đợi ghép trận — story 4-4 D1/D2.
 *
 * Queue nằm trong WS gateway (1 process self-hosted). `pickOpponent` là hàm
 * THUẦN — test tier ±20% không cần socket/DB (D2).
 *
 * ── Win rate ──────────────────────────────────────────────────────────────
 * Không có cột `wins` trong DB. Repo đếm từ `games`; queue chỉ nhận số đã tính.
 * Tier = round(wins / played * 10) ∈ [0,10]. ±2 tier ≈ ±20 điểm phần trăm.
 * Sau 7.5s chờ, nới ngưỡng để vẫn ghép được trước 15s (F-10 AC1).
 */

import type { WebSocket } from 'ws'

import type { BoardSize } from '../../shared/types'

export interface QueueEntry {
  readonly playerId: string
  readonly socket: WebSocket
  readonly wins: number
  readonly losses: number
  readonly enqueuedAt: number
  readonly ruleSet: string
  readonly boardSize: BoardSize
}

export function tierOf(entry: Pick<QueueEntry, 'wins' | 'losses'>): number {
  const played = entry.wins + entry.losses
  if (played === 0) return 5 // người mới — giữa thang
  return Math.max(0, Math.min(10, Math.round((entry.wins / played) * 10)))
}

export const MATCH_TIMEOUT_MS = 15_000
export const WIDEN_AFTER_MS = 7_500

/**
 * Chọn đối thủ TỐT NHẤT trong queue (không lấy chính mình).
 * @param now epoch ms — injectable để test không sleep.
 * @returns index trong `entries`, hoặc -1.
 */
export function pickOpponent(
  entries: readonly QueueEntry[],
  self: QueueEntry,
  now: number,
): number {
  const selfTier = tierOf(self)
  const selfWaitingMs = now - self.enqueuedAt

  let bestIndex = -1
  let bestDiff = Number.POSITIVE_INFINITY
  let bestWait = Number.POSITIVE_INFINITY

  for (let i = 0; i < entries.length; i += 1) {
    const candidate = entries[i]
    if (candidate === undefined || candidate.playerId === self.playerId) continue
    if (candidate.ruleSet !== self.ruleSet || candidate.boardSize !== self.boardSize) continue

    /**
     * Ngưỡng nới phải tính trên người chờ LÂU HƠN trong cặp, không chỉ `self`.
     *
     * Bản cũ dùng `now - self.enqueuedAt` cho cả hai phía. Vì `self` là người
     * VỪA bấm nút (gateway gọi `takePair(entry, entry.enqueuedAt)` ngay sau khi
     * vào queue) nên ngưỡng luôn = 2. Hệ quả: người đã chờ 14s vẫn bị so bằng
     * ngưỡng hẹp, và nếu đối thủ tiềm năng vừa vào thì cả hai đều không ghép
     * được — dù họ là cặp duy nhất còn lại trước timeout 15s.
     *
     * Người chờ lâu là người đang "cần" được ghép hơn; nới theo họ là đúng ý
     * đồ của F-10 AC2 (ưu tiên gần tier, nhưng KHÔNG để ai phải chờ vô ích).
     */
    const candidateWaitingMs = now - candidate.enqueuedAt
    const waitedMs = Math.max(selfWaitingMs, candidateWaitingMs)
    const maxDiff = waitedMs >= WIDEN_AFTER_MS ? 10 : 2

    const diff = Math.abs(tierOf(candidate) - selfTier)
    if (diff > maxDiff) continue

    const wait = candidateWaitingMs
    // Ưu tiên chênh tier nhỏ nhất, rồi người chờ lâu nhất.
    if (diff < bestDiff || (diff === bestDiff && wait > bestWait)) {
      bestIndex = i
      bestDiff = diff
      bestWait = wait
    }
  }
  return bestIndex
}

/** Queue RAM với timer — gateway gọi enqueue/cancel/remove. */
export class MatchQueue {
  private readonly entries: QueueEntry[] = []

  get size(): number {
    return this.entries.length
  }

  /** Tìm đối thủ và gỒI cả hai ra khỏi queue khi ghép. */
  takePair(entry: QueueEntry, now = Date.now()): QueueEntry | null {
    const index = pickOpponent(this.entries, entry, now)
    if (index < 0) return null
    const opponent = this.entries[index]
    if (opponent === undefined) return null
    this.entries.splice(index, 1)
    return opponent
  }

  add(entry: QueueEntry): void {
    const existing = this.entries.findIndex((item) => item.playerId === entry.playerId)
    if (existing >= 0) this.entries.splice(existing, 1)
    this.entries.push(entry)
  }

  remove(playerId: string): boolean {
    const index = this.entries.findIndex((item) => item.playerId === playerId)
    if (index < 0) return false
    this.entries.splice(index, 1)
    return true
  }

  has(playerId: string): boolean {
    return this.entries.some((item) => item.playerId === playerId)
  }

  clear(): void {
    this.entries.length = 0
  }
}
