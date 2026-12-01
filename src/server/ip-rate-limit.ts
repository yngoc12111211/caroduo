/**
 * Rate limit 2 lớp — NFR-S3.
 *
 * ── Lớp 1: theo NGƯỜI CHƠI (100 request/phút) ──────────────────────────────
 * Đây là lớp điều tiết thật. Khoá theo playerId ẩn danh (cookie HMAC) nên 200
 * người dùng chung một IP vẫn có 200 cửa sổ riêng — đúng tình huống "200 người
 * cùng quán cà phê / lớp học / sự kiện".
 *
 * ── Lớp 2: theo IP (1200 request/phút) ────────────────────────────────────
 * Chỉ để chặn flood thô. Đặt cao để không bao giờ là giới hạn của người dùng
 * thật. Xem giải thích dài trong `shared/rate-limit.ts`.
 *
 * ── Vì sao ở middleware, không ở Caddy ────────────────────────────────────
 * Caddy standard (`caddy:2-alpine`) không có module rate_limit built-in; plugin
 * cần custom build. Enforce trong app bảo vệ cả local/dev và mọi môi trường
 * chạy cùng code.
 *
 * ── Bounded ────────────────────────────────────────────────────────────────
 * Map có tối đa `MAX_TRACKED_KEYS` key. Khi đầy, xóa key cũ nhất (FIFO theo
 * insertion). Attacker spam nhiều khoá khác nhau sẽ tự xoay key — chấp nhận được
 * trên VPS nhỏ; mục tiêu là chặn flood rõ ràng, không phải hệ thống anti-DDoS.
 */

import { IP_RATE_LIMIT, IP_RATE_WINDOW_MS, PLAYER_RATE_LIMIT } from '../shared/rate-limit'

const MAX_TRACKED_KEYS = 10_000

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
    private readonly maxTracked: number = MAX_TRACKED_KEYS,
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

/**
 * Lớp điều tiết theo NGƯỜI CHƠI — cửa sổ riêng cho mỗi playerId.
 *
 * Dùng CÙNG class limiter nhưng khoá là playerId. Hai instance tách biệt để
 * quota người chơi không lẫn với trần chống flood theo IP.
 */
export const playerRateLimiter = new IpRateLimiter(
  IP_RATE_WINDOW_MS,
  PLAYER_RATE_LIMIT,
  MAX_TRACKED_KEYS,
)

/**
 * Trích IP client từ request.
 *
 * ── Vì sao lấy phần tử CUỐI, không phải ĐẦU ────────────────────────────────
 * `X-Forwarded-For` là danh sách được các proxy NỐI THÊM: `client, proxy1, proxy2`.
 * Phần tử đầu do CLIENT tự gửi nên ai cũng bịa được ⇒ dùng nó để rate limit là
 * tự mở cửa: kẻ spam chỉ cần đổi `X-Forwarded-For: 10.0.0.<n>` mỗi request là
 * mỗi request rơi vào bucket mới, và vì IP private còn được miễn NFR-S3 nên
 * limit biến mất hoàn toàn (đã kiểm chứng bằng script 2026-12-02).
 *
 * Phần tử CUỐI là IP do proxy GẦN NHẤT (Caddy của mình) ghi vào — client không
 * chạm tới được khi Caddy là hop cuối. Đây là nguồn tin cậy duy nhất.
 *
 * Đánh đổi: nếu deploy sau CDN (Cloudflare) thì phần tử cuối là IP của CDN ⇒
 * mọi người chung 1 bucket. Trường hợp đó set `TRUSTED_PROXY_HOPS=<n>` để lùi
 * thêm n hop về phía trái (xem `trustedHopIndex`).
 */
export function clientIp(request: Request): string {
  const xff = request.headers.get('x-forwarded-for')
  if (xff !== null) {
    const parts = xff
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part.length > 0)
    if (parts.length > 0) {
      const hops = trustedProxyHops()
      // hops = 0 (mặc định, Caddy là hop cuối) ⇒ lấy phần tử cuối.
      const index = Math.max(0, parts.length - 1 - hops)
      return parts[index] ?? 'unknown'
    }
  }
  const real = request.headers.get('x-real-ip')?.trim()
  if (real !== undefined && real.length > 0) return real
  return 'unknown'
}

/**
 * Số proxy TIN CẬY đứng sau (phía phải) ngoài Caddy của mình.
 *
 * `TRUSTED_PROXY_HOPS=0` (mặc định): Caddy là hop cuối ⇒ lấy phần tử cuối XFF.
 * `TRUSTED_PROXY_HOPS=1`: có thêm Cloudflare/CDN ⇒ lấy phần tử áp chót.
 *
 * Sai cấu hình thì hoặc gom mọi người vào 1 bucket (an toàn, dễ thấy 429), hoặc
 * tin IP client bịa (nguy hiểm). Vì vậy giá trị mặc định là 0 — an toàn nhất.
 */
function trustedProxyHops(): number {
  const raw = process.env.TRUSTED_PROXY_HOPS
  if (raw === undefined) return 0
  const parsed = Number.parseInt(raw, 10)
  if (!Number.isFinite(parsed) || parsed < 0) return 0
  return Math.min(parsed, 8)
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
