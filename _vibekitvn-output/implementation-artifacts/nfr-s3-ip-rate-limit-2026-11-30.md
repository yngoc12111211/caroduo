# NFR-S3 — HTTP rate limit 100 request/phút/IP (2026-11-30)

## Mục tiêu

PRD 9.4: "Rate limit: 20 phòng/giờ/ID, 10 nước đi/5 giây/ID, 100 request/phút/IP."
Hai giới hạn đầu đã có; thiếu giới hạn HTTP theo IP.

## Thay đổi

- `src/shared/rate-limit.ts`: thêm `IP_RATE_LIMIT=100`, `IP_RATE_WINDOW_MS=60_000`, `IP_RATE_WINDOW_SECONDS`.
- `src/server/ip-rate-limit.ts`: `IpRateLimiter` in-memory bounded (10k IP, FIFO eviction khi đầy), `clientIp()` lấy phần tử đầu `X-Forwarded-For` rồi `X-Real-Ip` rồi `unknown`; `isExemptIp()` miễn loopback + private/link-local (RFC1918, 172.16-31, 169.254, ULA fc00::/7, fe80::/10, IPv4-mapped tương ứng). `unknown` **fail-closed** (không miễn).
- `src/middleware.ts`: check IP limit **trước** khi gắn cookie/player header để request bị chặn không tạo side effect. `/health` và `/metrics` được miễn cho monitor/alert checker. Trả `429` + `Retry-After` + `Cache-Control: no-store` + body `{error:'rate_limited'}`.
- `docs/deploy.md`: thêm mục "Rate limit HTTP theo IP (NFR-S3)" với lưu ý proxy phải set `X-Forwarded-For` đúng.

## Kiểm thử

- `tests/unit/ip-rate-limit.test.ts` (9): max+1 bị 429, hết cửa sổ, cửa sổ theo IP, bounded eviction, Retry-After làm tròn, reset, clientIp XFF/x-real-ip/unknown, isExemptIp.
- `tests/unit/middleware-rate-limit.test.ts` (4): 101st request 429+Retry-After+no-store, IP khác cửa sổ riêng, `/health`/`/metrics` miễn, request bị chặn không set cookie.
- `tests/unit/middleware-session.test.ts`: thêm `ipRateLimiter.reset()` ở `beforeEach` để tránh rò state giữa test.
- `pnpm verify`: **107 file / 1318 test pass**, core 100/100/100/100.

## Ghi chú vận hành

- Chạy trong Next middleware (mọi request non-static theo matcher), không phụ thuộc Caddy plugin.
- E2E/probe nội bộ qua Docker gateway/private IP được miễn; traffic internet thật qua Caddy mang IP public trong XFF nên vẫn bị limit.
- Nếu deploy sau proxy quên set `X-Forwarded-For`, request có thể bị gom bucket và 429 (noisy nhưng an toàn hơn tắt bảo vệ).
