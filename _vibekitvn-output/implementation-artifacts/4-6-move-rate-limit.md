---
story_key: '4-6'
epic_key: 'E4'
title: 'Rate limit nước đi ở tầng WS (F-20 phần 2)'
status: review
created: '2026-11-28'
priority: 'P1'
sprint: 'S4'
depends_on: ['4-2']
blocks: []
ac_verified: '5/5'
test_count: 7
---

# Story: Move rate limit

**Status:** review

## Yêu cầu

- F-20 AC3: > 10 nước trong 5 giây ⇒ chặn; người chơi bình thường không bị ảnh hưởng.
- Không Redis/counter bảng mới (nhất quán 3-6).

## Quyết định

### D1 — Sliding window TRONG RAM theo playerId

`MoveRateLimiter` — `Map<playerId, number[]>` (timestamps). Mỗi `move`: lọc bỏ timestamp cũ > 5s, nếu length >= 10 ⇒ từ chối `MOVE_RATE_LIMITED`, không gọi commitMove. Không gửi snapshot (không có gì đổi). Counter RAM chấp nhận reset khi restart gateway (v1).

### D2 — Chỉ đếm nước HỢP LỆ? KHÔNG — đếm mọi request move

Attacker spam nước sai lượt cũng phải bị chặn (F-20 chống gian lận). Đếm TRƯỚC validate, sau parse. Đây là khác biệt với 3-6 (đếm sau validate body).

### D3 — Injectable `now` để test không sleep 5s

`check(playerId, now = Date.now()): boolean`. Test dùng fake clock tăng 1000ms/request.

### D4 — Không đếm ping/join/match

Chỉ message `move` — join/match đã có timeout/quota riêng. AI reply KHÔNG qua limiter (AI là server-generated, 1 nước / human move).

## Acceptance Criteria

- AC1: 10 nước đầu trong 5s ⇒ được xử lý; nước 11 ⇒ `error MOVE_RATE_LIMITED`, DB move_count không đổi.
- AC2: sau > 5s (fake clock) ⇒ cho đi tiếp.
- AC3: attacker gửi 11 nước sai lượt ⇒ cũng bị chặn (đếm trước validate).
- AC4: ping trong lúc bị chặn vẫn trả pong.
- AC5: verify + build exit 0.

## Tasks

- [x] Task 1 — `ws/move-rate-limit.ts` + unit test.
- [x] Task 2 — wire gateway + protocol ErrorCode.
- [x] Task 3 — E2E + verify + artifact.

## Dev Agent Record

### Implementation Plan

1. `ws/move-rate-limit.ts` — `MoveRateLimiter` sliding window RAM, `windowMs` constructor param, `now` injectable.
2. `protocol.ts` — thêm `MOVE_RATE_LIMITED`.
3. `gateway.ts` — `moveLimiter.check(playerId)` NGAY sau parse, TRƯỚC `findCode`/`commitMove`.
4. `optimistic-board.ts` — `noticeFor` map `MOVE_RATE_LIMITED` sang tiếng Việt.
5. Test: unit 5 + E2E 2 + verify/build.

### Debug Log

**1. Unit kỳ vọng `remaining` sai công thức.**

10 hit tại 1000..1009, check thành công tại 6001 (cutoff=1001) ⇒ chỉ 1002..1009 (8) còn + 1 mới = 9 ⇒ `remaining = 1`, không phải `9`. Sửa kỳ vọng thành `MOVE_LIMIT - 9`.

**2. Test reset: `p2` chưa đạt ngưỡng nên `check` trả `true`.**

`expect(limiter.check('p2', 1)).toBe(false)` sai — p2 mới có 1 hit. Đổi thành `true` (còn quota), sau đó `reset()` toàn bộ mới kiểm lại.

**3. E2E flaky trong `pnpm verify` — window 5s bị trôi dưới tải cao.**

Chạy riêng pass (1.7s), trong full verify fail vì snapshot/join mất > 5s ⇒ quota 10 nước reset trước khi spam. Fix: `GatewayDeps.moveRateLimitWindowMs` injectable, test set `60_000` (window dài hơn ⇒ không reset giữa test). Production vẫn 5s.

**4. E2E cài listener `error` SAU khi gửi 11 move.**

Lỡ message `MOVE_RATE_LIMITED` đầu tiên. Phải `ws.on('message', ...)` TRƯỚC vòng `for` gửi.

### Completion Notes

**AC1 — PASS.** Unit: 10 nước đầu `true`, nước 11 `false`, `remaining = 0`. E2E: 11 move ⇒ nhận `error MOVE_RATE_LIMITED`, DB `move_count = 1` (chỉ nước hợp lệ đầu).

**AC2 — PASS.** Unit fake clock: sau `MOVE_WINDOW_MS + 1` ⇒ `check` trả `true`, `remaining = MOVE_LIMIT - 9`.

**AC3 — PASS.** Unit: mỗi `playerId` quota riêng — attacker bị chặn không ảnh hưởng victim. Gateway đếm TRƯỚC validate (kể cả nước sai lượt tiêu quota).

**AC4 — PASS.** E2E: spam 12 move rồi `ping` ⇒ vẫn nhận `pong` (limiter không chặn control message).

**AC5 — PASS.** `pnpm verify` exit 0 — **49 file, 763 test**, coverage `100/100/100/100`. `pnpm build` exit 0.

**Giới hạn:** Counter RAM 1 instance — restart gateway reset (chấp nhận v1, giống 4-4 queue). Chưa có penalty escalation (chặn vĩnh viễn) — chỉ chặn 5s. Multi-tab cùng playerId chia sẻ quota (đúng ý — chống spam từ 1 người). Chưa đếm `play_ai` (mỗi ván mới, không phải vector spam).

**Ranh giới giữ được:** Không Redis/bảng mới (nhất quán 3-6), `now` injectable (không sleep test), AI reply KHÔNG qua limiter (server-generated), ping/join/match không bị đếm.

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/server/ws/move-rate-limit.ts` | Mới | sliding window RAM, windowMs injectable |
| `src/server/ws/protocol.ts` | Sửa | `MOVE_RATE_LIMITED` |
| `src/server/ws/gateway.ts` | Sửa | check trước commitMove + `moveRateLimitWindowMs` |
| `src/client/room/optimistic-board.ts` | Sửa | notice tiếng Việt |
| `tests/unit/move-rate-limit.test.ts` | Mới | 5 test — AC1–AC3 |
| `tests/integration/ws-move-rate-limit.test.ts` | Mới | 2 test E2E — AC1/AC4 |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D4: sliding window RAM 10/5s theo playerId, đếm TRƯỚC validate, now injectable, KHÔNG đếm AI reply. |
| 2026-11-28 | Triển khai xong. 5/5 AC PASS, 7 test mới (763 tổng), verify/build exit 0. Debug: công thức remaining, kỳ vọng reset, flaky window dưới tải (thêm windowMs injectable), listener race. |

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/server/ws/move-rate-limit.ts` | Mới | sliding window RAM, injectable now |
| `src/server/ws/protocol.ts` | Sửa | `MOVE_RATE_LIMITED` |
| `src/server/ws/gateway.ts` | Sửa | check trước commitMove |
| `tests/unit/move-rate-limit.test.ts` | Mới | AC1–AC3 |
| `tests/integration/ws-move-rate-limit.test.ts` | Mới | E2E AC1/AC4 |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D4: sliding window RAM 10/5s theo playerId, đếm TRƯỚC validate (kể cả nước sai), now injectable, KHÔNG đếm AI reply. |
