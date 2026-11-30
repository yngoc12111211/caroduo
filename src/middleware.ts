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
import { clientIp, ipRateLimiter, isExemptIp } from './server/ip-rate-limit'

// Module-level — Next middleware được gọi mỗi request; không tạo HMAC config
// lại từ env mỗi lần (dù rẻ) để tránh dev sinh secret mới giữa chừng.
const sessionConfig = createSessionConfig()

export interface ApplySessionOptions {
  /** Inject limiter cho test; mặc định dùng singleton module-level. */
  readonly limiter?: { check(ip: string, nowMs?: number): { limited: boolean; retryAfterSeconds: number } }
  readonly nowMs?: number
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
  // NFR-S3 — 100 request/phút/IP. Check TRƯỚC khi gắn cookie/ID để request
  // bị chặn không tạo side effect. `/health` và `/metrics` được miễn để
  // uptime/alert checker không tự khóa mình (chúng cũng rất rẻ).
  const path = request.nextUrl.pathname
  const exempt = path === '/health' || path === '/metrics'
  const limiter = options.limiter ?? ipRateLimiter
  if (!exempt) {
    const ip = clientIp(request)
    // Loopback/private exempt: E2E chạy từ host qua Caddy/Docker thấy IP gateway
    // private. IP public thật từ internet vẫn bị limit. `unknown` fail-closed.
    if (!isExemptIp(ip)) {
      const status = limiter.check(ip, options.nowMs)
      if (status.limited) {
        return NextResponse.json(
          { error: 'rate_limited', note: 'Quá nhiều yêu cầu. Thử lại sau ít phút.' },
          {
            status: 429,
            headers: {
              'Retry-After': String(status.retryAfterSeconds),
              'Cache-Control': 'no-store',
            },
          },
        )
      }
    }
  }
  const raw = request.cookies.get(COOKIE_NAME)?.value
  const verified = verifyPlayerId(raw, config)

  // Xoá header NGƯỚC rồi mới gán — thứ tự này là bảo mật, không phải tối ưu.
  const headers = new Headers(request.headers)
  headers.delete(PLAYER_HEADER)

  if (verified.ok && verified.playerId !== null) {
    headers.set(PLAYER_HEADER, verified.playerId)
    return NextResponse.next({ request: { headers } })
  }

  // Header luôn là UUID THUẦN — cùng định dạng với nhánh cookie hợp lệ ở trên.
  // Cookie thì chứa `<uuid>.<hmac>`; route handler KHÔNG được tự parse cookie.
  const signed = signPlayerId(config)
  const playerId = signed.slice(0, signed.indexOf('.'))
  headers.set(PLAYER_HEADER, playerId)
  const response = NextResponse.next({ request: { headers } })
  response.cookies.set(COOKIE_NAME, signed, cookieOptions(config))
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
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
