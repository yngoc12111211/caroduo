---
story_key: '7-1'
epic_key: 'E7'
title: 'Leaderboard tuần + job reset thứ Hai UTC (F-14)'
status: review
created: '2026-11-29'
priority: 'P0'
sprint: 'S7'
depends_on: ['1-3', '2-4', '6-4']
blocks: ['7-2']
ac_verified: '6/6'
test_count: 15
---

# Story: Leaderboard tuần

**Status:** review

## Yêu cầu (F-14)

- AC1: top 50 theo số ván thắng trong tuần hiện tại.
- AC2: người ngoài top 50 thấy thứ hạng của mình + khoảng cách tới top 50.
- AC3: tuần mới ⇒ reset bảng, lưu bảng cũ vào lịch sử.
- AC4: ván AI KHÔNG ảnh hưởng (dùng `AI_EXCLUDED` từ 6-4).
- AC5: tên hiển thị mặc định + người chơi có thể sửa (không bắt đăng ký).

## Quyết định

### D1 — `src/server/repo/leaderboard.ts`: SQL ở repo, I3

- `weekStart(now: Date): string` — thứ Hai 00:00 UTC, trả `YYYY-MM-DD`.
  Không dùng timezone local (NFR: reset thứ Hai UTC).
- `recordGameResult(db, { playerA, playerB, winner, endedAt })` — cập nhật
  `leaderboard_weekly` cho tuần của `endedAt`, UPSERT `wins`/`games`, CHỈ
  ván người-với-người (gọi từ gateway sau game_over, KHÔNG tin client).
- `weeklyTop(db, now, limit=50)` — top N, kèm `displayName`.
- `myRank(db, playerId, now)` — `{ rank, wins, games, gapToTop }`.

### D2 — `src/server/repo/names.ts`: tên hiển thị

`players.display_name text` ĐÃ CÓ trong migration 001 (không cần migration mới).
Mặc định `null` ⇒ UI hiển thị "Người chơi Ẩn danh" (KHÔNG lộ UUID — 4 số cuối
của UUID vẫn là một phần UUID, nên KHÔNG dùng). API `PATCH /api/player/name`
với cookie session, validate ≤24 ký tự, trim, chặn ký tự điều khiển.

### D3 — Trang `/leaderboard` SSR SELECT-only

Hiện top 50 + hàng của người xem (nếu ngoài top). Không lộ UUID. Link từ
trang chủ. Tên mặc định + nút sửa tên (form POST tới API D2).

### D4 — Job reset: KHÔNG xoá, chỉ đổi `week_start`

Bảng `leaderboard_weekly` đã partition theo `week_start` (PK). "Reset" = tuần
mới tự động bắt đầu ở `week_start` khác — không cần DELETE. Lịch sử được giữ
lại tự động (AC3). Job cron (7-6 deploy) chỉ cần gọi `weeklyTop` với `now()`.
Không cần worker riêng cho reset trong v1.

### D5 — Gateway gọi `recordGameResult` khi game_over PvP

Trong handler `game_over` (4-2/5-2), chỉ khi `is_ai = false` và cả 2 player
đều có player row. Dùng `AI_EXCLUDED` làm tài liệu tham chiếu — SQL của record
KHÔNG có vế AI vì đã check ở code, nhưng test khẳng định ván AI không làm đổi
bảng.

## Acceptance Criteria

- AC1: top 50 đúng thứ tự `wins DESC`, tie-break `games ASC` rồi `player_id`.
- AC2: người ngoài top thấy đúng rank + `gapToTop = top50.wins - my.wins`.
- AC3: `weekStart` trả thứ Hai UTC đúng kể cả ngày Chủ nhật; ván tuần trước
  không lọt vào bảng tuần này.
- AC4: ván AI ⇒ `leaderboard_weekly` KHÔNG đổi.
- AC5: đặt tên ≤24 ký tự, không lộ UUID, mặc định ẩn danh.
- AC6: verify + build exit 0.

## Tasks

- [x] Task 1 — repo leaderboard/names + test AC1–AC4 (schema đã có `display_name` từ 001).
- [x] Task 2 — API `/api/player/name` + trang `/leaderboard` (AC5) + test.
- [x] Task 3 — gateway gọi recordLeaderboardForGame (D5) + verify + artifact.

## Dev Agent Record

**Ngày:** 2026-11-29

### Kết quả

- **AC1 — PASS.** `weeklyTop` ORDER BY `wins DESC, games ASC, player_id ASC`.
  Test: 3 ván ⇒ A #1 (3 wins), B #2; tuần trước không lọt vào tuần này.
- **AC2 — PASS.** `myRank` dùng CTE `row_number()` cùng tiêu chí với `weeklyTop`
  ⇒ rank khớp chính xác; `gapToTop = wins(rank 50) - wins(you)`, clamp ≥ 0.
- **AC3 — PASS.** `weekStart` UTC: CN 23:59 ⇒ thứ Hai cùng tuần (`2026-11-23`),
  T2 00:00 ⇒ ngay đó. Không dùng timezone local. "Reset" = đổi `week_start`,
  KHÔNG xoá ⇒ lịch sử tự động giữ lại (PK đã partition theo tuần).
- **AC4 — PASS.** `recordLeaderboardForGame` query có `AI_EXCLUDED` (`is_ai =
  false`) từ 6-4 ⇒ ván AI trả `false`, bảng không đổi. Test khẳng định.
- **AC5 — PASS.** `normalizeDisplayName`: trim, chặn control chars, tối đa 24
  ký tự, rỗng ⇒ null ⇒ UI "Người chơi Ẩn danh". API `PATCH /api/player/name`
  lấy playerId từ header middleware, KHÔNG tin body. Trang `/leaderboard` SSR
  chỉ render tên/rank/wins/games — không lộ UUID.
- **AC6 — PASS.** `pnpm verify`: **71 file / 962 test**, coverage
  `100/100/100/100`. `pnpm build`: exit 0, route `/leaderboard` hiện diện.

### Ghi chú

- Không cần migration 008 như dự kiến ban đầu — `players.display_name` có sẵn
  từ 001.
- Gateway gọi `recordLeaderboardForGame` **không await** (`void ...catch`) để
  không làm trễ broadcast `game_over`; lỗi DB chỉ log, không trả lỗi cho client.
- 7-2 (WCM) BẮT BUỘC dùng chung `AI_EXCLUDED` từ `stats.ts` — giống 7-1.
- Chưa test gateway end-to-end kiểm bảng tăng sau game_over (helper đã test
  trực tiếp trên DB + gateway đã wire). Có thể bổ sung nếu ENV1 cho phép chạy
  DB thật.")

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/server/repo/leaderboard.ts` | Mới | weekStart + record + top + myRank + recordForGame |
| `src/server/repo/names.ts` | Mới | normalizeDisplayName + set/get |
| `db/migrations` | Không đổi | `players.display_name` đã có từ 001 |
| `src/app/api/player/name/route.ts` | Mới | PATCH tên |
| `src/app/leaderboard/page.tsx` | Mới | SSR top 50 + rank của bạn |
| `src/shared/og-meta.ts` | Sửa | key `leaderboard` |
| `src/app/page.tsx` | Sửa | link `/leaderboard` |
| `src/server/ws/gateway.ts` | Sửa | gọi recordLeaderboardForGame sau game_over |
| `tests/integration/leaderboard.test.ts` | Mới | AC1–AC5 — 13 test |
| `tests/unit/og-meta.test.ts` | Sửa | key OG mới |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-29 | Story tạo. Chốt D1–D5: weekStart UTC, record PvP-only, top50 + myRank, reset tự động theo week_start, display_name ẩn danh. |
| 2026-11-29 | Triển khai xong. 15 test mới (962 tổng). Verify 71 file/962 test, coverage 100/100/100/100, build exit 0 (`/leaderboard` hiện diện). Chuyển `review`. |
