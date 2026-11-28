---
story_key: '5-4'
epic_key: 'E5'
title: 'Correspondence mode — ghi nước vào DB ngay, không cần socket (F-09)'
status: review
created: '2026-11-29'
priority: 'P0'
sprint: 'S5'
depends_on: ['1-6', '3-2']
blocks: ['5-5']
ac_verified: '6/6'
test_count: 30
---

# Story: Correspondence mode

**Status:** review

## Yêu cầu

- F-09 AC1: phòng "đánh theo lượt", đi nước ⇒ lưu DB ngay, không cần opponent online.
- F-09 AC2: mở lại link sau 24h ⇒ chơi tiếp đúng trạng thái.
- F-09 AC3: mở lại sau 7 ngày ⇒ vẫn còn (không bị xóa).
- F-09 AC4: xem ⇒ thấy "đối thủ đã đi X giờ trước" (số giờ thuần ở story này; format UI ở 5-6).
- F-09 AC5: kết thúc ⇒ kết quả hiển thị cho cả hai khi mở lại.

## Vấn đề hiện tại

1. `POST /api/rooms` chỉ tạo `rooms` (status `waiting`), **không tạo `games`**. Ván
   chỉ tồn tại khi matchmaking/AI tạo (4-4/4-5). Với phòng riêng, chưa có game
   ⇒ không có slot Đen/Trắng, không đi được nước.
2. Mọi nước đi đi qua WS `move` (4-2) ⇒ bắt buộc socket OPEN. Correspondence
   cần REST để đi nước mà không mở WS, và vẫn dùng chung `commitMove` (server
   authority, optimistic concurrency, append-only).

## Quyết định

### D1 — Tạo game khi người thứ 2 nhận ghế (`POST /api/rooms/[code]/seat`)

SSR `/r/[code]` vẫn CHỈ đọc (3-1 D5 / I3). Phòng `waiting` chưa có game ⇒
hiện bàn trống + nút "Vào chơi" (client component `CorrespondenceSeat`). Nút
đó gọi `POST /api/rooms/[code]/seat`; server tạo game + gán 2 slot trong MỘT
transaction, rồi client `router.refresh()` để SSR render bàn chơi.

`repo/correspondence.ts::joinCorrespondenceGame(db, { code, playerId, joinerIsBlack })`:
- room phải `mode='correspondence'`, status `waiting`, chưa có game.
- creator (room.created_by) nhận 1 màu, joiner nhận màu kia; màu do
  `joinerIsBlack` (injectable, server random ở route) quyết.
- `UPDATE rooms SET status='playing' WHERE id=$1 AND status='waiting' AND
  NOT EXISTS (game)` ⇒ 2 người bấm cùng lúc chỉ 1 thắng; người thua đọc lại
  game vừa tạo.
- `ensurePlayer` cho cả 2 rồi `INSERT games ... is_ai=false, last_move_at=NULL`.

Người vào sau khi đã có game ⇒ spectator (không chen vào slot).

### D2 — REST `POST /api/rooms/[code]/moves`

Body: `{ col, row, expectedMoveCount }`. Lấy `playerId` từ `x-caroduo-player`
(middleware đã verify cookie). Gọi `commitMove` (4-2) — KHÔNG viết lại logic.
- Room phải `mode='correspondence'` (chặn PvP realtime đi tắt qua REST).
- Response: `{ moveNumber, player, outcome, status, state }` — `state` là
  `GameState` server replay (I1: client KHÔNG tự replay).
- Lỗi map sang HTTP: `MOVE_*` ⇒ 400/409, `NOT_A_PLAYER` ⇒ 403, `GAME_*` ⇒ 409.

### D3 — Không rate limit HTTP moves bằng hàng đợi WS

Giới hạn đã có ở 3-6 (tạo phòng) và 4-6 (WS move). Với REST dùng chung
`MoveRateLimiter` (RAM) injection qua repo? Không — v1 chấp nhận: mỗi nước đã
được `commitMove` kiểm lượt/ô/status + optimistic concurrency, nên spam bị
chặn bởi logic nghiệp vụ (không tiêu quota). Ghi rõ giới hạn.

### D4 — Không tự xử thắng khi opponent rớt (5-2)

Ván `correspondence` KHÔNG bị `markDisconnected` — socket đóng bình thường
(mỗi người đi rồi đóng tab). 5-2 đã kiểm `is_ai=false` nhưng chưa kiểm mode;
sửa `gateway.close` chỉ mark khi room `mode='realtime'` (D4).

### D5 — Hết hạn correspondence: KHÔNG expire sau 30 phút

`rooms.expires_at` mặc định 30 phút; `expireStaleRooms` (3-2) chỉ expire
`waiting` không có game. Ván `playing` không bị expire. Với correspondence
cần sống ≥ 7 ngày (AC3). `findOngoingGames` (3-4) vẫn hiện ván dở với badge
"sắp hết hạn" sau 7 ngày (`isStale`) — đúng PRD F-22 AC3. Không cần migration
mới: chỉ không gọi expire trên room có game.

### D6 — SSR `/r/[code]` render correspondence bằng REST, không WS

Trang `/r/[code]` server component vẫn `buildRoomView`. Với `room.mode === 'correspondence'`,
dùng component `CorrespondenceRoom` (client): nhận `initialState`, `code`,
`playerColor`, `lastMoveAt`; gọi `POST /api/rooms/[code]/moves` trực tiếp (không
mở WS); banner "Đã lưu — đối thủ sẽ thấy khi mở lại". Đọc `lastMoveAt` từ game
mới: `games.updated_at` — thêm migration 007 cột `last_move_at timestamptz`
cập nhật trong `commitMove`/`commitAiMove`.

### D7 — Kết quả khi kết thúc (AC5)

`view.kind === 'finished'` cho cả 2 người (SSR đọc DB). `game_over` không cần
vì không có socket. `result-copy.ts` đã có `describeResult` dùng lại (F-18).

## Acceptance Criteria

- AC1: integration — join 2 người ⇒ game tồn tại; A đi nước qua `commitMove`
  không cần socket, B chưa từng mở WS vẫn thấy nước khi buildRoomView lại.
- AC2: integration — replay sau 24h (injectable `now`) ván vẫn `playing`,
  đúng `move_log`, đi tiếp được nước thứ 2.
- AC3: integration — replay sau 7 ngày vẫn `playing`, không bị `expireStaleRooms`
  xóa/đổi status.
- AC4: unit — `relativeTimeVi(lastMoveAt, now)` trả "vừa xong"/"X phút trước"/
  "X giờ trước"/"X ngày trước"; integration — `last_move_at` được cập nhật khi
  commitMove.
- AC5: E2E route — sau khi game `black_win`, GET SSR view = `finished` cho cả
  2 playerId (cookie khác nhau).
- AC6: verify + build exit 0.

## Tasks

- [x] Task 1 — migration 007 `last_move_at` + `repo/correspondence.ts` + unit/integration.
- [x] Task 2 — REST routes `POST /api/rooms/[code]/seat` + `/moves` + unit test.
- [x] Task 3 — `CorrespondenceRoom` + `CorrespondenceSeat` client + SSR branch trong `/r/[code]` + D4 gateway.
- [x] Task 4 — E2E + verify + artifact.

## Dev Agent Record

**Ngày:** 2026-11-29

### Kết quả

- **AC1 — PASS.** `joinCorrespondenceGame` tạo game + 2 slot trong 1 transaction
  (`UPDATE rooms WHERE status='waiting' AND NOT EXISTS(game)` chặn double-join).
  `POST /api/rooms/[code]/moves` gọi chung `commitMove` của 4-2 — không cần WS,
  trả `GameState` server replay. Test integration xác nhận replay đúng H08,
  spectator bị `NOT_A_PLAYER`, sai lượt bị `not_your_turn`.
- **AC2/AC3 — PASS.** `expireStaleRooms` với `now` +24h / +168h không expire ván
  `playing`; đi tiếp nước thứ 2 thành công. Không cần migration riêng cho TTL —
  câu UPDATE đã có điều kiện `status='waiting' AND NOT EXISTS(game)`.
- **AC4 — PASS.** Migration 007 thêm `games.last_move_at` + backfill; `commitMove`
  và `commitAiMove` đều set `now()`. `relativeTimeVi` thuần: vừa xong / phút /
  giờ / ngày; SSR truyền `lastMoveAtMs` qua `findLastMoveAtMs` (SELECT-only).
- **AC5 — PASS.** Seed 9 nước thắng hàng 8 ⇒ `buildRoomView = finished` cho cả
  2 player (view không nhận playerId — cùng một kết quả cho mọi người).
- **AC6 — PASS.** `pnpm verify`: lint + tsc + **59 file / 850 test**, coverage
  `100/100/100/100`. `pnpm build`: exit 0, 2 route mới xuất hiện
  (`/api/rooms/[code]/seat`, `/api/rooms/[code]/moves`).
- **D4 — PASS.** `socket.on('close')` giờ đọc mode từ DB rồi mới `markDisconnected`;
  ván correspondence đóng tab không bị tính là rớt.

### Phát hiện trong lúc dev

1. `hookTimeout` phải tăng 30s → 60s: migration 007 khiến mỗi `freshDb()+migrate()`
   trên máy dev vượt 30s dưới tải `pnpm verify` (15 hook timeout ở lần chạy đầu).
   Đây là giới hạn môi trường PGlite trên Windows, không phải lỗi logic.
2. `commitMove` đã có `last_move_at = now()` — `commitAiMove` cũng phải set cùng
   lúc, nếu không ván AI hiện mốc `started_at` mãi.
3. `registry.get(code)?.view.room` không dùng được trong handler `close` vì loại
   `RoomView` có nhánh `not_found` không có `room`; hơn nữa registry đã detach
   trước đó. Đọc mode từ DB bằng `findRoomForCode` là đúng nguồn sự thật.

### Ghi chú kỹ thuật

- SSR `/r/[code]` vẫn CHỈ đọc (3-1 D5). Room `waiting` + correspondence hiện
  nút `CorrespondenceSeat`; sau bấm `router.refresh()` để render bàn đã có slot.
- Màu joiner do server random (`randomInt(0, 2)`) — client không chọn màu (F-10 AC4).
- `isCorrespondenceRoom` chặn PvP realtime đi tắt qua REST `/moves` (400 wrong_mode).
- Không rate limit HTTP moves riêng: mỗi nước đã bị `commitMove` kiểm
  lượt/ô/status + optimistic concurrency. Spam bị chặn bởi logic nghiệp vụ.

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `db/migrations/007_last_move_at.sql` | Mới | cột + backfill từ ended_at/started_at |
| `src/server/repo/correspondence.ts` | Mới | joinCorrespondenceGame + isCorrespondenceRoom |
| `src/server/repo/moves.ts` | Sửa | cập nhật last_move_at khi commit |
| `src/server/repo/ai-games.ts` | Sửa | commitAiMove cũng set last_move_at |
| `src/server/repo/room-lookup.ts` | Sửa | findLastMoveAtMs (SELECT-only) |
| `src/app/api/rooms/[code]/seat/route.ts` | Mới | nhận ghế, tạo game + 2 slot |
| `src/app/api/rooms/[code]/moves/route.ts` | Mới | REST đi nước correspondence |
| `src/client/room/CorrespondenceRoom.tsx` | Mới | client không WS, POST move |
| `src/client/room/CorrespondenceSeat.tsx` | Mới | nút "Vào chơi" cho phòng waiting |
| `src/shared/relative-time.ts` | Mới | format "X giờ trước" thuần |
| `src/app/r/[code]/page.tsx` | Sửa | branch correspondence |
| `src/server/ws/gateway.ts` | Sửa | D4 — chỉ mark disconnect room realtime |
| `tests/unit/relative-time.test.ts` | Mới | AC4 |
| `tests/integration/correspondence.test.ts` | Mới | AC1–AC3/AC5 |
| `tests/unit/correspondence-route.test.ts` | Mới | route /seat + /moves |
| `tests/integration/db-migrate.test.ts` | Sửa | migration 007 + 9 index |
| `vitest.config.ts` | Sửa | hookTimeout 60s (PGlite trên Windows) |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-29 | Story tạo. Chốt D1–D7: tạo game khi người thứ 2 join, REST moves dùng chung commitMove, không WS, không disconnect tracking, sống ≥ 7 ngày, SSR finished cho cả 2. |
| 2026-11-29 | Triển khai xong 4 task. 30 test mới (6 relative-time + 13 route + 11 integration). Verify 59 file/850 test, coverage 100/100/100/100, build exit 0. Chuyển `review`. |
