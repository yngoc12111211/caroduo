---
story_key: '7-2'
epic_key: 'E7'
title: 'WCM counter job + endpoint /metrics (NFR-O4, NFR-O3)'
status: review
created: '2026-11-29'
priority: 'P0'
sprint: 'S7'
depends_on: ['1-3', '6-4', '7-1']
blocks: ['7-6']
ac_verified: '5/5'
test_count: 23
---

# Story: WCM + metrics

**Status:** review

## Yêu cầu

- NFR-O3: north-star metric = WCM (Weekly Completed Matches) — đếm ván
  PvP hoàn thành mỗi tuần.
- NFR-O4: `/metrics` trả RED metrics (Rate, Errors, Duration) cho monitoring.
- Epic AC: WCM đếm từng ngày, có số liệu để đối chiếu north-star.
- F-18 AC4: ván kết thúc ⇒ cập nhật leaderboard **+ điểm WCM**.
- F-11 AC2: ván AI KHÔNG tính WCM.

## Quyết định

### D1 — `src/server/repo/wcm.ts`: đếm WCM theo ngày/tuần

- `recordWcm(db, endedAt)` — UPSERT `wcm_daily(day, matches)` với
  `day = endedAt` UTC `YYYY-MM-DD`. Chỉ ván PvP (dùng `AI_EXCLUDED` từ 6-4).
- `wcmForDay(db, day)`, `wcmForWeek(db, now)` — đọc số liệu.
- `weekStart()` import từ `leaderboard.ts` (dùng chung, không tự viết lại).
- Gateway gọi `recordWcm` cạnh `recordLeaderboardForGame` trong `game_over`.

### D2 — `src/server/repo/metrics.ts`: RED metrics RAM

- Không thêm dependency (prom-client) — dùng bộ đếm RAM đơn giản:
  `recordRequest({ method, route, status, durationMs })`.
- `snapshot()` trả `{ requests, errors, p50Ms, p95Ms, p99Ms, byRoute }`
  tính từ CỘNG SỐ bị giới hạn (ring buffer 10_000 mẫu), không giữ vô hạn.
- Chỉ đếm request HTTP tới API (`/api/*`) + WS message (`move`, `join`,
  `match`) — instrumentation trong middleware/gateway nhẹ (<0.1ms).

### D3 — `GET /metrics`: text/plain, không lộ UUID

- Output định dạng Prometheus-lite:
  ```
  caroduo_requests_total{route="/api/rooms"} 123
  caroduo_request_errors_total 4
  caroduo_request_duration_p95_ms 187
  caroduo_wcm_week 456
  ```
- KHÔNG lộ playerId, IP, room code (bảo mật NFR-S1).
- Route public (monitoring cần gọi từ UptimeRobot), nhưng chỉ trả số tổng hợp.

### D4 — Test

- Integration PGlite: ván PvP tăng `wcm_daily`, ván AI không tăng;
  `wcmForWeek` cộng đúng 7 ngày; cùng ngày UPSERT không nhân đôi.
- Unit metrics: ring buffer cap, p95 đúng, không lộ PII.
- `GET /metrics` trả 200 text/plain, chứa `caroduo_wcm_week`.

## Acceptance Criteria

- AC1: ván PvP kết thúc ⇒ `wcm_daily[day].matches` +1; ván AI ⇒ không đổi.
- AC2: `wcmForWeek` cộng đúng các ngày trong tuần (UTC, thứ Hai).
- AC3: `/metrics` trả RED (requests/errors/p95) + WCM tuần, không lộ PII.
- AC4: ring buffer giới hạn 10_000 mẫu.
- AC5: verify + build exit 0.

## Tasks

- [x] Task 1 — `wcm.ts` + gateway wire + integration test AC1/AC2.
- [x] Task 2 — `metrics.ts` (D2) + route `/metrics` (D3) + unit test AC3/AC4.
- [x] Task 3 — verify + build + artifact.

## Dev Agent Record

**Ngày:** 2026-11-29

### Kết quả

- **AC1 — PASS.** `recordWcm` UPSERT `wcm_daily(day, matches)`; 2 ván cùng ngày
  ⇒ `matches = 2` (không nhân đôi row). Ván AI trả `false`, bảng giữ 0 — cùng
  `AI_EXCLUDED` từ 6-4. Ván `status='playing'` cũng trả `false`.
- **AC2 — PASS.** `wcmForWeek` cộng `day >= weekStart(now)`; ván tuần trước
  không lọt vào tuần này (test T2 vs CN tuần trước).
- **AC3 — PASS.** `GET /metrics` trả `text/plain`, có
  `caroduo_requests_total`, `_errors_total`, `_duration_p50/p95/p99_ms`,
  `caroduo_wcm_week`. Test khẳng định body không chứa UUID hay mã phòng.
- **AC4 — PASS.** Ring buffer: ghi 10 005 mẫu ⇒ `buffered = 10_000`,
  `requests = 10_005` (bộ đếm vẫn đủ).
- **AC5 — PASS.** `pnpm verify`: **74 file / 985 test**, coverage
  `100/100/100/100`. `pnpm build`: exit 0, route `ƒ /metrics` hiện diện.

### Hai lỗi phát hiện khi test (đã sửa)

1. **Test p99 sai số học.** Test cũ ghi 100 mẫu chậm trên 10 000 mẫu (đúng 1%)
   rồi kỳ vọng `p99 = 500`. Với `ceil(0.99 × 10 000) - 1 = 9 899`, mẫu ở vị trí
   9 899 vẫn là mẫu cũ (1ms) ⇒ p99 = 1 là **đúng**. Sửa test thành 200 mẫu (2%)
   — vượt ngưỡng 1% nên p99 thật sự thấy mẫu chậm.
2. **Route label nổ cardinality + lộ định danh.** Code cũ chỉ `slice(0, 80)`
   nên `/api/rooms/<uuid>` hay `/api/rooms/333444` tạo **một nhãn mới mỗi
   request**: RAM tăng vô hạn (đúng thứ ring buffer đang chống) và `/metrics`
   công khai sẽ phơi UUID/mã phòng. Thêm `sanitizeRoute`: thay UUID ⇒ `:id`,
   segment 4–8 chữ số ⇒ `:code`, bỏ query string; thêm trần
   `MAX_ROUTES = 200` rồi gom vào `__other__`.

### Vì sao bọc handler thay vì middleware

`src/middleware.ts` chạy ở bundle runtime riêng của Next — module state (bộ đếm
RAM) ở đó **không chia sẻ** với route handler phục vụ `/metrics`, nên số đo sẽ
luôn 0. `withMetrics` bọc trực tiếp handler ⇒ cùng process, cùng module instance.
Đã áp cho `/api/rooms` và `/api/rooms/[code]/state`; WS `move` tự ghi
`route: 'ws:move'` với status 200/400/409/429/500 tuỳ nhánh.

### Giới hạn

- Chỉ đo 3 điểm vào (tạo phòng, poll state, WS move) — đủ để RED có nghĩa; các
  route còn lại thêm dần khi cần (không đổi kiến trúc).
- Bộ đếm là RAM per-process: restart về 0, nhiều instance thì không gộp. Đúng
  với 1 VPS 1 process của v1; nếu scale ngang phải đổi sang Prometheus thật.
- WCM tuần đọc từ `wcm_daily` lúc request — không cache, không job riêng
  (spec D1 cho phép). Chưa có `wcm_daily` cho ngày chưa chơi ⇒ cần
  `COALESCE`/0 khi đọc (đã làm).

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/server/repo/wcm.ts` | Mới | recordWcm + utcDay + wcmForDay/Week |
| `src/server/repo/metrics.ts` | Mới | RED ring buffer + sanitizeRoute |
| `src/server/repo/metrics-wrap.ts` | Mới | withMetrics bọc route handler |
| `src/app/metrics/route.ts` | Mới | GET text/plain, Prometheus-lite |
| `src/app/api/rooms/route.ts` | Sửa | bọc withMetrics |
| `src/app/api/rooms/[code]/state/route.ts` | Sửa | bọc withMetrics |
| `src/server/ws/gateway.ts` | Sửa | recordWcm sau game_over + đo WS move |
| `tests/integration/wcm.test.ts` | Mới | AC1/AC2 — 7 test |
| `tests/unit/metrics.test.ts` | Mới | AC3/AC4 + sanitize — 10 test |
| `tests/unit/metrics-route.test.ts` | Mới | withMetrics + /metrics — 6 test |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-29 | Story tạo. Chốt D1–D4: WCM UPSERT theo ngày UTC, AI_EXCLUDED, RED RAM ring buffer 10k, /metrics text/plain không PII. |
| 2026-11-29 | Triển khai xong. 23 test mới (985 tổng). Verify 74 file/985 test, coverage 100/100/100/100, build exit 0 (`ƒ /metrics`). Sửa 2 lỗi phát hiện khi test: p99 kỳ vọng sai số học; route label nổ cardinality + lộ UUID/mã phòng ⇒ thêm `sanitizeRoute` + trần 200 nhãn. Chuyển `review`. |
