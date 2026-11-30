/**
 * NFR-S3 — rate limit HTTP theo IP: 100 request / phút / IP.
 *
 * Middleware Next.js gọi `checkIpRateLimit` cho mọi request (trừ static đã bị
 * matcher loại). In-memory, bounded — cùng tư duy với `ErrorReportLimiter`.
 *
 * ── Vì sao ở middleware, không ở Caddy ────────────────────────────────────
 * Caddy standard (`caddy:2-alpine`) không có module rate_limit built-in; plugin
 * cần custom build. Enforce trong app bảo vệ cả local/dev và mọi môi trường
 * chạy cùng code.
 *
 * ── Bounded ────────────────────────────────────────────────────────────────
 * Map có tối đa `MAX_TRACKED_IPS` key. Khi đầy, xóa key cũ nhất (FIFO theo
 * insertion). Attacker spam nhiều IP khác nhau sẽ tự xoay key — chấp nhận được
 * trên VPS nhỏ; mục tiêu là chặn flood rõ ràng, không phải hệ thống anti-DDoS.
 */

import { IP_RATE_LIMIT, IP_RATE_WINDOW_MS } from '../shared/rate-limit'

const MAX_TRACKED_IPS = 10_000

export interface IpRateStatus {
  readonly limited: boolean
  /** Số giây còn lại trong cửa sổ — dùng cho `Retry-After`. >= 1 khi limited. */
  readonly retryAfterSeconds: number
}

export class IpRateLimiter {
  private readonly hits = new Map<string, number[]>()

  constructor(
    private readonly windowMs: number = IP_RATE_WINDOW_MS,
    private readonly max: number = IP_RATE_LIMIT,
    private readonly maxTracked: number = MAX_TRACKED_IPS,
  ) {}

  check(ip: string, nowMs: number = Date.now()): IpRateStatus {
    const cutoff = nowMs - this.windowMs
    const recent = (this.hits.get(ip) ?? []).filter((at) => at > cutoff)

    if (recent.length >= this.max) {
      this.hits.set(ip, recent)
      const oldest = recent[0] ?? nowMs
      const remainingMs = this.windowMs - (nowMs - oldest)
      return {
        limited: true,
        retryAfterSeconds: Math.max(1, Math.ceil(remainingMs / 1000)),
      }
    }

    recent.push(nowMs)
    if (!this.hits.has(ip) && this.hits.size >= this.maxTracked) {
      const oldestKey = this.hits.keys().next().value
      if (oldestKey !== undefined) this.hits.delete(oldestKey)
    }
    this.hits.set(ip, recent)
    return { limited: false, retryAfterSeconds: 0 }
  }

  /** Test helper — xoá state giữa các case. */
  reset(): void {
    this.hits.clear()
  }
}

export const ipRateLimiter = new IpRateLimiter()

/** Trích IP client từ request. Caddy/proxy đặt X-Forwarded-For. */
export function clientIp(request: Request): string {
  const xff = request.headers.get('x-forwarded-for')
  if (xff !== null) {
    const first = xff.split(',')[0]?.trim()
    if (first !== undefined && first.length > 0) return first
  }
  const real = request.headers.get('x-real-ip')?.trim()
  if (real !== undefined && real.length > 0) return real
  return 'unknown'
}

/**
 * IP được miễn NFR-S3.
 *
 * Exempt loopback + private/link-local (RFC1918, Docker bridge, ULA) vì:
 * - E2E và health probe chạy từ host qua Caddy/Docker thấy IP gateway private.
 * - Traffic internet thật qua Caddy mang IP public trong X-Forwarded-For.
 * - Request nội bộ Docker (app↔ws) không đi qua Next middleware.
 *
 * `unknown` KHÔNG exempt (fail closed) — nếu proxy quên set XFF, gom tất cả vào
 * một bucket là noisy nhưng an toàn hơn tắt bảo vệ. Trade-off có chủ đích:
 * deploy sau proxy sai cấu hình sẽ bị 429 (dễ phát hiện) thay vì mở toang.
 */
export function isExemptIp(ip: string): boolean {
  if (ip === 'unknown' || ip.length === 0) return false
  if (ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1') return true
  if (/^10\./.test(ip)) return true
  if (/^192\.168\./.test(ip)) return true
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return true
  if (/^169\.254\./.test(ip)) return true // link-local
  if (/^[fF][cCdD]/.test(ip)) return true // IPv6 ULA fc00::/7
  if (/^[fF][eE][89abAB]/.test(ip)) return true // IPv6 link-local fe80::/10
  if (/^::ffff:(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.|127\.|169\.254\.)/.test(ip)) return true
  return false
}
