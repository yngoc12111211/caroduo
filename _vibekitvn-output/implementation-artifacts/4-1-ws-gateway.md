---
story_key: '4-1'
epic_key: 'E4'
title: 'WS gateway: auth cookie, hydrate phòng từ DB (Gap G1)'
status: review
created: '2026-11-28'
priority: 'P0'
sprint: 'S4'
depends_on: ['2-2', '3-2']
blocks: ['4-2', '5-1']
ac_verified: '7/7'
test_count: 37
---

# Story: WS gateway

**Status:** review

## Yêu cầu

- Kết nối WS xác thực được bằng cookie `caroduo_pid` (không tin query/header do client gửi).
- Room không có trong RAM ⇒ đọc DB + replay `move_log` (Gap G1), gửi `snapshot` cho client.
- Giữ `ping`/`pong` từ 1-1 (health check).
- Không xử lý nước đi (4-2), không reconnect backoff (5-1), không matchmaking (4-4).

## Quyết định

### D1 — Auth ở handshake, dùng CHUNG `verifyPlayerId`

Parse cookie từ header `cookie` của HTTP upgrade, verify HMAC bằng `createSessionConfig()`. Không tin `?playerId=`, không tin `x-caroduo-player` do client gửi (middleware Next KHÔNG chạy cho WS server độc lập). Sai ⇒ từ chối upgrade **401** (không phải 1008 sau khi đã mở socket).

### D2 — RAM registry là cache, DB là nguồn sự thật

`RoomRegistry` lưu `Map<roomId, {view, players}>`. Khi client gửi `join {code}`: luôn gọi `buildRoomView(db, code)` (SELECT + replay server) rồi cập nhật cache + subscribers. Mọi client join đều nhận `snapshot` MỚI NHẤT từ DB — không tin state cũ trong RAM (Gap G1 / restart WS không treo ván).

### D3 — Protocol tường minh, mọi message có `type`

Client: `ping`, `join {code}`, `leave`. Server: `pong {ts}`, `snapshot {code, view}`, `peer_joined {count}`, `peer_left {count}`, `error {code, message}`. Discriminated union + parser thuần, test được không cần socket. `join` sai định dạng ⇒ `INVALID_MESSAGE`; mã sai ⇒ `ROOM_NOT_FOUND` — KHÔNG đóng socket (client thử mã khác).

### D4 — Một player chỉ chiếm 1 slot / room; join lại = thay thế socket cũ

`Map<playerId, WebSocket>` trong mỗi room. Socket cũ bị terminate khi cùng ID join lại → tránh duplicate stream sau reconnect (5-1 dùng lại cơ chế này). Không lộ UUID đối thủ trong `peer_joined` — chỉ gửi `count`.

### D5 — Không ghi DB ở 4-1

Gateway CHỈ SELECT (hydrate). Không UPDATE `disconnected_at`, không append `move_log`, không tạo game. Join room waiting KHÔNG tự tạo ván (nhất quán 3-3 AC6).

### D6 — Test được không cần Docker

`createGateway({ db, config, port })` nhận `Db` + `SessionConfig` injection; `main()` wire `getDb()` thật. Test: unit parser/auth/registry + integration PGlite hydrate + E2E WS thật trên port 0 (dùng `ws` client, cookie đã ký).

## Acceptance Criteria

- AC1: handshake KHÔNG cookie / cookie sai chữ ký ⇒ 401; cookie hợp lệ ⇒ 101 + `playerId` nội bộ.
- AC2: `join {code}` phòng có game playing ⇒ `snapshot` với `view.kind='playing'`, board đúng từ `move_log` (H08J08 ⇒ black[7][7], white[7][9]).
- AC3: room không có trong RAM ⇒ vẫn hydrate từ DB. Restart simulation: gateway mới registry rỗng cùng Db ⇒ snapshot vẫn đúng.
- AC4: 2 client join cùng phòng ⇒ mỗi bên nhận `peer_joined`; một bên close ⇒ bên kia nhận `peer_left count=1`. Socket KHÔNG nhận UUID đối thủ.
- AC5: join mã sai ⇒ `error ROOM_NOT_FOUND`, socket vẫn mở, `ping` vẫn trả `pong`.
- AC6: KHÔNG ghi DB: sau join, `rooms`/`games` counts không đổi.
- AC7: verify + build exit 0, ping/pong 1-1 vẫn chạy.

## Tasks

- [x] Task 1 — `server/ws/protocol.ts`, `server/ws/auth.ts`, `server/ws/registry.ts`.
- [x] Task 2 — refactor `gateway.ts` thành `createGateway(deps)` + `main()`.
- [x] Task 3 — test + verify + artifact.

## Dev Agent Record

### Implementation Plan

1. `ws/protocol.ts` — discriminated union + `parseClientMessage`/`sendJson` thuần.
2. `ws/auth.ts` — parse cookie + verify HMAC dùng chung `verifyPlayerId` (3-1), 401 TRƯỚC upgrade.
3. `ws/registry.ts` — Map<code, {view, players}>, 1 slot/player, KHÔNG phải state authority.
4. Refactor `gateway.ts`: `createGateway(deps)` inject Db/config/port + `main()` wire `getDb()`.
5. Test: unit 27 + E2E WS thật 10 (PGlite) + verify/build.

### Debug Log

**1. E2E join không nhận snapshot — code phòng sai.**

Helper `makeRoom` dùng `codeGenerator: () => ++seq % 1_000_000` ⇒ phòng đầu có mã `000001`, nhưng test join `123456` ⇒ `ROOM_NOT_FOUND`. Sửa generator trả cố định `123_456` (mỗi test freshDb nên không conflict). Bài học: khi test WS join, phải kiểm code trong DB khớp code gửi lên — lỗi `ROOM_NOT_FOUND` dễ nhầm với lỗi hydrate.

**2. Unit registry kỳ vọng registry gọi `terminate()`.**

Thiết kế D4: registry CHỈ trả `previous` socket, gateway gọi `replaced?.terminate()`. Test sửa để kiểm `replaced === oldSocket` thay vì spy terminate.

**3. `viewFor(room status='playing', game=null)` trả `waiting`, KHÔNG phải playing.**

View union ưu tiên có game ⇒ playing. Test "view được hydrate lại" đổi sang `status='expired'` để có kind khác waiting.

**4. Protocol cho phép field lạ (`playerId` từ client).**

Parser CHỈ đọc `type`/`code` và bỏ field lạ — đúng bảo mật (KHÔNG tin client). Có test riêng xác nhận `playerId` bị bỏ. Case invalid list bỏ dòng đó.

### Completion Notes

**AC1 — PASS.** E2E: không cookie / cookie chữ ký sai ⇒ handshake reject (ws client `error`); cookie hợp lệ ⇒ 101 + ping/pong. Unit 7 case auth: KHÔNG tin `x-caroduo-player`, KHÔNG tin UUID lạ, verify HMAC dùng chung 3-1.

**AC2 — PASS.** PGlite room + game `H08J08` ⇒ `snapshot.view.kind='playing'`, `board[7][7]='black'`, `board[7][9]='white'`, `moves=2`.

**AC3 — PASS.** Test registry rỗng trước join ⇒ vẫn hydrate. Simulate restart: `gateway.close()` rồi tạo gateway mới registry rỗng cùng Db ⇒ snapshot vẫn đúng (Gap G1 solved). DB là nguồn sự thật, RAM chỉ cache subscribers.

**AC4 — PASS.** 2 client join ⇒ `peer_joined count=1` rồi `count=2` cho cả hai; đóng A ⇒ B nhận `peer_left count=1`. Payload peer CHỈ có `{type, count}` — unit + E2E kiểm KHÔNG chứa UUID.

**AC5 — PASS.** Mã sai ⇒ `error ROOM_NOT_FOUND`, socket vẫn mở, ping vẫn trả pong. JSON hỏng ⇒ `INVALID_JSON`; payload sai ⇒ `INVALID_MESSAGE`.

**AC6 — PASS.** Sau join, `rooms` / `games` count không đổi. Gateway SELECT-only, không tạo game (nhất quán 3-3 AC6).

**AC7 — PASS.** `pnpm verify` exit 0 — **37 file, 675 test**, coverage `100/100/100/100`. `pnpm build` exit 0, compile ra `dist/server/ws/{auth,gateway,protocol,registry}.js`. Ping/pong 1-1 vẫn chạy.

**Giới hạn:** Chạy `node dist/server/ws/gateway.js` trực tiếp cần `DATABASE_URL` (ENV1 Docker chưa cài) — không verify được. Logic đã phủ E2E với Db inject. Latency p95 < 200ms (NFR-P3) chưa đo — cần CX22 + browser (AQ1/AQ2).

**Ranh giới giữ được:** I1 replay CHỈ server; I3 SQL chỉ repo; auth cookie KHÔNG localStorage; KHÔNG ghi DB; KHÔNG xử lý move (4-2), reconnect (5-1), matchmaking (4-4).

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/server/ws/protocol.ts` | Mới | union + parser thuần |
| `src/server/ws/auth.ts` | Mới | cookie HMAC handshake, 401 trước upgrade |
| `src/server/ws/registry.ts` | Mới | RAM cache, 1 slot/player |
| `src/server/ws/gateway.ts` | Sửa | `createGateway(deps)` + join/snapshot/peer |
| `tests/unit/ws-protocol.test.ts` | Mới | 15 test |
| `tests/unit/ws-auth.test.ts` | Mới | 7 test — AC1 |
| `tests/unit/ws-registry.test.ts` | Mới | 5 test — AC4 |
| `tests/integration/ws-gateway.test.ts` | Mới | 10 test E2E WS + PGlite |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D6: auth cookie HMAC ở handshake 401, RAM cache + DB truth (Gap G1), protocol discriminated union, 1 slot/player, SELECT-only, injectable createGateway. |
| 2026-11-28 | Triển khai xong. 7/7 AC PASS, 37 test mới (675 tổng), verify/build exit 0. Debug: code phòng trong test, registry terminate, viewFor playing cần game, field lạ được phép. ENV1 chặn chạy standalone. |
