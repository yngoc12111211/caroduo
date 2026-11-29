# 7-5 — Lõi rewarded ads network-agnostic (2026-11-29)

**Trạng thái: core code xong + verify sạch, NHƯNG 7-5 vẫn `deferred-v1.1`.**
Chưa có network (AQ3) ⇒ production mặc định `ADS_PROVIDER=none` ⇒ không phát
reward, UI ẩn nút, KHÔNG có doanh thu ảo. Phần này chỉ là "ổ cắm" để cắm
adapter có SSV ngay khi chủ sản phẩm chọn network.

## Đã làm (không phụ thuộc network)

| File | Vai trò |
|---|---|
| `src/shared/ads.ts` | `AD_DAILY_CAP = 3`, type `AdsProvider`, hằng `ADS_PROVIDER = 'none'` |
| `src/server/ads/config.ts` | đọc `ADS_PROVIDER` env; chỉ `demo` mới bật (dev/E2E) |
| `db/migrations/008_ad_rewards.sql` | bảng token reward (hash SHA-256), cap/ngày UTC, tiêu 1 lần |
| `src/server/repo/ad-rewards.ts` | `issueReward` (transaction, check minor, cap), `consumeReward` (atomic), `rewardStatus` |
| `src/server/repo/ad-hints.ts` | replay `move_log` server, trả notation gợi ý |
| `GET /api/ads/status` | provider + remaining + minor cho UI |
| `POST /api/ads/reward` | server phát token; `none` ⇒ 403. Adapter tương lai gọi SAU KHI network xác nhận xem xong |
| `POST /api/rooms/[code]/hint` | đổi token lấy gợi ý; token sai/đùng/người khác ⇒ 403; ván chưa xong ⇒ 409 KHÔNG tiêu token |
| `src/client/ads/RewardedHint.tsx` | nút trong `ResultDialog.beforeActions` + banner `/r/<code>`; tự ẩn khi provider `none` |
| `scripts/e2e-ads.mjs` | 13 assertion qua HTTP thật (demo) |
| `tests/integration/ad-rewards.test.ts` | 8 test PGlite (AC2/AC3/AC4/AC5) |

## Bug thật #6 phát hiện lúc E2E

`chooseMove` trả `null` khi `state.status !== 'playing'` ⇒ ván đã kết thúc
không có gợi ý, mọi request hint trả 409. Sửa: replay `move_log.slice(0, -3)`
— tính nước nên đi trên **thế cờ ngay trước nước cuối**, để người chơi so
sánh "nước mình đã đi" với "nước nên đi" (đúng mục đích học tập AC1).
Test hồi quy đã thêm trong `ad-rewards.test.ts`.

## AC đã phủ (core)

- AC1: nút chỉ hiện khi provider bật + còn lượt; demo đổi thật token→hint.
- AC2: server replay log của DB, trả notation `A01..S19`, không lộ UUID.
- AC3: token dùng 1 lần; replay / sai player bị từ chối; ván chưa xong không tiêu token; lỗi mạng chỉ hiện thông báo, không phạt.
- AC4: tối đa 3 token/ngày UTC, đếm+INSERT trong cùng transaction (chống race).
- AC5 (NFR-C2): `consents.is_minor = true` ⇒ từ chối phát reward; DB chỉ lưu hash token.

## Chưa làm (chờ quyết định, KHÔNG tự làm)

- AQ3: chọn network web có rewarded + **SSV/callback**, policy 15–17 rõ bằng văn bản. Xem `aq3-ad-network-research-2026-11-29.md`.
- Adapter network thay bước `POST /api/ads/reward` bằng callback xác nhận đã xem.
- Cấu hình production `ADS_PROVIDER` (hiện luôn `none` dù env có set giá trị khác `demo`).
- Thu tiền thật / subscription (Q6) — phạm vi mới.

## Verify

- `pnpm.cmd verify`: 87 file / **1168 test pass**, lint/typecheck/build sạch (1 warning `RoomSeat` cũ).
- E2E HTTP: session 15, pages 15, rule-vn 7, ads 13.
- E2E WS/HTTPS: realtime 23, ai-match 17, disconnect 10, play 34 ⇒ **tổng 134/134**.
- `health-check.mjs https://localhost`: 4/4 tầng ok.
- DB thật: migration 008 apply thành công (`\d ad_rewards` ok).
- Sửa bug script cũ `e2e-rule-vn`: nước thứ 10 thử cả 2 session (trước đó hard-code cookie `b` dù lượt là `a`) ⇒ 7/7.

## Lưu ý vận hành

- `.env` production KHÔNG set `ADS_PROVIDER=demo`. Override local
  `C:\Users\DARK\AppData\Local\Temp\opencode\preview-override.yml` đang set demo
  để chạy E2E — phải xóa trước khi trả production state.
- `tests/integration/db-migrate.test.ts` cập nhật 7 bảng / 11 index / 8 migration.
