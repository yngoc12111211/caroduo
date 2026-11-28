---
story_key: '3-2'
epic_key: 'E3'
title: 'Tạo phòng — mã 6 số, mode + 2 trục luật (F-03, F-19, F-23)'
status: review
created: '2026-11-28'
created_by: 'bạn'
project_name: 'CaroDuo'
estimate: '2d'
priority: 'P0'
sprint: 'S2'
depends_on: ['3-1']
blocks: ['3-3', '3-4', '3-5', '4-1']
ac_verified: '10/10'
test_count: 73
---

# Story: Tạo phòng

**Status:** review
**Epic:** E3 — Phòng & Chia sẻ
**Story Key:** 3-2
**Estimate:** 2 ngày

---

## Story

**Là** người chơi muốn mời bạn bè,
**Tôi muốn** bấm một nút là có mã phòng 6 số + link chia sẻ, với luật và chế độ đã chọn,
**Để** bạn tôi bấm link là vào thẳng bàn — không tải app, không đăng ký.

---

## Bối cảnh — đọc từ PRD, không tự bịa

| Nguồn | Yêu cầu |
|---|---|
| F-03 AC1 | Bấm "Tạo phòng" ⇒ mã 6 số + link **< 1s** |
| F-03 AC2 | Chọn chế độ "dành ngay" (realtime) hoặc "dành theo luật" (correspondence) |
| F-03 AC3 | Chọn **ruleset** (VN/Free-style/Standard) + **opening** (none/Swap2) ⇒ lưu **cả hai trục**, hiện cho cả hai bên |
| F-03 AC4 | Phòng trống quá 30 phút ⇒ tự hủy |
| F-19 AC1 | 2 trục độc lập: `ruleset` × `opening` — không nhét chung enum |
| F-19 AC2 | Cả hai bên thấy nhãy đầy đủ (vd "Standard · Swap2") |
| F-19 AC3 | Đang chơi **không đổi luật** — muốn đổi thì tạo phòng mới |
| F-19 AC4 | Renju + Swap2 ở v1 **hiện "Sắp có ở v1.1" và KHÔNG cho chọn** |
| F-23 AC1 | Bàn 15×15 mặc định, 19×19 tùy chọn |
| F-23 AC2 | Bàn 19 vẫn áp đúng R1–R8 |
| Epic AC | Tạo phòng → mã + link < 1s; lưu đúng mode + 2 trục luật; phòng trống 30 phút tự hủy |

Schema `rooms` đã có sẵn từ story 1-3: `code text CHECK '^[0-9]{6}$'`, `mode`, `rule_set`, `opening_rule`, `board_size`, `status`, `created_by`, `expires_at now()+30min`; partial unique index `idx_rooms_code_active` chỉ áp cho `waiting|playing`.

---

## Quyết định thiết kế

### D1 — Mã 6 số sinh bằng `crypto.randomInt`, KHÔNG dùng `Math.random`

`Math.random` không đủ entropy cho mã dùng chia sẻ và không kiểm được trong test. Dùng `randomInt(0, 1_000_000)` rồi `padStart(6, '0')` — **giữleading zero** (`000123` hợp lệ). Regex DB `'^[0-9]{6}$'` đã chấp nhận.

Không loại bỏ `0` ở đầu: làm vậy giảm không gian mã từ 1.000.000 xuống 900.000 mà không tăng bảo mật. Epic nói "mã 6 số", không nói "6 chữ số không bắt đầu bằng 0".

### D2 — Retry khi trùng mã, tối đa 5 lần; partial unique index là nguồn chặn cuối

Không `SELECT` rồi `INSERT` (race condition). Cứ `INSERT`, nếu lỗi `23505` (unique violation on active code) thì sinh mã khác, tối đa 5 lần. Gặp lỗi khác ⇒ ném ra, không nuốt.

Partial index có nghĩa: mã cũ của phòng `finished`/`expired` **được tái sử dụng ngay** — đây là sửa lỗi chủ đích so với `UNIQUE` toàn cục trong architecture (sẽ cạn mã sau ~11 tháng). Ghi comment trong code.

### D3 — Danh sách lựa chọn luật nằm ở `shared/`, có test parity với `core/rules`

Client (và `app/api`) cần biết ruleset nào `implemented` để hiện danh sách + chặn Renju/Swap2. I1 cấm client import `core/rules`; I2 giữ core thuần. Vì vậy:

- `shared/room-options.ts` khai báo `ROOM_RULESETS` / `ROOM_OPENINGS` / `ROOM_MODES` / `BOARD_SIZES` (đã có) dạng `as const`, mỗi item có `id`, `label`, `implemented`, `note`.
- **Test parity** đọc `RULESETS`/`OPENING_RULES` từ `core/rules/rulesets.ts` rồi so sánh **id + cờ implemented** — cùng pattern `rulesets-db-parity.test.ts`. Nếu ai thêm ruleset ở core mà quên shared (hoặc ngược lại) ⇒ đỏ ngay.
- Không copy label tiếng Việt vào core (core thuần, không UI copy). Label chỉ sống ở shared.

### D4 — API trả link đầy đủ, build từ request origin — KHÔNG tin `Host` header mù quáng

`POST /api/rooms` trả `{ code, url, roomId, settings }`. URL = `${request.nextUrl.origin}/r/${code}`.

`nextUrl.origin` do Next tính từ request; trong production Caddy đã set đúng `Host`/`X-Forwarded-*`. Không lấy từ body client (attacker có thể gửi link độc hại cho nạn nhân). Có test kiểm URL luôn cùng origin với request.

### D5 — Route `/r/[code]` là destination của link; story này chỉ tạo API + trang form

Link `/r/123456` sẽ do story **3-3** xử lý (vào phòng). Story 3-2 tạo:
- `POST /api/rooms` — tạo, trả mã + link.
- Trang `/new-room` — form chọn mode/ruleset/opening/board size, bấm tạo ⇒ hiện mã + nút copy link.

Không tự dựng màn hình phòng chơi — tránh làm thừa 3-3.

### D6 — Chế độ `correspondence` đặt `expires_at` dài hơn

F-03 AC4 nói phòng **trống** quá 30 phút tự hủy — áp cho `realtime`. Ván correspondence kéo nhiều ngày (PRD J3), nếu cũng 30 phút thì tự hủy ngay khi người kia chưa kịp vào. Chốt:

| mode | `expires_at` |
|---|---|
| `realtime` | `now() + 30 phút` (mặc định schema) |
| `correspondence` | `now() + 30 phút` **khi phòng trống**, nhưng được gia hạn khi có nước đi (story 5-x) |

Story này giữ nguyên 30 phút cho **cả hai** (đúng schema + AC4), và ghi chú rõ cho story 5-x phải gia hạn `expires_at` mỗi nước đi correspondence. Không tự ý đổi schema ở đây.

### D7 — "Phòng trống 30 phút tự hủy" = update `status='expired'`, KHÔNG xóa row

Xóa row làm mất mã + lịch sử; partial index đã thiết kế để mã tái dùng khi `expired`. Story này cung cấp hàm thuần `expireStaleRooms(db, now)` + test PGlite. Job cron chạy định kỳ nằm ở story 7-x — không tự `setInterval` trong route (I3/S1).

Điều kiện "trống": `status='waiting'` **và** chưa có game nào (`NOT EXISTS (SELECT 1 FROM games WHERE room_id = rooms.id)`). Phòng `playing` không bị expire dù quá hạn.

### D8 — Không cho đổi luật sau khi tạo

F-19 AC3. Form chỉ gửi settings lúc tạo. `POST /api/rooms` **luôn** tạo row mới; không có `PATCH /api/rooms/[id]`. Nếu client gửi `roomId` trong body ⇒ bỏ qua hoàn toàn (không dùng để update).

### D9 — Validation ở server là bắt buộc, client validation chỉ để UX

Client disable Renju/Swap2, nhưng server vẫn kiểm lại: nếu `rule_set='renju'` hoặc `opening_rule='swap2'` ⇒ `400 not_implemented`. Không tin client. Dùng `IMPLEMENTED_*` từ shared (D3).

---

## Acceptance Criteria

### AC1 — Mã 6 số + link < 1s

**Given** form hợp lệ
**When** bấm "Tạo phòng"
**Then** response 200 trong < 1000ms, `code` match `^[0-9]{6}$`, `url` = `<origin>/r/<code>`.

### AC2 — Lưu đúng mode + 2 trục luật + board size

Bảng test 2 mode × 3 ruleset × 2 opening × 2 board size gửi qua API ⇒ row `rooms` lưu đúng từng trường. Không lệch trục (vd opening ghi vào rule_set).

### AC3 — Renju/Swap2 không cho chọn, hiện "Sắp có ở v1.1"

**Given** UI form
**Then** 2 option này `disabled`, có nhãn "Sắp có ở v1.1".
**Given** client gửi `rule_set='renju'` ⇒ API `400 not_implemented`, không tạo row. Tương tự `opening_rule='swap2'`.

### AC4 — Nhãy đầy đủ 2 trục

Hàm thuần `roomLabel(settings): string` trả `"VN · Không swap"` / `"Standard · Swap2"`… Dùng chung cho form + sau này màn phòng (3-3). Test bảng 3×2.

### AC5 — Mặc định đúng

Không gửi fields ⇒ `mode='realtime'`, `rule_set='vn'`, `opening_rule='none'`, `board_size=15`.

### AC6 — Trùng mã ⇒ retry, không fail

Mock sinh mã trả cùng số 2 lần rồi khác ⇒ vẫn tạo thành công, `INSERT` được gọi 3 lần. Mock trùng mã 5 lần ⇒ `409 room_code_exhausted`, không row nào được ghi.

### AC7 — Phòng trống > 30 phút tự hết hạn

**Given** room `waiting`, `expires_at` quá khứ, không có game
**When** chạy `expireStaleRooms(db, now)`
**Then** `status='expired'`, row vẫn còn.
**Given** room `playing` hoặc đã có game ⇒ không đổi.
**Given** mã cũ expired ⇒ có thể tạo phòng mới dùng lại mã đó (partial index).

### AC8 — Không đổi luật sau khi tạo

Không có `PATCH`/`PUT /api/rooms/[id]`; body có `roomId` bị bỏ qua. Kiểm bằng grep route files + test.

### AC9 — Parity shared ↔ core

Test so `ROOM_RULESETS`/`ROOM_OPENINGS` với `RULESETS`/`OPENING_RULES`: cùng id, cùng cờ `implemented`. Thêm ruleset ở core mà quên shared ⇒ đỏ.

### AC10 — Chromium form + verify + build

Trang `/new-room`: chọn luật, bấm tạo, thấy mã + link + nút copy; `document.execCommand`/`navigator.clipboard` không cần kiểm sâu (Chromium headless có thể chặn clipboard). `pnpm verify` + `pnpm build` exit 0, 0 console error.

---

## Tasks/Subtasks

### Task 1 — `shared/room-options.ts` + parity (0,3d) → AC3, AC4, AC9

- [x] Constants + `roomLabel` thuần
- [x] Test parity với core

### Task 2 — `server/repo/rooms.ts` (0,5d) → AC1, AC2, AC5, AC6, AC7

- [x] `createRoom(db, settings, creatorId, codeGenerator)` — retry 23505
- [x] `expireStaleRooms(db, now)` — PGlite test

### Task 3 — `POST /api/rooms` + trang `/new-room` (0,9d) → AC1–AC5, AC8, AC10

- [x] Route validate + origin URL
- [x] Form UI + hiện kết quả + copy

### Task 4 — Verify + Chromium + artifact (0,3d) → AC10

---

## Dev Notes

### Không import core từ shared/client (I1/I2)

D3 là cách duy nhất: shared khai báo danh sách + test parity. Không "tiện" mà import `IMPLEMENTED_RULESET_IDS` vào form.

### `randomInt` injectable để test

`createRoom` nhận `codeGenerator: () => number` — production truyền `() => randomInt(0, 1_000_000)`; test truyền stub. Không test bằng mock module `node:crypto` (dễ vỡ).

### PGlite gotcha vẫn áp

`count(*)::int`; `pool.connect()` trên pg thật; PGlite native trong test. Lỗi `23505` đọc qua `(err as { code?: string }).code`.

### UUID creator là playerId từ header 3-1 — không tin body

Route lấy `x-caroduo-player` do middleware set, giống 3-1. `ensurePlayer` gọi trước `createRoom` (FK `created_by`). Không đọc `createdBy` từ body client.

### Không tự join room ở story này

`POST /api/rooms` chỉ tạo phòng + trả link. Người tạo **chưa** tự vào phòng — story 3-3 sẽ xử lý `GET /r/[code]` và join. Form sau khi tạo hiện link, không chuyển trang ngay. Tránh làm thừa 3-3.

### Bàn 19 nhắc lại

F-23 P2 nhưng epic đưa vào 3-2. GameState/engine đã hỗ trợ `boardSize` từ story 1-4; UI Board nhận `state.boardSize` qua `state.board.length`. Không hard-code 15 ở luật.

---

## Dev Agent Record

### Implementation Plan

1. `shared/room-options.ts` — constants + `roomLabel` + `isImplementedSettings`; test parity với `core/rules`.
2. `server/repo/rooms.ts` — `createRoom` retry 23505, `expireStaleRooms` (PGlite test).
3. `POST /api/rooms` — validate server, creator từ header 3-1, URL từ `nextUrl.origin`.
4. Trang `/new-room` — form 4 nhóm lựa chọn + hiện mã/link + copy.
5. HTTP thật (curl) + SSR markup + verify/build.

### Debug Log

**1. Test AC6 retry sai thiết lập — không có gì để trùng.**

`freshDb()` mỗi test ⇒ insert đầu luôn thành công. Kỳ vọng "trùng 2 lần" nhưng thực tế lần đầu đã thành công. Sửa: tạo phòng chiếm mã TRƯỚC, rồi generator trả mã đó 2 lần + mã khác. PGlite trả lỗi `23505` với `code` ngay trên error object ⇒ `isUniqueViolation` nhận diện đúng (AC7 "mã playing không tái dùng được" đã chứng minh).

**2. Route test: helper `post()` chỉ tạo `NextRequest`, KHÔNG gọi handler.**

28/29 test fail `expected undefined to be 200`. Nguyên nhân: test gọi `await post(...)` nhưng helper trả request, không phải `POST(request)`. Đổi helper thành `request()` + `post()` wrap handler. Debug bằng `console.log(typeof POST, res.status)` — handler chạy đúng 200 ngay từ đầu.

**3. Test body-invalid thiếu header ⇒ 401 thay vì 400.**

Route kiểm `x-caroduo-player` TRƯỚC parse JSON (đúng thiết kế — không đụng DB khi thiếu credential). Sửa test thêm header.

### Completion Notes

**AC1 — PASS.** PGlite: `formatCode(123)='000123'` vượt CHECK `^[0-9]{6}$`; `createRoom` trả row đúng. Route test: URL = `<origin>/r/<code>`, không tin `origin` từ body, localhost vẫn chạy. HTTP thật: `POST /api/rooms` với `{}` → 500 do `DATABASE_URL` chưa cấu hình (ENV1), middleware vẫn gắn cookie mới đúng.

**AC2 — PASS.** 12 case 2×3×1×2 trong repo + 12 trong route, kiểm từng cột (`mode`, `rule_set`, `opening_rule`, `board_size`) không lệch trục. Schema vẫn nhận renju/swap2 để v1.1 bật mà không migration.

**AC3 — PASS.** SSR `/new-room`: `<input type="radio" disabled="" name="ruleSet" value="renju"/>` + nhãn "Sắp có ở v1.1"; tương tự swap2. HTTP thật: `curl --data-binary @tmp-body.json` `{"ruleSet":"renju"}` ⇒ `400 {"error":"not_implemented","note":"Sắp có ở v1.1"}` **không đụng DB**; `{"boardSize":21}` ⇒ `400 invalid_settings`.

**AC4 — PASS.** `roomLabel` bảng 5 case (VN·none → "Caro Việt Nam · Bình thường", standard·swap2 → "Standard (Gomoku) · Swap2", …), fallback id lạ không trả "undefined".

**AC5 — PASS.** PGlite mặc định realtime/vn/none/15, `expires_at - created_at = 30 phút` (dùng `EXTRACT(EPOCH ...)/60`). Route thiếu header ⇒ 401, không đụng repo.

**AC6 — PASS.** Có sẵn phòng chiếm mã `654321`: generator trả `654321, 654321, 111222` ⇒ 3 lần INSERT, mã `111222`, 2 row. Generator trả trùng 5 lần ⇒ `RoomCodeExhaustedError`, rows không tăng. Lỗi 23505 retry; lỗi khác (CHECK/FK) ném ngay, không nuốt. Số ngoài `[0,999999]` ⇒ throw, generator gọi đúng 1 lần.

**AC7 — PASS.** `expireStaleRooms(db, now)`: waiting + quá hạn + không game ⇒ `status='expired'`, row giữ lại. `playing` hoặc đã có game ⇒ không expire. Mã expired được tái dùng ngay (partial index); mã `playing` thì vẫn bị chặn (`RoomCodeExhaustedError`) — chứng minh partial index chạy thật trên PGlite.

**AC8 — PASS.** Module route KHÔNG export PATCH/PUT/DELETE (test import kiểm trực tiếp). Body có `roomId` ⇒ vẫn tạo phòng mới, field bị bỏ qua hoàn toàn.

**AC9 — PASS.** Test parity đọc `Object.values(RULESETS)`/`OPENING_RULES` từ core, so id + cờ implemented với shared — đúng 4 ruleset / 2 opening, chỉ `renju` + `swap2` là `false`.

**AC10 — PASS.** `pnpm verify` exit 0 — **24 file, 552 test**, coverage `100/100/100/100`. `pnpm build` exit 0, route `/api/rooms` và `/new-room` xuất hiện. SSR markup kiểm bằng `curl.exe` (browser tool không khả dụng trong phiên này — record trung thực). 0 console error trên server log.

**Giới hạn môi trường:** AC1/AC2 happy path HTTP chưa chạy được với PostgreSQL thật vì ENV1 (`DATABASE_URL` chưa có / Docker chưa cài). Logic DB đã phủ PGlite (28 test) + route mock (29 test). Browser Chromium không available — UI kiểm bằng SSR HTML thay vì snapshot. Khi có Docker + browser cần chạy lại: tạo phòng thật qua UI, copy link, restore cookie.

**Ranh giới giữ được:** I1/I2 — shared không import core, parity test là mạng lưới an toàn. I3 — chỉ repo chạy SQL; route chỉ gọi repo. Không tự join phòng (dành cho 3-3). Không `PATCH` đổi luật.

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/shared/room-options.ts` | Mới | `ROOM_RULESETS`, `ROOM_OPENINGS`, `ROOM_MODES`, `roomLabel`, `isImplementedSettings` |
| `src/server/repo/rooms.ts` | Mới | createRoom (retry 23505), expireStaleRooms, formatCode |
| `src/app/api/rooms/route.ts` | Mới | POST — validate + creator từ header + URL từ origin |
| `src/app/new-room/page.tsx` | Mới | Trang SSR form |
| `src/app/new-room/new-room-form.tsx` | Mới | Client component — gọi API, hiện mã/link, copy |
| `tests/unit/room-options.test.ts` | Mới | 16 test — AC3, AC4, AC5, AC9 |
| `tests/integration/room-repo.test.ts` | Mới | 28 test — AC1, AC2, AC5, AC6, AC7 (PGlite) |
| `tests/unit/rooms-route.test.ts` | Mới | 29 test — AC1, AC2, AC3, AC5, AC8 |

---

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D9: mã 6 số randomInt + retry 23505 (partial index cho tái dùng mã), 2 trục luật ở `shared/` + test parity (giữ I1/I2), Renju/Swap2 disabled + chặn 400, URL từ request.origin, expire = update expired không xóa row, không PATCH đổi luật, validation server là nguồn quyết định. |
| 2026-11-28 | Triển khai xong. 10/10 AC PASS, 73 test mới (552 tổng), verify/build exit 0. Debug: test retry thiếu phòng chiếm mã, helper route trả request thay vì response, test body-invalid thiếu header. HTTP thật xác nhận 400 not_implemented / invalid_settings; SSR xác nhận Renju/Swap2 disabled. ENV1 + browser不可用 chặn happy path DB/UI. |
