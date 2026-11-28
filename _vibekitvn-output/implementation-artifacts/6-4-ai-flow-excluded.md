---
story_key: '6-4'
epic_key: 'E6'
title: 'AI game flow: không tính leaderboard/WCM + nhãn "vs AI" (F-11 AC2, AC3)'
status: review
created: '2026-11-29'
priority: 'P0'
sprint: 'S4'
depends_on: ['6-3']
blocks: ['6-5']
ac_verified: '5/5'
test_count: 10
---

# Story: AI game flow — không tính xếp hạng, có nhãn "vs AI"

**Status:** review

## Yêu cầu

- F-11 AC2: ván AI KHÔNG tính vào leaderboard tuần.
- F-11 AC3: ván AI KHÔNG tính vào WCM (north-star metric).
- Epic AC E6: "Ván AI không tính vào leaderboard và WCM".
- Bối cảnh: leaderboard (7-1) và WCM (7-2) chưa làm. Story này đặt **hợp
  đồng dữ liệu** để hai story kia không thể vô tình tính ván AI, cộng nhãn
  "vs AI" trong danh sách ván.

## Vấn đề hiện tại

- `games.is_ai` có từ migration 005. `playerStats` (4-4) đã `WHERE is_ai =
  false`, nhưng đó là quy ước NGẦM — không có nơi nào khẳng định "mọi truy vấn
  xếp hạng phải loại AI".
- `findOngoingGames` (3-4) không trả `isAi` ⇒ dashboard không phân biệt được
  ván AI với ván người.
- Chưa có khái niệm "ván đã kết thúc" cho người chơi xem lịch sử.

## Quyết định

### D1 — `src/server/repo/stats.ts`: nguồn sự thật DUY NHẤT cho số liệu tính điểm

- `PLAYER_STATS_WHERE_AI_EXCLUDED` = `'is_ai = false'` — hằng chuỗi export,
  mọi truy vấn xếp hạng/WCM 7-1/7-2 PHẢI dùng.
- `playerRecord(db, playerId)` — wins/losses/draws, `WHERE is_ai = false`.
- `finishedGames(db, playerId, limit)` — ván đã kết thúc, kèm `isAi`, kết quả
  từ góc nhìn người chơi (`win`/`loss`/`draw`), để hiển thị lịch sử + nhãn.

### D2 — Dashboard + lịch sử hiện nhãn "vs AI"

`OngoingGameView` thêm `isAi`. Trang chủ hiện chip "vs AI" cạnh tên phòng.
Trang mới `/history` (SSR, SELECT-only) liệt kê ván đã kết thúc với nhãn
"vs AI" cho ván `is_ai = true`, KHÔNG lộ UUID đối thủ (chỉ "Đen/Trắng").

### D3 — Không đổi schema, không đổi write path

`is_ai` đã set đúng ở `createAiGame` (4-5) và `commitAiMove` chỉ chạm ván
`is_ai = true`. Story này chỉ ĐỌC và đặt quy ước. Không migration.

### D4 — Test khẳng định AI bị loại

Test integration tạo 1 ván người + 1 ván AI cho cùng player; `playerRecord`
chỉ đếm ván người; `finishedGames` trả cả hai NHƯNG đánh dấu `isAi` đúng;
`findOngoingGames` trả `isAi` đúng.

## Acceptance Criteria

- AC1: unit/integration — `playerRecord` KHÔNG đếm ván `is_ai = true` (thắng
  ở ván AI không tăng `wins`).
- AC2: integration — `finishedGames` trả cả ván người + AI, mỗi ván có `isAi`
  đúng và `result` đúng góc nhìn người chơi.
- AC3: unit — `findOngoingGames` trả `isAi` đúng cho ván AI và ván người.
- AC4: SSR — trang `/history` render nhãn "vs AI" cho ván AI, KHÔNG lộ UUID.
- AC5: verify + build exit 0.

## Tasks

- [x] Task 1 — `src/server/repo/stats.ts` (D1) + integration test AC1/AC2.
- [x] Task 2 — `dashboard.ts` thêm `isAi` (D2) + integration test AC3.
- [x] Task 3 — trang `/history` + nhãn "vs AI" (D2/AC4) + verify + artifact.

## Dev Agent Record

**Ngày:** 2026-11-29

### Kết quả

- **AC1 — PASS.** `playerRecord` dùng `AI_EXCLUDED = 'is_ai = false'`. Test:
  thắng 1 ván người + thắng 1 ván AI ⇒ `wins = 1` (không thành 2). Chỉ có
  ván AI ⇒ 0/0/0. Ván hòa + thua người + thắng AI ⇒ `0/1/1`.
- **AC2 — PASS.** `finishedGames` BAO GỒM ván AI (để người chơi vẫn thấy lịch
  sử) nhưng gắn `isAi` đúng; `result` tính theo góc nhìn người (AI trắng thắng
  ⇒ `loss` cho ME đen). Ván đang chơi không vào lịch sử; `limit` tôn trọng.
  Không trả UUID player/đối thủ — chỉ `id` game làm React key.
- **AC3 — PASS.** `findOngoingGames` SELECT thêm `is_ai`, trả `isAi` đúng cho
  cả ván AI lẫn ván người.
- **AC4 — PASS.** `/history` SSR SELECT-only: ván AI có chip "vs AI · không
  tính xếp hạng"; KHÔNG render UUID (chỉ "Đen/Trắng", "Thắng/Thua/Hòa").
  Trang chủ thêm chip "vs AI" + link `/history`. Thêm key OG `history`.
  `pnpm build`: `/history` route hiện diện (`ƒ`).
- **AC5 — PASS.** `pnpm verify`: **68 file / 934 test**, coverage
  `100/100/100/100`. `pnpm build`: exit 0. Tổng test mới = 10 (8 stats +
  1 dashboard + 1 og-meta).

### Hợp đồng cho 7-1 / 7-2

`AI_EXCLUDED` từ `src/server/repo/stats.ts` là **nguồn sự thật duy nhất** cho
mọi truy vấn xếp hạng/WCM. Leaderboard tuần (7-1) và WCM (7-2) BẮT BUỘC import
hằng này — không được tự viết `WHERE is_ai = false` riêng. `playerRecord` đã
loại AI cả ở vế `WHERE` lẫn filter đếm, nên thắng AI không bao giờ tăng `wins`.

### Ghi chú

- Không migration: `games.is_ai` có từ 005, `ended_at` có từ 001. Story chỉ đọc.
- `finishedGames` sort `ended_at DESC NULLS LAST, started_at DESC` nên ván
  `abandoned` (ended_at NULL) vẫn hiện cuối danh sách, không bị mất.
- Không có unit test riêng cho `render` React (không có jsdom/testing-library
  trong project) — theo pattern đã dùng, SSR kiểm qua `pnpm build` + HTML tĩnh;
  logic tạo view nằm hoàn toàn trong repo (đã test integration).")

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/server/repo/stats.ts` | Mới | AI_EXCLUDED + playerRecord + finishedGames |
| `src/server/repo/dashboard.ts` | Sửa | SELECT `is_ai`, trả `isAi` |
| `src/app/page.tsx` | Sửa | chip "vs AI" + link `/history` |
| `src/app/history/page.tsx` | Mới | SSR lịch sử + nhãn "vs AI" |
| `src/shared/og-meta.ts` | Sửa | thêm key `history` |
| `tests/integration/stats.test.ts` | Mới | AC1/AC2 — 8 test |
| `tests/integration/dashboard.test.ts` | Sửa | AC3 — 1 test |
| `tests/unit/og-meta.test.ts` | Sửa | key OG mới — 1 test |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-29 | Story tạo. Chốt D1–D4: stats.ts là nguồn sự thật loại AI, dashboard + history có nhãn, không migration. |
| 2026-11-29 | Triển khai xong. 10 test mới (934 tổng). Verify 68 file/934 test, coverage 100/100/100/100, build exit 0 (`/history` route hiện diện). Chuyển `review`. |
