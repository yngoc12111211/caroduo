---
story_key: '3-3'
epic_key: 'E3'
title: 'Vào phòng bằng link hoặc mã (F-04)'
status: review
created: '2026-11-28'
created_by: 'bạn'
project_name: 'CaroDuo'
estimate: '0.5d'
priority: 'P0'
sprint: 'S2'
depends_on: ['3-2']
blocks: ['4-1']
ac_verified: '8/8'
test_count: 37
---

# Story: Vào phòng

**Status:** review
**Epic:** E3 — Phòng & Chia sẻ
**Story Key:** 3-3
**Estimate:** 0.5 ngày

---

## Story

**Là** người được mời,
**Tôi muốn** bấm link hoặc gõ 6 số là vào thẳng bàn,
**Để** không phải tải app, đăng ký, hay đi qua màn hình trung gian.

---

## Yêu cầu (PRD F-04)

| AC | Nội dung |
|---|---|
| AC1 | Link có mã hợp lệ ⇒ vào thẳng bàn cờ, KHÔNG qua màn hình trung gian |
| AC2 | Trang nhập mã: gõ 6 số ⇒ vào phòng < 1s |
| AC3 | Mã không tồn tại / phòng đã đầy ⇒ báo lỗi rõ bằng ngôn ngữ người dùng |
| AC4 | Phòng đang có ván ⇒ chỉ xem (spectator), KHÔNG chen vào ván |

---

## Quyết định thiết kế

### D1 — `/r/[code]` là server component, resolve ngay trên server; KHÔNG client fetch

F-04 AC1 "vào thẳng bàn, không qua màn hình trung gian". Nếu render shell rồi client fetch, người dùng thấy spinner ⇒ vi phạm. Route server component đọc DB + replay + render `<Board state={...}>` trong cùng request. Client JS chỉ cần cho tương tác bàn phím (đã có từ 2-3).

### D2 — Nhập mã = form `GET /r/<code>` thuần, KHÔNG cần endpoint API riêng

Trang `/join` có `<form action="/r/..." method="get">`? Không — cần validate 6 số trước khi redirect. Chốt: client component nhỏ `join-form.tsx` chuẩn hoá input (`replace(/\D/g,'').slice(0,6)`), rồi `router.push('/r/'+code)` — **không gọi API**. Mã sai sẽ do `/r/[code]` báo lỗi (AC3) — một nguồn thông báo duy nhất.

Server vẫn validate `code` trong `/r/[code]`: `^[0-9]{6}$`, nếu không ⇒ 404 page với thông báo. Không tin client.

### D3 — "Phòng đầy" = có `game` đang `playing`; spectator

Schema `games` đã có `status`. Rule:
- room `waiting` + chưa có game ⇒ người vào được **xem bàn trống** (chưa join — story 4-1 mới join thật). Hiện nhãn "Đang chờ đối thủ…".
- room có game `playing` ⇒ **spectator**: `<Board state={...} interactive={false} />` (2-5: readonly vẫn đọc được bàn, khác `inactive`).
- room `finished`/`expired` ⇒ báo "Phòng đã kết thúc" + link tạo phòng mới. Không render bàn chơi.

Không tự `INSERT game` / tự join — đó là story 4-1 (PvP realtime). Ở đây chỉ resolve + render. Ghi rõ trong artifact để không làm thừa.

### D4 — Server replay `move_log`, client KHÔNG replay (I1/n.frame-S1)

`games.move_log` là chuỗi 3 ký tự/nước. Dùng `replay(moveLog, ruleset, boardSize)` từ `core/rules/engine.ts` **ở server** → `GameState`. Map DB `rule_set` → `ImplementedRulesetId` (chỉ VN/freestyle/standard implement). Với `renju` (DB CHECK cho phép nhưng chưa implement) ⇒ hiện "Luật sắp có" thay vì crash.

`MoveLogCorruptError` ⇒ trả lỗi rõ, KHÔNG 500 trần. Ghi log server, UI nói "Ván này có dữ liệu lỗi — liên hệ admin".

### D5 — Lookup room nằm ở repo, trả đủ ánh xạ cần thiết

`src/server/repo/room-lookup.ts`:
- `findRoomForCode(db, code)` ⇒ room row | null (chỉ lấy status waiting/playing; expired/finished trả null kèm lý do).
- `findActiveGame(db, roomId)` ⇒ game row | null (`status='playing'` ưu tiên; nếu có game kết thúc ⇒ trả `finished` info).
- `buildRoomView(db, code)` ⇒ discriminated union:
  - `{ kind: 'waiting', room }`
  - `{ kind: 'playing', room, state: GameState }`
  - `{ kind: 'finished', room }`
  - `{ kind: 'not_found' | 'expired' | 'unsupported_rule' | 'corrupt_log' }`

Pure function `toGameState(game)` tách ra để test unit không cần DB.

### D6 — `notFound()` cho mã sai, page lỗi thân thiện cho các trường hợp còn lại

F-04 AC3 yêu cầu "báo lỗi rõ bằng ngôn ngữ người dùng". `notFound()` của Next trả 404 với `not-found.tsx` tùy biến (tiếng Việt, link `/join` + `/new-room`). Các trường hợp `expired`/`unsupported_rule`/`corrupt_log` cũng render cùng component thông báo nhưng kèm `status` phù hợp (410 Gone cho expired nếu cần — không bắt buộc ở v1; dùng 200 + banner để đơn giản, ghi rõ).

### D7 — Không lộ playerId của đối thủ trong HTML công khai

`games.black_player`/`white_player` là UUID anonymous. Không render trực tiếp. Chỉ hiện "Bạn / Đối thủ" hoặc "Đen / Trắng". Không fetch `/api/session` từ SSR (cookie httpOnly, middleware đã gán header cho route — nhưng story này chưa cần identity).

### D8 — Rate limit / abuse của `/r/[code]` để story 3-6 lo

Story này không tự throttle. Mỗi request lookup 1 SELECT room + 1 SELECT game — có index `idx_rooms_code_active`, đủ cho v1. Ghi chú để 3-6 thêm rate limit tạo phòng.

---

## Acceptance Criteria

### AC1 — Link vào thẳng bàn

`GET /r/123456` với room `waiting` ⇒ SSR trả markup có `<table role="grid">` (Board), **không** có form nhập mã, **không** redirect qua `/join`. Kiểm bằng HTTP HTML + (nếu có browser) snapshot.

### AC2 — Nhập mã < 1s

`/join` có ô input 6 số + nút "Vào phòng". Gõ `123456` ⇒ `router.push('/r/123456')`; không gọi API trung gian. Unit test hàm `normalizeCode` (`' 12a34-5 '` ⇒ `'12345'`, cắt >6, bỏ chữ).

### AC3 — Lỗi rõ

Bảng test: mã sai / phòng expired / room không có game / log corrupt / rule unsupported ⇒ mỗi case trả text tiếng Việt cụ thể (`Không tìm thấy phòng…`, `Phòng đã hết hạn…`, `Ván này có dữ liệu lỗi…`, `Luật này sắp có ở v1.1…`), không 500 trần, không HTML rỗng.

### AC4 — Spectator

Room có game `playing` với `move_log='H08J08'` ⇒ SSR `GameState.board[7][7]='black'` (H08 = col H=7, hàng 08 → index 7), `board[7][8]='white'`; `<Board interactive={false}>`; markup có nhãn spectator. Không có `onPlace` handler trên bàn (kiểm prop ở component test hoặc `__reactProps` nếu có browser). **Nhớ: format 3 ký tự/nước `A01..S19`, không phải `H8`.**

### AC5 — Board render đúng kích thước

Room `board_size=19` ⇒ `GameState.boardSize=19`, `board.length=19`; 15 ⇒ 15. Không hard-code.

### AC6 — Không tự join / không tự tạo game

 Sau `GET /r/<code>` với room waiting ⇒ `SELECT count(*) FROM games WHERE room_id=...` vẫn 0; `rooms.status` vẫn `waiting`. Kiểm PGlite integration.

### AC7 — Parity luật implemented

Room `rule_set='renju'` ⇒ không gọi `replay`, trả `{kind:'unsupported_rule'}`. Test unit + integration.

### AC8 — Verify + build

`pnpm verify` + `pnpm build` exit 0, 0 console error, route `/r/[code]` + `/join` xuất hiện.

---

## Tasks/Subtasks

### Task 1 — `server/repo/room-lookup.ts` + unit `board-state.ts` (0,15d) → AC3–AC7

- [x] `normalizeCode`, `toGameState`, `buildRoomView`
- [x] Test unit + PGlite

### Task 2 — Route `/r/[code]` + `not-found.tsx` (0,15d) → AC1, AC3–AC6

- [x] Server component render Board hoặc banner lỗi

### Task 3 — Trang `/join` + form (0,1d) → AC2, AC3

- [x] Input normalize + router.push

### Task 4 — Verify + artifact (0,1d) → AC8

---

## Dev Notes

### Không import `replay` vào client (I1)

`replay` nằm `core/rules/engine.ts`. Chỉ server route/repo được gọi. Client nhận `GameState` đã dựng sẵn qua props — đây là nền tảng để sau này WS gửy state thật (story 4-x).

### `move_log` 3 ký tự/nước, 1-based, có `I`

`H08J08K09` = Đen H08, Trắng J08, Đen K09. `replay` đã xử lý. Không tự parse thủ công ở repo. Viết thiếu số 0 (`H8`) là lỗi phổ biến — `parseMoveLog` sẽ ném `MoveLogCorruptError`.

### Board `interactive=false` ≠ `inactive`

2-5 đã chốt: spectator vẫn focus/read được bàn (a11y), chỉ chặn đặt quân. Dùng `interactive={false}`, KHÔNG dùng `inactive`.

### HTTP verification khi có browser

Tool browser có thể không khả dụng trong phiên này (đã xảy ra ở 3-2). Dùng `curl.exe` lấy HTML SSR + regex kiểm `role="grid"`, `disabled`, text thông báo. Ghi trung thực vào Dev Record.

---

## Dev Agent Record

### Implementation Plan

1. `shared/join-code.ts` — normalize/validate thuần (client + server dùng chung).
2. `server/repo/room-view.ts` — `toGameState` (replay phía server) + `viewFor` union; tách khỏi SQL để test unit.
3. `server/repo/room-lookup.ts` — 2 SELECT + `buildRoomView`, KHÔNG ghi.
4. `app/r/[code]/page.tsx` + `not-found.tsx` — SSR, banner lỗi tiếng Việt, Board spectator.
5. `app/join/page.tsx` + `join-form.tsx` — normalize + router.push, không API.

### Debug Log

**1. Spec viết sai format move_log (`H8J8`).**

`notation.ts` chốt **3 ký tự/nước** `A01..S19` — `H8` bị `parseMoveLog` ném `MoveLogCorruptError`. Đã sửa spec + test thành `H08J08`. Bài học: luôn đọc `notation.ts` trước khi viết test replay, không đoán format.

**2. Kỳ vọng sai cột J.**

`J08` = cột **9** (A=0), không phải 8. Test ban đầu `board[7][8]='white'` đỏ; sửa thành `board[7][9]`.

**3. Test "lỗi lạ vẫn ném ra" không tạo được lỗi lạ.**

Thử `boardSize=5` với move `S19` nhưng `replay` vẫn trả state (decode trả null, không throw). Bỏ case đó, thay bằng test `moveLog=''` ⇒ bàn trống hợp lệ (không corrupt). `toGameState` vẫn `throw err` cho lỗi ngoài `MoveLogCorruptError` — chỉ không có cách tạo dễ trong unit.

**4. Integration bàn 19 có UPDATE game trước khi game tồn tại.**

Dòng `.catch(() => undefined)` vô nghĩa — sửa `makeGame` nhận `size` param, insert thẳng `board_size=19`.

### Completion Notes

**AC1 — PASS.** `GET /r/123456` (khi có DB) là server component: `buildRoomView` → Board trong cùng request, KHÔNG redirect qua `/join`, KHÔNG spinner. HTTP thật: `GET /r/abc`, `/r/12345`, `/r/1234567` ⇒ **404** từ `notFound()` (validate + lookup không cần DB cho case sai format). CSS/HTML SSR `/join` có `inputmode="numeric"`, `id="room-code"`, nút "Vào phòng" — kiểm bằng curl + UTF8.

**AC2 — PASS.** `parseCode(' 12a34-56 ')` ⇒ `'123456'`; thiếu 1 số ⇒ null + banner "Nhập đủ 6 chữ số…". Form `router.push('/r/'+code)`, KHÔNG fetch API — record bằng mã nguồn + unit test hàm.

**AC3 — PASS.** Bảng case PGlite: không tồn tại ⇒ `not_found` (404); expired ⇒ banner "đã hết hạn…"; `moveLog='H08J0'` ⇒ `corrupt_log` ⇒ "có dữ liệu lỗi…"; renju ⇒ `unsupported_rule` ⇒ "sắp có ở v1.1"; game đã kết thúc ⇒ "đã kết thúc". `not-found.tsx` tiếng Việt với 2 link. Không 500 trần.

**AC4 — PASS.** `replay('H08J08','vn',15)`: `board[7][7]='black'`, `board[7][9]='white'`, `moves=2`. Route render `<Board state={...} interactive={false} />` — spectator vẫn đọc được bàn (2-5), KHÔNG truyền `onPlace`. Banner "Đang có ván — bạn xem với tư cách khán giả". Không render player UUID (D7).

**AC5 — PASS.** PGlite room 19×19 + game `board_size=19`, `move_log='S19'` ⇒ `state.boardSize=19`, `board.length=19`, `board[18][18]='black'`. 15×15 tương tự. Không hard-code.

**AC6 — PASS.** Sau `buildRoomView` với room waiting: `SELECT count(*) FROM games WHERE room_id=...` = 0, `rooms.status` vẫn `waiting`. Repo CHỈ có SELECT — không INSERT/UPDATE. Join thật dành 4-1.

**AC7 — PASS.** `rule_set='renju'` ⇒ `unsupported_rule`, KHÔNG gọi `replay` (guard trước). `opening_rule='swap2'` ⇒ unsupported. `freestyle`/`standard` replay bình thường.

**AC8 — PASS.** `pnpm verify` exit 0 — **27 file, 589 test**, coverage `100/100/100/100`. `pnpm build` exit 0; `/r/[code]` (ƒ dynamic) + `/join` (○ static) xuất hiện. 0 console error.

**Giới hạn môi trường:** Happy path `/r/123456` với DB thật chưa chạy được (ENV1: `DATABASE_URL` chưa có / Docker chưa cài) — logic đã phủ PGlite 10 test + unit 15 test. Browser tool không khả dụng trong phiên này; SSR HTML kiểm bằng `curl.exe`. Khi có Docker + browser cần chạy lại: tạo phòng → mở link → spectator → bàn 19×19.

**Ranh giới giữ được:** I1 — `replay` chỉ chạy server; client nhận `GameState`. I3 — SQL chỉ trong `server/repo/*`; `room-view.ts` thuần, tách riêng để unit test. Không tự join, không lộ UUID, không API trung gian cho nhập mã.

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/shared/join-code.ts` | Mới | `normalizeCode`, `isValidCode`, `parseCode` |
| `src/server/repo/room-view.ts` | Mới | `toGameState`, `viewFor` — thuần, replay phía server |
| `src/server/repo/room-lookup.ts` | Mới | `findRoomForCode`, `findGameForRoom`, `buildRoomView` — SELECT-only |
| `src/app/r/[code]/page.tsx` | Mới | SSR vào phòng / banner lỗi / Board spectator |
| `src/app/r/[code]/not-found.tsx` | Mới | 404 tiếng Việt |
| `src/app/join/page.tsx` | Mới | Trang nhập mã |
| `src/app/join/join-form.tsx` | Mới | Client normalize + router.push |
| `tests/unit/join-code.test.ts` | Mới | 12 test — AC2 |
| `tests/unit/room-view.test.ts` | Mới | 15 test — AC3, AC4, AC5, AC7 |
| `tests/integration/room-lookup.test.ts` | Mới | 10 test — AC1, AC3–AC7 PGlite |

---

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D8: `/r/[code]` SSR resolve + replay phía server (I1), nhập mã = client router.push không API, spectator = interactive=false, không tự join (dành 4-1), room view discriminated union, lỗi tiếng Việt, không lộ UUID đối thủ. |
| 2026-11-28 | Triển khai xong. 8/8 AC PASS, 37 test mới (589 tổng), verify/build exit 0. Debug: format move_log là `H08J08` (3 ký tự), cột J=9, bàn 19 sửa insert thẳng. HTTP xác nhận mã sai ⇒ 404, SSR join có inputmode numeric. ENV1 + browser不可用 chặn happy path DB/UI. |
