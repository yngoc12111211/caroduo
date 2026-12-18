/**
 * Middleware gắn anonymous ID vào MỌI request — F-13, NFR-S2, A4.
 *
 * ── Tin cookie, KHÔNG tin header từ client ───────────────────────────────
 * Route handler đọc `x-caroduo-player` từ request. Nếu middleware không xoá
 * header do client gửi rồi tự gán lại, attacker chỉ cần gửi header giả là
 * chiếm ID bất kỳ (architecture A4). Ở đây luôn `headers.delete()` trước.
 *
 * ── Không chặn trang tĩnh ───────────────────────────────────────────────
 * Mọi request đi qua; trang `/board` vẫn render khi chưa có cookie, chỉ được
 * gắn cookie mới. Không bắt người xem thử phải đăng ký.
 *
 * ── Rate limit 2 lớp (NFR-S3) ────────────────────────────────────────────
 * Lớp theo IP chỉ là trần chống flood thô (1200/phút) — không phải giới hạn
 * của sản phẩm. Lớp điều tiết thật khoá theo NGƯỜI CHƠI (100/phút) để 200
 * người dùng chung một wifi vẫn chơi được. Xem `shared/rate-limit.ts`.
 */

import { NextRequest, NextResponse } from 'next/server'

import {
  COOKIE_NAME,
  PLAYER_HEADER,
  cookieOptions,
  createSessionConfig,
  signPlayerId,
  verifyPlayerId,
  type SessionConfig,
} from './server/session'
import { clientIp, ipRateLimiter, isExemptIp, playerRateLimiter } from './server/ip-rate-limit'

// Module-level — Next middleware được gọi mỗi request; không tạo HMAC config
// lại từ env mỗi lần (dù rẻ) để tránh dev sinh secret mới giữa chừng.
const sessionConfig = createSessionConfig()

type Limiter = { check(key: string, nowMs?: number): { limited: boolean; retryAfterSeconds: number } }

export interface ApplySessionOptions {
  /** Inject limiter IP cho test; mặc định dùng singleton module-level. */
  readonly limiter?: Limiter
  /** Inject limiter NGƯỜI CHƠI cho test. */
  readonly playerLimiter?: Limiter
  readonly nowMs?: number
}

/** 429 dùng chung cho cả 2 lớp — cùng hình dạng response để client xử lý 1 kiểu. */
function tooManyRequests(retryAfterSeconds: number): NextResponse {
  return NextResponse.json(
    { error: 'rate_limited', note: 'Quá nhiều yêu cầu. Thử lại sau ít phút.' },
    {
      status: 429,
      headers: {
        'Retry-After': String(retryAfterSeconds),
        'Cache-Control': 'no-store',
      },
    },
  )
}

/**
 * Logic middleware tách riêng để unit test truyền config tường minh. Dùng config
 * module-level trong test sẽ khác env (`NODE_ENV=test`) ⇒ verify sai.
 */
export function applySession(
  request: NextRequest,
  config: SessionConfig,
  options: ApplySessionOptions = {},
): NextResponse {
  const path = request.nextUrl.pathname
  // `/health` + `/metrics` miễn cả 2 lớp: uptime/alert checker không được tự
  // khoá mình (chúng chạy mỗi phút từ một IP cố định).
  const exempt = path === '/health' || path === '/metrics'

  // ── Lớp 2: trần chống flood theo IP ──────────────────────────────────────
  // Chạy TRƯỚC khi gắn cookie để request bị chặn không tạo side effect.
  if (!exempt) {
    const ip = clientIp(request)
    // Loopback/private exempt: E2E chạy từ host qua Caddy/Docker thấy IP gateway
    // private. IP public thật từ internet vẫn bị limit. `unknown` fail-closed.
    if (!isExemptIp(ip)) {
      const limiter = options.limiter ?? ipRateLimiter
      const status = limiter.check(ip, options.nowMs)
      if (status.limited) return tooManyRequests(status.retryAfterSeconds)
    }
  }

  const raw = request.cookies.get(COOKIE_NAME)?.value
  const verified = verifyPlayerId(raw, config)

  // Xoá header NGƯỢC rồi mới gán — thứ tự này là bảo mật, không phải tối ưu.
  const headers = new Headers(request.headers)
  headers.delete(PLAYER_HEADER)

  const hasIdentity = verified.ok && verified.playerId !== null
  // Header luôn là UUID THUẦN — cùng định dạng ở cả 2 nhánh.
  // Cookie thì chứa `<uuid>.<hmac>`; route handler KHÔNG được tự parse cookie.
  // Tách 2 nhánh tường minh để TS biết `signedCookie` không null ở nhánh cấp mới.
  if (hasIdentity) {
    const playerId = verified.playerId
    if (!exempt) {
      const limiter = options.playerLimiter ?? playerRateLimiter
      const status = limiter.check(playerId, options.nowMs)
      if (status.limited) return tooManyRequests(status.retryAfterSeconds)
    }
    headers.set(PLAYER_HEADER, playerId)
    return NextResponse.next({ request: { headers } })
  }

  const signedCookie = signPlayerId(config)
  const newPlayerId = signedCookie.slice(0, signedCookie.indexOf('.'))

  // Người chơi vừa được cấp ID cũng bị đếm — kẻ spam không gửi cookie vẫn bị
  // khoá theo danh tính vừa cấp, không lách được bằng cách xoá cookie.
  if (!exempt) {
    const limiter = options.playerLimiter ?? playerRateLimiter
    const status = limiter.check(newPlayerId, options.nowMs)
    if (status.limited) return tooManyRequests(status.retryAfterSeconds)
  }

  headers.set(PLAYER_HEADER, newPlayerId)
  const response = NextResponse.next({ request: { headers } })
  response.cookies.set(COOKIE_NAME, signedCookie, cookieOptions(config))
  return response
}

export function middleware(request: NextRequest): NextResponse {
  return applySession(request, sessionConfig)
}

/**
 * Chạy cho mọi route trừ static assets — `/board` vẫn được gắn cookie.
 *
 * `runtime: 'nodejs'` BẮT BUỘC: middleware dùng `node:crypto` (HMAC + timingSafeEqual).
 * Edge Runtime không có `Buffer`/`node:crypto` ⇒ build fail. Next 15.5 đã stable
 * Node middleware; đây là lý do chọn đúng version 15.5.29 (D9).
 */
export const config = {
  runtime: 'nodejs',
  matcher: ['/((?!_next/static|_next/image|favicon.ico|manifest\\.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
