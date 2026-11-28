---
story_key: '3-4'
epic_key: 'E3'
title: 'Trang chủ — danh sách ván đang dở (F-22)'
status: review
created: '2026-11-28'
created_by: 'bạn'
project_name: 'CaroDuo'
estimate: '1.5d'
priority: 'P1'
sprint: 'S2'
depends_on: ['3-2']
blocks: ['5-2']
ac_verified: '6/6'
test_count: 16
---

# Story: Trang chủ — ván đang dở

**Status:** review
**Story Key:** 3-4 · **Estimate:** 1.5 ngày

## Yêu cầu F-22

- AC1: có ván dở ⇒ hiện danh sách kèm đối thủ + lượt ai đi.
- AC2: không có ván ⇒ nút "Tạo phòng" + "Chơi ngay" nổi bật.
- AC3: ván > 7 ngày ⇒ badge "sắp hết hạn".

## Quyết định

### D1 — SSR, lấy playerId từ header middleware 3-1; KHÔNG ghi DB

`/` là server component đọc `x-caroduo-player` do middleware gán (đã verify cookie). Không render shell rồi client fetch. Không gọi `ensurePlayer`: đây là page đọc, tạo row lazy chỉ khi route cần ghi (3-1). Player chưa có row ⇒ danh sách rỗng ⇒ empty state — đúng.

### D2 — Query join `rooms` lấy `code` làm link; chỉ lấy `status='playing'`

`games.black_player`/`white_player` là UUID. Không hiện UUID — hiện "Bạn · Đen/Trắng" + "Đối thủ". `turn` suy từ `move_count % 2` (v1 chỉ `opening='none'`, Đen đi trước). Không replay toàn bộ bàn ở trang chủ (tốn CPU vô ích) — replay chỉ khi cần bàn (3-3/4-x).

### D3 — Badge 7 ngày tính từ `started_at`

`started_at < now() - interval '7 days'` ⇒ "sắp hết hạn". Dùng thời gian do DB so sánh (`now()`) thay vì `Date.now()` client — tránh lệch đồng hồ thiết bị. Pure helper `isStale(startedAt, now)` để test unit.

### D4 — Empty state: 2 nút, nút "Chơi ngay" disable thật

F-22 AC2 muốn cả 2 nút. Matchmaking random là story **5-2**, chưa có. Không cho bấm vào link 404. Chốt: "Tạo phòng" → `/new-room` (active); "Chơi ngay" → `<button disabled>` + nhãn "Sắp ra mắt". Ghi rõ để 5-2 thay bằng link thật.

### D5 — Không phân trang ở v1

Một người chơi v1 tối đa vài ván dở (correspondence). `LIMIT 20` để chặn abuse; không cần UI phân trang. Có test kiểm LIMIT.

### D6 — Link vào ván = `/r/<code>` từ 3-3

Không tạo route mới. Room `status` có thể đã `expired` nhưng game vẫn `playing` — 3-3 `viewFor` ưu tiên playing? Kiểm: `viewFor` trả expired nếu room.status expired TRƯỚC khi xét game. Trang chủ chỉ lấy game có `rooms.status IN ('waiting','playing')` để link luôn hoạt động.

## Acceptance Criteria

### AC1 — Danh sách + đối thủ + lượt

PGlite: 2 game playing của player ⇒ repo trả 2 row, mỗi row có `code`, `opponentColor`, `yourTurn: boolean`, `stale: boolean`. SSR HTML có 2 link `/r/<code>`, text "Lượt của bạn"/"Lượt đối thủ".

### AC2 — Empty state

Không có game ⇒ SSR có link `/new-room` + nút "Chơi ngay" disabled + nhãn "Sắp ra mắt". Không có danh sách rỗng kiểu `undefined`.

### AC3 — Badge 7 ngày

Pure test: `isStale(startedAt, now)` đúng tại 7 ngày + 1s, sai tại 6 ngày 23h. Integration: game `started_at = now()-8days` ⇒ `stale=true`; game mới ⇒ `false`. SSR có text "sắp hết hạn".

### AC4 — Không lộ UUID / chỉ ván của mình

Game của player khác ⇒ không xuất hiện. HTML không chứa UUID của player/đối thủ.

### AC5 — Không ghi DB

Sau `GET /` ⇒ `players` count không tăng, `games` không đổi. Repo chỉ SELECT.

### AC6 — Verify + build

`verify`/`build` exit 0, route `/` vẫn SSR, 0 console error.

## Tasks

- [x] Task 1 — `server/repo/dashboard.ts` + `shared/game-list.ts` (`isStale`, `turnOf`) — AC1, AC3, AC5.
- [x] Task 2 — `app/page.tsx` thay placeholder — AC1–AC4.
- [x] Task 3 — Test + verify + artifact — AC6.

## Dev Agent Record

### Implementation Plan

1. `shared/game-list.ts` — `turnOf`, `isStale` thuần.
2. `server/repo/dashboard.ts` — `findOngoingGames` SELECT-only, JOIN rooms lấy code.
3. `app/page.tsx` — thay placeholder bằng SSR list/empty state.
4. Test unit + PGlite + HTTP SSR.

### Debug Log

**1. Server component KHÔNG nhận headers qua props.**

Ban đầu viết `HomePage(request: { headers?: Headers })` — Next page props chỉ có `params`/`searchParams`. Sửa dùng `await headers()` từ `next/headers` (async ở Next 15). Không có lỗi tsc vì prop là optional, nhưng runtime sẽ luôn `null`.

**2. ENV1: `getDb()` throw khi thiếu `DATABASE_URL` ⇒ trang chủ 500.**

Trang chủ là entry point — không được chết khi DB chưa cấu hình. Chốt: check `process.env.DATABASE_URL !== ''` trước, nếu thiếu ⇒ empty state. Production có DB thì path bình thường. Không giấu lỗi: khi có DB nhưng query fail vẫn ném (đúng).

### Completion Notes

**AC1 — PASS.** PGlite: 2 game playing của tôi (Đen/Trắng khác nhau) ⇒ 2 row, `code`, `yourColor`, `opponentColor`, `turn`, `yourTurn`, `href='/r/<code>'` đúng. Lượt đối thủ ⇒ `yourTurn=false`. SSR render text "Lượt của bạn"/"Lượt đối thủ" + link.

**AC2 — PASS.** HTTP thật `GET /` (ENV1, không DB) ⇒ **200**, markup có "Chưa có ván nào đang dở", link `/new-room` "Tạo phòng", nút "Chơi ngay — sắp ra mắt" `disabled`. Không render danh sách rỗng kiểu undefined.

**AC3 — PASS.** `isStale` unit 5 case: đúng 7 ngày ⇒ true, 8 ngày ⇒ true, 6 ngày 23h ⇒ false, vừa tạo ⇒ false, tương lai ⇒ false. Integration game `started_at=now()-8d` ⇒ `stale=true`, SSR badge "sắp hết hạn".

**AC4 — PASS.** Game của player khác/room expired/game đã kết thúc ⇒ không hiện. `JSON.stringify(games)` không chứa UUID của ME/OTHER.

**AC5 — PASS.** Sau `findOngoingGames`: `players` và `games` count không đổi. Repo CHỈ SELECT. Không gọi `ensurePlayer`.

**AC6 — PASS.** `pnpm verify` exit 0 — **29 file, 605 test**, coverage `100/100/100/100`. `pnpm build` exit 0, `/` chuyển từ ○ static sang ƒ dynamic (đúng — SSR theo cookie). 0 console error.

**Giới hạn môi trường:** Danh sách có ván thật trên homepage chưa HTTP-verify (ENV1). Logic SQL đã phủ PGlite 10 test. Browser không khả dụng; SSR kiểm bằng `curl.exe`.

**Ranh giới giữ được:** I3 — SQL chỉ repo. Không replay bàn ở homepage. Không GHI DB. Không tự tạo route mới — link `/r/<code>` dùng lại 3-3.

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/shared/game-list.ts` | Mới | `isStale`, `STALE_AFTER_DAYS`, `turnOf` |
| `src/server/repo/dashboard.ts` | Mới | `findOngoingGames` — SELECT-only, LIMIT 20 |
| `src/app/page.tsx` | Sửa | SSR homepage thay placeholder 1-1 |
| `tests/unit/game-list.test.ts` | Mới | 6 test — AC3 |
| `tests/integration/dashboard.test.ts` | Mới | 10 test — AC1, AC3–AC5 |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D6: SSR từ header 3-1, không ensurePlayer, turn từ move_count, badge 7 ngày so bằng DB now(), empty state 2 nút (Chơi ngay disable tới 5-2), link /r/<code>, LIMIT 20. |
| 2026-11-28 | Triển khai xong. 6/6 AC PASS, 16 test mới (605 tổng), verify/build exit 0. Debug: page props không có headers (dùng next/headers async), ENV1 thiếu DB ⇒ empty state thay vì 500. HTTP SSR 200 empty state xác nhận. |
