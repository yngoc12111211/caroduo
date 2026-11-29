# NFR-O5 — Alert ngưỡng lỗi / WCM (2026-11-30)

## Khoảng trống phát hiện

PRD 9.5 định nghĩa NFR-O5: báo khi **tỉ lệ lỗi > 5% trong 5 phút** hoặc
**WCM giảm > 30% so với tuần trước**. Code mới chỉ có RED metrics (7-2) và
WCM (7-2) — không có nơi nào đọc 2 ngưỡng đó. `health-check.mjs` chỉ kiểm
endpoint sống, không đọc tỉ lệ lỗi, không so WCM. UptimeRobot (docs/deploy.md
mục 7) cũng vậy ⇒ sự cố "app vẫn trả 200 nhưng 20% request 500" im lặng.

## Implement

| Thành phần | File |
|---|---|
| Cửa sổ lỗi 5 phút `errorRate()` — ring buffer bounded 10k, trả `null` khi chưa có request | `src/server/repo/metrics.ts` |
| WCM 7 ngày hiện tại / 7 ngày trước, không chồng lấn, không đếm tương lai | `src/server/repo/wcm.ts` |
| `/metrics` trả `caroduo_error_rate_5m`, `caroduo_wcm_last7`, `caroduo_wcm_prev7` | `src/app/metrics/route.ts` |
| Script cron không dependency: parse → evaluate 2 ngưỡng → webhook Telegram/Slack, cooldown chống spam, exit 0/1/2 | `scripts/check-alerts.mjs` + `scripts/check-alerts.d.mts` |
| Cron 5 phút/lần + hướng dẫn test ngưỡng | `docs/deploy.md` mục 7 |
| 27 unit test (threshold, cooldown, CLI exit code) + 4 integration WCM + 4 metrics | `tests/unit/check-alerts.test.ts`, `tests/unit/metrics.test.ts`, `tests/integration/wcm.test.ts` |

Quyết định thiết kế:

- `-1` = "chưa có request trong cửa sổ" ⇒ KHÔNG báo (tránh báo động giả lúc app
  vừa boot). `0` = có request, không lỗi.
- WCM baseline `prev7 = 0` ⇒ KHÔNG báo "giảm 100%" khi tuần trước chưa có ván.
- `/metrics` KHÔNG bao giờ crash app: DB lỗi ⇒ trả 0 + vẫn 200.
- Script báo cả khi KHÔNG đọc được `/metrics` (`metrics_unreachable`) — im lặng
  là nguy hiểm nhất.
- Webhook là tuỳ định (`ALERT_WEBHOOK_URL`); cùng mã alert trong
  `ALERT_COOLDOWN_MS` (mặc định 1h) không gửi lại, nhưng exit code vẫn 1.

## Kiểm chứng

- `pnpm verify`: 98 file / **1259 test pass**, coverage 100%.
- Rebuild app qua Docker, `/metrics` thật trả
  `caroduo_error_rate_5m -1`, `caroduo_wcm_week 8`,
  `caroduo_wcm_last7 8`, `caroduo_wcm_prev7 0`.
- `node scripts/check-alerts.mjs https://localhost` ⇒ exit 0, in
  `✓ Không có alert` (không báo động giả dù prev7 = 0).
- E2E hồi quy qua Caddy: pages 30/30, daily 12/12, AI-match 17/17,
  rematch 13/13, health 4/4.
