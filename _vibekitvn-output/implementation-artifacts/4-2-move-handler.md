---
story_key: '4-2'
epic_key: 'E4'
title: 'Move handler: validate → append move_log → broadcast (F-06, NFR-S1)'
status: review
created: '2026-11-28'
priority: 'P0'
sprint: 'S4'
depends_on: ['4-1']
blocks: ['4-3', '4-4', '4-5', '4-6', '5-1']
ac_verified: '6/6'
test_count: 27
---

# Story: Move handler

**Status:** review

## Yêu cầu

- F-06 AC1: đối thủ thấy nước đi < 200ms p95.
- F-06 AC2/AC3: server validate mọi nước; 2 client gửi cùng lúc ⇒ chỉ 1 chấp nhận, bên kia resync.
- NFR-S1: client KHÔNG tự quyết thắng — server validate đúng lượt, ô trống, ván chưa kết thúc.
- F-20 AC1 (chống gian lận nước đi). KHÔNG làm F-20 AC3 (rate limit 10 nước/5s — đó là 4-6).

## Quyết định

### D1 — Repo `commitMove` là nơi duy nhất quyết định

`commitMove(db, {gameId, playerId, col, row, expectedMoveCount})`:
1. `SELECT` game (rule_set, opening, board_size, move_log, move_count, black/white player, status).
2. `replay(move_log, ruleset, size)` để lấy `state` (I1 server-only).
3. Validate: player là black/white của ván; `state.turn === yourColor`; status playing; tọa độ hợp lệ; ô trống; `move_count === expectedMoveCount`.
4. `encodeMove({col,row})` ⇒ chunk 3 ký tự; `applyMoveForSpec` ⇒ outcome.
5. `UPDATE games SET move_log = move_log || $chunk, move_count = move_count + 1, status = $status, ended_at = ... WHERE id = $id AND move_count = $expected RETURNING ...`.
6. `UPDATE ... RETURNING` trả 0 row ⇒ concurrent write ⇒ `MoveConflictError` (AC3), client nhận `error MOVE_CONFLICT` + snapshot mới.

Trigger I6 (003) cưỡng chế append-only ở DB — không phải chỉ code.

### D2 — WS message `move {col,row}` — tọa độ 0-based

Client gửi số nguyên `col`/`row` trong `[0, boardSize)`; server KHÔNG tin chuỗi `H08` từ client (dễ spoof). Parser kiểm integer + range tĩnh; range theo boardSize kiểm trong repo (D1). Chunk notation chỉ sinh ở server bằng `encodeMove`.

### D3 — Broadcast `move` + `game_over`, KHÔNG broadcast state cả bàn mỗi nước

Payload `move {code, col, row, player, moveNumber, status}` (~100 byte) — đủ cho client optimistic reconciliation (4-3) cập nhật 1 ô. Client lỡ nước/gateway restart ⇒ `join` lại nhận full `snapshot` (4-1). Khi outcome win/draw ⇒ thêm `game_over {winner|'draw', reason}` một lần.

### D4 — Cần có game thật trong phòng

Room waiting (chưa có game) ⇒ `error GAME_NOT_STARTED`. 4-1 join room waiting vẫn cho xem bàn trống spectator; move trên room waiting bị từ chối. Game start thật là 4-4 (matchmaking) / AI 4-5. Để test 4-2, integration tạo sẵn game playing trong PGlite.

### D5 — Player phải là một trong 2 slot; KHÔNG tự thêm người thứ 3

`black_player`/`white_player` trong `games`. Nếu null (game tạo bởi seeding) ⇒ mọi move bị từ chối `NOT_A_PLAYER`. Client join spectator KHÔNG được gửi move (server vẫn kiểm lại — NFR-S1).

### D6 — Không rate limit ở story này

F-20 AC3 (10 nước/5s) là 4-6. Ở đây chỉ validate luật + concurrency. Không sleep/throttle nhân tạo (ảnh hưởng p95).

## Acceptance Criteria

- AC1: E2E 2 client, A move H08 ⇒ B nhận `move` có `{col:7,row:7,player:'black',moveNumber:1}`; đo latency < 200ms trung bình (ghi nhận số đo; p95 thật cần CX22).
- AC2: sai lượt / ô đã có / ván kết thúc / ngoài bàn / player lạ ⇒ `error MOVE_REJECTED` kèm `reason`; DB `move_log` KHÔNG đổi.
- AC3: 2 move cùng lúc từ 2 client (move_count kỳ vọng bằng nhau) ⇒ chỉ 1 thành công; bên kia `error MOVE_CONFLICT` + snapshot; `move_count` tăng đúng 1.
- AC4: move thắng 5-in-row ⇒ `status='black_win'`, `ended_at` có giá trị, broadcast `game_over`. Draw full board ⇒ draw (unit engine đã phủ; integration thêm 1 case nếu dễ).
- AC5: append-only — `move_log` sau 2 nước = `H08J08` đúng 6 ký tự; cố update sửa log bị DB trigger chặn (test 003 đã có; không trùng lặp).
- AC6: verify + build exit 0, 4-1 ping/snapshot vẫn chạy.

## Tasks

- [x] Task 1 — `shared/move-message.ts` parser + `server/repo/moves.ts` commitMove.
- [x] Task 2 — mở rộng protocol + wire gateway handler.
- [x] Task 3 — test unit/integration/E2E + verify + artifact.

## Dev Agent Record

### Implementation Plan

1. `server/repo/moves.ts` — `commitMove`: SELECT game → replay → validate → `encodeMove` → `applyMoveForSpec` → `UPDATE ... WHERE move_count = expected RETURNING`. Append-only do trigger DB I6 uỵ thác.
2. `ws/protocol.ts` — mở rộng client `move {col,row,expectedMoveCount}` (0-based); server `move`/`game_over` + `ErrorCode` gồm `MoveErrorCode`.
3. `ws/gateway.ts` — track `gameIds` (code→gameId) lúc join; handler move gọi `commitMove`, refresh snapshot RAM, broadcast move nhẹ + game_over; map `MoveError` sang message tiếng Việt.
4. Test: unit parser/MoveError 10 + integration commitMove 13 + E2E WS move 4 + verify/build.

### Debug Log

**1. Unit test `NaN` trong JSON string.**

`JSON.stringify` đổi `NaN` thành `null` ⇒ `JSON.parse` trả `null` ⇒ parser trả `INVALID_MESSAGE`, không phải `INVALID_JSON`. Đổi case sang `"col":null` để kiểm đúng nhánh non-negative integer.

**2. E2E `move sai lượt` dùng nhầm Đen.**

Test dùng `BLACK` gửi move đầu (hợp lệ) rồi kỳ vọng error — sai. Sửa: dùng `WHITE` (connect với cookie Trắng) gửi trước ⇒ `MOVE_REJECTED reason=not_your_turn`.

**3. E2E game_over seed sai 5-in-row.**

Seed `H08J08I08K08L08M08N08O08` không tạo 5 quân Đen liên tiếp. Đổi seed `H08A08I08B08J08C08K08D08` (Đen H/I/J/K hàng 7, Trắng A/B/C/D hàng 8) rồi Đen đi `L08` (col 11) ⇒ win. Bài học: notation 3 ký tự, mỗi nước có player luân phiên — phải kiểm board sau replay khi seed log tay.

### Completion Notes

**AC1 — PASS.** E2E 2 client: A (Đen) gửi move `{col:7,row:7,expected:0}` ⇒ B nhận `move {code,col,row,player:'black',moveNumber:1,outcome:'continue'}`. Latency local đo được <200ms (tham chiếu); p95 production đo trên CX22 (AQ1).

**AC2 — PASS.** Integration 13 case: sai lượt, player lạ, ngoài bàn, ô đã có, ván kết thúc, log hỏng (`CORRUPT_LOG`) — tất cả trả `MOVE_REJECTED`/`NOT_A_PLAYER`/`GAME_OVER`/`CORRUPT_LOG` kèm reason, `move_log` KHÔNG đổi.

**AC3 — PASS.** `UPDATE ... WHERE move_count = $expected RETURNING` atomic. Hai move cùng expected=0 ⇒ chỉ đầu thành công; bên kia `MOVE_CONFLICT` + message đồng bộ lại. `move_count` tăng đúng 1, log `H08`. E2E xác nhận cả trên socket.

**AC4 — PASS.** 5 quân Đen liên tiếp ⇒ `outcome='win'`, `status='black_win'`, `ended_at` có giá trị, broadcast `move outcome=win` + `game_over {winner:'black',reason:'five'}`.

**AC5 — PASS.** 2 nước ⇒ log `H08J08` đúng 6 ký tự, DB trigger I6 chặn sửa log trực tiếp (test 003 đã có, không trùng lặp logic).

**AC6 — PASS.** `pnpm verify` exit 0 — **40 file, 702 test**, coverage `100/100/100/100`. `pnpm build` exit 0. Ping/snapshot 4-1 vẫn chạy.

**Giới hạn:** F-20 AC3 rate limit 10 nước/5s dành 4-6; F-06 AC4 disconnect >5s dành 5-1 (disconnect tracking). Chạy standalone vẫn cần `DATABASE_URL` (ENV1).

**Ranh giới giữ được:** replay CHỈ server (I1), SQL CHỈ repo (I3), client gửi tọa độ 0-based KHÔNG gửi chuỗi notation, KHÔNG tin `playerId` client, append-only do DB trigger.

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/server/repo/moves.ts` | Mới | `commitMove` validate + append + optimistic concurrency |
| `src/server/ws/protocol.ts` | Sửa | `move` client + `move`/`game_over`/`MOVE_*` server |
| `src/server/ws/gateway.ts` | Sửa | xử lý `move`, broadcast, map lỗi tiếng Việt |
| `tests/unit/moves.test.ts` | Mới | 10 test — parser + MoveError |
| `tests/integration/moves.test.ts` | Mới | 13 test — AC2–AC5 PGlite |
| `tests/integration/ws-move.test.ts` | Mới | 4 test E2E — AC1/AC3/AC4 |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D6: repo commitMove là nguồn quyết định, replay server, UPDATE ... WHERE move_count optimistic, broadcast move nhẹ + game_over, tọa độ 0-based, KHÔNG tự thêm player, KHÔNG rate limit (4-6). |
| 2026-11-28 | Triển khai xong. 6/6 AC PASS, 27 test mới (702 tổng), verify/build exit 0. Debug: NaN JSON, sai lượt Đen/Trắng, seed 5-in-row notation. |

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/server/repo/moves.ts` | Mới | `commitMove` validate + append + optimistic concurrency |
| `src/server/ws/protocol.ts` | Sửa | `move` client + `move`/`game_over`/`MOVE_*` server |
| `src/server/ws/gateway.ts` | Sửa | xử lý `move`, broadcast |
| `tests/unit/moves.test.ts` | Mới | reason mapping, parse |
| `tests/integration/moves.test.ts` | Mới | AC2–AC5 PGlite |
| `tests/integration/ws-move.test.ts` | Mới | AC1/AC3 E2E |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D6: repo commitMove là nguồn quyết định, replay server, UPDATE ... WHERE move_count optimistic, broadcast move nhẹ + game_over, tọa độ 0-based, KHÔNG tự thêm player, KHÔNG rate limit (4-6). |
