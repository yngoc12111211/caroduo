---
story_key: '3-6'
epic_key: 'E3'
title: 'Rate limit tạo phòng ở tầng REST (F-20 AC2 / NFR-S3)'
status: review
created: '2026-11-28'
priority: 'P0'
sprint: 'S3'
depends_on: ['3-1']
blocks: ['4-6']
ac_verified: '6/6'
test_count: 19
---

# Story: Rate limit tạo phòng

**Status:** review

## Yêu cầu

- F-20 AC2: một ID tạo > 20 phòng trong 1 giờ ⇒ rate limit.
- NFR-S3: trả lỗi rõ ràng, có `Retry-After`, không 500 trần.
- F-20 AC1/AC3/AC4 thuộc 4-6 (move) — KHÔNG làm ở story này.

## Quyết định

### D1 — Đếm trực tiếp từ `rooms`, KHÔNG bảng/counter riêng

`SELECT count(*) FROM rooms WHERE created_by = $1 AND created_at >= now() - interval '1 hour'`. Ưu điểm: không migration bảng mới, không Redis, chịu restart và multi-instance (Postgres là nguồn sự thật), đúng $0–10/tháng. Với 20 phòng/giờ/ID, query dùng index `(created_by, created_at)` là rẻ.

### D2 — Ngưỡng 20, cửa sổ 1 giờ, const dùng chung

`ROOM_RATE_LIMIT = 20`, `ROOM_RATE_WINDOW_MS = 3_600_000` nằm `shared/rate-limit.ts` để route + test + client cùng đọc. `count >= 20` ⇒ chặn (tức là phòng thứ 21 bị từ chối). Test biên: 19 ✅, 20 ✅, 21 ❌.

### D3 — HTTP 429 + body `{ error: 'room_rate_limited', retryAfterSeconds, limit, windowSeconds }`

Header `Retry-After` = số giây đến khi phòng cũ nhất rơi ra khỏi cửa sổ (làm tròn lên, tối thiểu 1). Repo trả `oldestAt` để route tính chính xác — không hard-code 3600. Client (new-room form) hiện banner tiếng Việt, không spinner vô hạn.

### D4 — Check sau validate, trước `ensurePlayer`

Thứ tự: 401 (thiếu ID) → 400 (JSON/settings) → 429 (rate limit) → ensurePlayer → createRoom. Lý do: request sai định dạng không được tiêu quota; và không tạo row `players` cho request bị chặn (giữ NFR-S2, SELECT-only cho request bị từ chối).

### D5 — Race condition chấp nhận v1

Check-then-insert không ngăn được 2 request cùng lúc vượt ngưỡng vài phòng. Đây là abuse prevention cơ bản, không phải bảo mật thanh toán — chấp nhận. Ghi rõ để 4-6 (move rate limit) dùng cơ chế mạnh hơn nếu cần. Không dùng advisory lock (phức tạp, PGlite khó test).

### D6 — Migration 004: partial index phục vụ query

`CREATE INDEX idx_rooms_creator_recent ON rooms (created_by, created_at DESC) WHERE created_by IS NOT NULL`. Không dùng `now()` trong index predicate (không immutable). Test EXPLAIN không bắt buộc; test chức năng đủ.

## Acceptance Criteria

- AC1: pure `retryAfterSeconds(oldestAt, now)` — làm tròn lên, min 1, đúng cửa sổ.
- AC2: PGlite — 20 phòng trong 1h ⇒ `countRoomsCreatedSince` trả 20, `isRateLimited` false ở 19 / true ở 20. Phòng cũ hơn 1h KHÔNG tính.
- AC3: route — 21 lần POST cùng ID ⇒ lần 21 trả **429** + `Retry-After` + body rõ; không tạo phòng thứ 21; `players` count không tăng thêm.
- AC4: ID khác ⇒ không bị ảnh hưởng (quota theo ID).
- AC5: body sai / settings lạ vẫn trả 400 trước khi xét rate limit (không tiêu quota).
- AC6: verify + build exit 0.

## Tasks

- [x] Task 1 — `shared/rate-limit.ts` + `server/repo/room-rate-limit.ts` + migration 004.
- [x] Task 2 — wire route `POST /api/rooms`, client banner trong `new-room-form.tsx`.
- [x] Task 3 — test + verify + artifact.

## Dev Agent Record

### Implementation Plan

1. `shared/rate-limit.ts` — hằng số 20/giờ + `retryAfterSeconds` thuần.
2. `server/repo/room-rate-limit.ts` — `roomRateStatus` SELECT-only, dùng `now()` của DB.
3. `db/migrations/004_room_creator_index.sql` — index `(created_by, created_at DESC)`.
4. Route: check sau validate, trước `ensurePlayer`; 429 + `Retry-After`.
5. Test unit (helper + route mock) + PGlite (repo) + verify/build.

### Debug Log

**1. Mock route test cũ thiếu mock repo mới.**

Thêm `roomRateStatus` mock vào `tests/unit/rooms-route.test.ts` — nếu không, route gọi `getDb()` mock (không có `.query`) ⇒ 29 test cũ fail. Sau khi patch vẫn 29/29.

**2. Helper `retryAfterSeconds` clamp sai cho clock skew.**

Ban đầu oldestAt trong tương lai ⇒ `remainingMs > WINDOW` ⇒ trả 3605. Sửa: clamp về `ROOM_RATE_WINDOW_SECONDS` (3600) — coi như vừa tạo. Test biên: 1500ms ⇒ 2 giây (làm tròn lên); quá cửa sổ ⇒ 1; vừa tạo ⇒ 3600.

**3. Migration test hard-code danh sách migration/index.**

Thêm 004 ⇒ `db-migrate.test.ts` đỏ 2 case. Cập nhật: 4 migration, 8 index, idempotent count=4. Index list sort alphabetically — `idx_rooms_creator_recent` nằm giữa `code_active` và `expires`.

### Completion Notes

**AC1 — PASS.** `retryAfterSeconds` unit 6 case: vừa tạo 3600, 10 phút 3000, 1500ms ⇒ 2 (ceil), quá cửa sổ ⇒ 1, tương lai ⇒ 3600.

**AC2 — PASS.** PGlite 7 test: 19 phòng ⇒ chưa limited; 20 ⇒ limited + `oldestAt` đúng; phòng cũ 2h không tính; 59 phút vẫn tính; ID khác quota riêng; repo không đổi `rooms`/`players`.

**AC3 — PASS.** Route mock 6 test: count=20 ⇒ **429** + header `Retry-After: 3000` + body `{error:'room_rate_limited', note:'Bạn đã tạo tối đa 20 phòng trong 1 giờ. Thử lại sau 3000 giây.', retryAfterSeconds, limit:20, windowSeconds:3600}`; KHÔNG gọi `ensurePlayer` / `createRoom`. count=19 ⇒ 200 bình thường. oldestAt=null ⇒ Retry-After 3600.

**AC4 — PASS.** Quota theo `created_by`: 20 phòng của ME không ảnh hưởng OTHER (count=0).

**AC5 — PASS.** Body sai / renju / thiếu header ⇒ 400/401, KHÔNG gọi `roomRateStatus` — request lỗi không tiêu quota.

**AC6 — PASS.** `pnpm verify` exit 0 — **33 file, 638 test**, coverage `100/100/100/100`. `pnpm build` + tsc + lint exit 0.

**Giới hạn:** HTTP 21 lần POST liên tiếp chưa chạy (ENV1 không DB, PGlite không nằm trong route runtime). Logic repo + route đã phủ riêng. Browser/crawler không khả dụng — client form đã sẵn có nhánh `body.note` nên tự động hiện banner tiếng Việt từ 429, KHÔNG cần sửa `new-room-form.tsx`.

**Ranh giới giữ được:** I3 SQL chỉ repo; SELECT-only cho request bị chặn; KHÔNG thêm Redis/counter/bảng mới; race condition chấp nhận v1 (D5) — 4-6 sẽ xử lý move rate limit riêng.

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/shared/rate-limit.ts` | Mới | 20/giờ, `retryAfterSeconds` |
| `src/server/repo/room-rate-limit.ts` | Mới | `roomRateStatus` SELECT-only |
| `db/migrations/004_room_creator_index.sql` | Mới | index creator+created_at |
| `src/app/api/rooms/route.ts` | Sửa | 429 trước ensurePlayer |
| `tests/unit/rooms-route.test.ts` | Sửa | thêm mock roomRateStatus |
| `tests/unit/rate-limit.test.ts` | Mới | 6 test — AC1 |
| `tests/unit/rooms-route-rate-limit.test.ts` | Mới | 6 test — AC3, AC5 |
| `tests/integration/room-rate-limit.test.ts` | Mới | 7 test — AC2, AC4 |
| `tests/integration/db-migrate.test.ts` | Sửa | 4 migration / 8 index |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D6: count từ rooms (không Redis/counter), ngưỡng 20/giờ, 429 + Retry-After tính từ oldestAt, check trước ensurePlayer, race chấp nhận v1, migration index. |
| 2026-11-28 | Triển khai xong. 6/6 AC PASS, 19 test mới (638 tổng), verify/build exit 0. Debug: mock route test cũ, clamp clock skew, migration test hard-code. ENV1 chặn HTTP 21 POST. |
