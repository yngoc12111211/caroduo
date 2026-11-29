# NFR-O2 — Error tracking (client + server)

Ngày: 2026-11-30 · Commit: local `main` (xem log) · Trạng thái: **implemented + verified**

## 1. Yêu cầu

NFR-O2 (PRD 9.5): bắt lỗi client + server, có stack trace, gắn anonymous ID;
không log cookie/secret/IP đầy; không làm hỏng trải nghiệm người chơi.

## 2. Quyết định thiết kế

- **Không Sentry / Pino**: thêm dependency tăng image + bề mặt supply-chain trên
  VPS `$5/tháng`. Output đi qua `logJson` (NFR-O1) ⇒ **cùng format JSON**, đổi
  sau không sửa pipeline.
- **Anonymous ID từ middleware**: `POST /api/errors` lấy `playerId` từ header
  `x-caroduo-player` do middleware verify (3-1/A4). Client **không gửi UUID**
  ⇒ không giả danh được ID người khác (body có `playerId` cũng bị bỏ qua).
- **Sanitize trước khi log**: cookie, token, secret, password, api_key, Bearer
  ⇒ `[redacted]`. Giới hạn 1.000 chars message / 4.000 chars stack / 300 URL.
- **Bounded rate limit**: tối đa 20 report / player / phút; Map tối đa 5.000
  player (xóa key cũ nhất) ⇒ attacker không spam RAM/log.
- **Server fatal**: `uncaughtException` log rồi `exit(1)` để supervisor restart —
  chạy tiếp với state hỏng tệ hơn downtime ngắn. `unhandledRejection` chỉ log.
  Handler chỉ cài trong `main()` của ws, **không** cài trong `createGateway()`
  để test integration không chiếm process handlers.
- **Reporter client**: `window.onerror` + `unhandledrejection`, `fetch` với
  `keepalive` (vẫn gửi khi rời trang), không retry, mọi lỗi bên trong bị nuốt.

## 3. File thay đổi

| File | Vai trò |
|---|---|
| `src/server/error-report.ts` | sanitize, normalize, `ErrorReportLimiter`, `installServerErrorTracking` |
| `src/app/api/errors/route.ts` | `POST /api/errors` — lấy ID từ header, log `error.client` |
| `src/client/errors/ErrorReporter.tsx` | `makeErrorReporter` (testable) + component cài global listeners |
| `src/app/layout.tsx` | mount `<ErrorReporter />` trong root layout |
| `src/server/ws/gateway.ts` | gọi `installServerErrorTracking` trong `main()` |
| `docs/deploy.md` | mục 7: error tracking + lọc log |
| `tests/unit/error-report.test.ts` | 12 test sanitize/normalize/limiter/handlers |
| `tests/unit/errors-route.test.ts` | 6 test route (401/400/429/sanitize/ID từ header) |
| `tests/unit/error-reporter.test.ts` | 3 test client payload + không throw |

## 4. Verification

- `$env:COOKIE_HMAC_SECRET=…; pnpm.cmd verify` ⇒ **102 file / 1289 test pass**,
  coverage core rules **100%**.
- Rebuild Docker `app` + `ws` xong; route `/api/errors` xuất hiện trong build.
- E2E hồi quy qua Caddy: pages **30/30**, daily **12/12**, AI+matchmaking
  **17/17**, rematch **13/13**, health **4/4**, alerts exit 0.
- Log thật trong Docker:
  `{"level":"error","event":"error.client","playerId":"…","message":"final check secret=[redacted]","source":"client",...}`
  ⇒ secret bị xóa, event name cụ thể (không dùng wildcard `error.*`), ID là
  anonymous UUID từ cookie đã verify.

## 5.Giới hạn / phần tiếp theo

- Chưa có UI hiển thị lỗi cho người chơi (cố tình — reporter im lặng).
- Chưa aggregate lỗi thành metric riêng; `NFR-O5` đã có `caroduo_error_rate_5m`
  từ `/metrics` dùng cùng luồng error ở gateway/route.
- NFR-O4 (cron WCM mỗi giờ) vẫn chưa xác nhận — WCM hiện ghi inline qua
  `recordWcm` trong gateway; không phải blocker cho v1.
