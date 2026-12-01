/**
 * Suy ra origin công khai cho link chia sẻ (F-03) — bug thật gặp 2026-12-01.
 *
 * ── Vì sao KHÔNG dùng `request.nextUrl.origin` ──────────────────────────────
 * Next.js standalone bind `0.0.0.0:3000`. Khi app nằm sau reverse proxy (Caddy)
 * hoặc tunnel (cloudflared), request tới có `Host: 0.0.0.0:3000`, và
 * `nextUrl.origin` trả đúng cái host rác đó ⇒ link mời gửi cho bạn là
 * `https://0.0.0.0:3000/r/123456` — mở không được.
 *
 * ── Thứ tự ưu tiên ─────────────────────────────────────────────────────────
 *   0. `PUBLIC_ORIGIN` (env khai báo tay — luôn đúng, kể cả sau tunnel/PoC)
 *   1. `X-Forwarded-Host` + `X-Forwarded-Proto` (proxy đặt, host THẬT)
 *   2. `Host` (chạy trực tiếp, không qua proxy)
 *   3. `request.nextUrl.origin` — chỉ khi dùng được (test/không có header Host)
 *   4. fallback do caller truyền (thường `NEXT_PUBLIC_SITE_URL`)
 *
 * Host rỗng hoặc wildcard bind (`0.0.0.0`, `::`) bị coi là không dùng được và
 * rơi xuống bậc thấp hơn — đó chính là lỗi đã gặp.
 */

const UNUSABLE_HOSTS = new Set(['0.0.0.0', '::', '[::]', '*'])

export interface PublicOriginInput {
  /** `X-Forwarded-Host` thô (có thể là danh sách phân tách bằng dấu phẩy). */
  readonly forwardedHost: string | null
  /** `X-Forwarded-Proto` thô. */
  readonly forwardedProto: string | null
  /** `Host` thô. */
  readonly host: string | null
  /**
   * Origin mà framework tự suy ra (Next: `request.nextUrl.origin`). Chỉ dùng khi
   * KHÔNG có header Host nào — tức là chạy test/gọi handler trực tiếp. Không bao
   * giờ được ưu tiên hơn header, vì sau proxy nó chính là host rác.
   */
  readonly requestOrigin?: string | null
  /**
   * `PUBLIC_ORIGIN` — origin do người vận hành khai báo. Thắng mọi header.
   * Cần khi proxy GHI ĐÈ Host (cloudflared `--http-host-header`, vài PaaS/CDN);
   * lúc đó header không còn phản ánh host người chơi thấy. Sai định dạng thì
   * bỏ qua, không làm sập request.
   */
  readonly configuredOrigin?: string | null
  /** Dùng khi không suy ra được host dùng được. Phải là absolute URL. */
  readonly fallbackOrigin: string
}

function firstValue(raw: string | null): string | null {
  if (raw === null) return null
  const first = raw.split(',')[0]
  if (first === undefined) return null
  const trimmed = first.trim()
  return trimmed === '' ? null : trimmed
}

/** Tách port khỏi host, kể cả dạng IPv6 `[::1]:3000`. */
function hostnameOf(host: string): string {
  if (host.startsWith('[')) {
    const end = host.indexOf(']')
    return end === -1 ? host : host.slice(0, end + 1)
  }
  const colon = host.lastIndexOf(':')
  return colon === -1 ? host : host.slice(0, colon)
}

function schemeFrom(fallbackOrigin: string): 'http' | 'https' {
  return fallbackOrigin.startsWith('http://') ? 'http' : 'https'
}

/** Host đã lấy từ header có dùng được để dựng link chia sẻ hay không. */
function isUsableHost(host: string): boolean {
  if (UNUSABLE_HOSTS.has(host)) return false
  if (UNUSABLE_HOSTS.has(hostnameOf(host))) return false
  // Chặn header injection: chỉ cho ký tự hợp lệ trong host[:port].
  return /^[A-Za-z0-9.\-:[\]]+$/.test(host)
}

/** Origin tuyệt đối chỉ dùng được khi host của nó không phải wildcard bind. */
function usableAbsoluteOrigin(origin: string | null | undefined): string | null {
  if (origin === null || origin === undefined || origin === '') return null
  let parsed: URL
  try {
    parsed = new URL(origin)
  } catch {
    return null
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
  if (!isUsableHost(parsed.host)) return null
  // Bỏ dấu `/` cuối để ghép `${origin}/r/<code>` không bị `//`.
  return `${parsed.protocol}//${parsed.host}`
}

export function publicOrigin(input: PublicOriginInput): string {
  // 0. Khai báo tay thắng tất cả.
  const configured = usableAbsoluteOrigin(input.configuredOrigin)
  if (configured !== null) return configured

  const host = firstValue(input.forwardedHost) ?? firstValue(input.host)
  if (host === null) {
    // Test/gọi handler trực tiếp: tin origin của request nếu dùng được.
    return usableAbsoluteOrigin(input.requestOrigin) ?? input.fallbackOrigin
  }

  // Chặn host rác: wildcard bind của Docker/Next, hoặc ký tự không hợp lệ
  // trong host (chống header injection vào link chia sẻ).
  if (!isUsableHost(host)) {
    return usableAbsoluteOrigin(input.requestOrigin) ?? input.fallbackOrigin
  }

  const proto = (firstValue(input.forwardedProto) ?? '').toLowerCase()
  const scheme = proto === 'http' || proto === 'https' ? proto : schemeFrom(input.fallbackOrigin)
  return `${scheme}://${host}`
}

/**
 * Wrapper dùng trong route: đọc `process.env.PUBLIC_ORIGIN` + header của request.
 * Tách ra để mọi route/handler dựng link chia sẻ theo CÙNG một quy tắc.
 */
export function originFromHeaders(options: {
  readonly headers: { get(name: string): string | null }
  readonly requestOrigin?: string | null
  readonly environment?: { readonly PUBLIC_ORIGIN?: string }
}): string {
  const env = options.environment ?? process.env
  return publicOrigin({
    configuredOrigin: env.PUBLIC_ORIGIN ?? null,
    forwardedHost: options.headers.get('x-forwarded-host'),
    forwardedProto: options.headers.get('x-forwarded-proto'),
    host: options.headers.get('host'),
    requestOrigin: options.requestOrigin ?? null,
    // Cùng công thức với `og-meta.SITE_URL` nhưng không import Next-typed module,
    // để file này dùng được cả trong unit test thuần Node.
    fallbackOrigin: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://caroduo.com',
  })
}
