# F-20 AC4 — Flag bất thường để review thủ công (2026-11-30)

## Mục tiêu

> Given pattern bất thường (thắng 20 ván liên tiếp trong < 5 phút),
> When phát hiện, Then đánh dấu để review thủ công, **không tự ban**.

## Thiết kế

| Thành phần | File |
|---|---|
| Bảng cờ + 2 index (unique dedup, index theo player/time) | `db/migrations/012_suspicious_activity.sql` |
| Repo phát hiện + ghi cờ, `AI_EXCLUDED` | `src/server/repo/suspicious.ts` |
| Hook sau `game_over` (cạnh leaderboard/WCM, non-blocking) | `src/server/ws/gateway.ts` |
| Script operator review (mask UUID 8 ký tự đầu) | `scripts/review-suspicious.mjs`, `pnpm review:suspicious` |
| Xoá cờ khi anonymize | `src/server/repo/players.ts` |

**Ngưỡng:** 20 thắng PvP liên tiếp, `end_reason = 'five'` (loại AI + thắng do
disconnect), `ended_at` trong cửa sổ 300_000ms. Đếm trên `games` thật bằng CTE:
nếu có bất kỳ ván thua/hòa trong khung thì streak = 0.

**Không tự ban:** bảng chỉ có `kind/game_id/win_streak/window_ms/created_at`
(không có cột status/punishment). Leaderboard/WCM vẫn ghi bình thường. DB và
HTML công khai không lộ UUID; script operator in tóm tắt 8 ký tự đầu.

**Idempotent:** unique `(player_id, game_id)` ⇒ broadcast lại ván kết thúc
cũng chỉ có 1 cờ; cờ bị xoá khi player anonymize (NFR-S6).

## Kiểm chứng

- Unit/integration: `tests/integration/suspicious.test.ts` 4/4 — 20 thắng
  < 5 phút ⇒ 1 cờ & player vẫn active; có 1 thua giữa ⇒ không cờ; AI/disconnect
  ⇒ không cờ; gọi lại dedup; 19 thắng chưa đủ ngưỡng.
- Migration: `tests/integration/db-migrate.test.ts` cập nhật 12 migration /
  11 bảng / 16 index, chạy lần 2 idempotent.
- `pnpm verify`: **96 file / 1225 test pass**, coverage 100%.
- Migration 012 apply thật trên PostgreSQL Docker (`apply 1 migration`),
  `schema_migrations = 12`, bảng `suspicious_activity` tồn tại, 0 cờ.
- Sau rebuild app/ws + restart: health **4/4**, pages **23/23**, daily **12/12**,
  AI-match **17/17** qua Caddy HTTPS/WSS.
- `recentSuspiciousFlags()` chạy thật trong ws container ⇒ 0 cờ (không có
  pattern bất thường trong dữ liệu E2E).

## Còn lại

F-20 AC4 chỉ dừng ở mức "*đánh dấu để review thủ công*": operator phải chạy
`pnpm review:suspicious` định kỳ và tự quyết định hành động. Không có UI admin,
không có auto-ban — đúng yêu cầu AC4.
