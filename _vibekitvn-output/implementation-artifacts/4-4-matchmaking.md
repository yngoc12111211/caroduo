---
story_key: '4-4'
epic_key: 'E4'
title: 'Ghép trận: hàng đợi theo win rate ±20%, timeout 15s (F-10)'
status: review
created: '2026-11-28'
priority: 'P0'
sprint: 'S4'
depends_on: ['4-2']
blocks: ['4-5', '5-1']
ac_verified: '6/6'
test_count: 20
---

# Story: Ghép trận

**Status:** review

## Yêu cầu

- F-10 AC1: bấm "Chơi ngay" → ghép < 15s nếu có người phù hợp.
- F-10 AC2: ưu tiên win rate gần (±20%).
- F-10 AC3: chờ > 15s → client hiện "Chơi với AI" / "Tiếp tục chờ" (UI là 4-5; ở đây gửi `match_timeout`).
- F-10 AC4: ghép thành công → cảhai thấy cùng bàn, người đi trước ngẫu nhiên.

## Quyết định

### D1 — Queue nằm TRONG WS gateway (RAM)

`ws` chạy cùng process với connections; queue RAM là đủ cho v1 self-hosted 1 instance. Entry `{playerId, socket, wins, losses, enqueuedAt, ruleSet, boardSize}`. Không Redis (hạ tầng $0–10). Restart gateway ⇒ queue mất, client reconnect (5-1) và join lại — chấp nhận v1.

### D2 — Win rate derived từ DB, KHÔNG lưu cột mới

`playerWins(db, playerId)`:
```
SELECT count(*) FILTER (WHERE status = 'black_win' AND black_player = $1 OR status='white_win' AND white_player=$1) ...
```
Tách wins/losses. Tier = `Math.round(wins / (wins+losses) * 10)` (0..10). Match nếu `|tierA - tierB| <= 2` (tương đương ±20%), ưu tiên chênh nhỏ nhất. Fallback: nếu chờ > 7.5s, nới ngưỡng → bất kỳ (vẫn ghép < 15s).

### D3 — createMatchRoom trong repo: ghi DB atomic-ish

`createMatchRoom(db, {playerA, playerB, ruleSet, boardSize})`:
1. `createRoom(...)` (mã random, status waiting) — trùng code retry 5 lần (3-1).
2. `INSERT games (room_id, black_player, white_player, ..., status='playing', started_at=now())` với black/white chọn ngẫu nhiên (`crypto.randomInt(2)`).
3. `UPDATE rooms SET status='playing'`.
4. Trả `{code, roomId, gameId, blackPlayer, whitePlayer}`.

Nếu step 2/3 fail ⇒ room waiting dư (expireStaleRooms dọn sau 30p) — chấp nhận v1, log lại.

### D4 — Protocol message

Client: `match {ruleSet, boardSize}` / `match_cancel`.
Server: `match_queued {position}`, `matched {code, color}`, `match_timeout {reason}`, `match_cancelled`.
Sau `matched`, gateway gửi `snapshot` cho CẢ 2 (dùng `buildRoomView`) và tự `attach` cả 2 vào room — client không cần join lại.

### D5 — Timeout bằng timer trong gateway

`setTimeout(15_000)` khi enqueue. Khi chạy: nếu vẫn trong queue ⇒ gửi `match_timeout`, remove khỏi queue (client quyết AI/chờ tiếp bằng cách enqueue lại). `match_cancel` clear timer. `close()` clear tất cả timer — không treo shutdown (1-1).

### D6 — Không tự AI ở story này

4-5 sẽ xử lý `match_timeout` bằng UI + AI endpoint. Ở đây CHỈ gửi tín hiệu + room/game thật khi có người.

## Acceptance Criteria

- AC1: 2 client `match` ⇒ cả hai `matched` với cùng `code`, elapsed < 15s.
- AC2: unit `pickOpponent` ưu tiên tier gần nhất trong ±2; chờ > 7.5s nới ngưỡng.
- AC3: 1 client `match`, không ai khác ⇒ sau 15s nhận `match_timeout` (test dùng injectable `timeoutMs=50` để nhanh).
- AC4: black/white random (test với injectable `randomInt=() => 1` ⇒ playerA là white), cảhai snapshot `kind='playing'`, đúng color.
- AC5: win rate derived đúng (seed games thắng/thua, kiểm tier).
- AC6: verify + build exit 0; 4-1..4-3 tests vẫn pass.

## Tasks

- [x] Task 1 — `server/ws/match-queue.ts` pure picker + `server/repo/matches.ts` createMatchRoom + wins.
- [x] Task 2 — protocol + gateway wire match/cancel/timeout.
- [x] Task 3 — test + verify + artifact.

## Dev Agent Record

### Implementation Plan

1. `ws/match-queue.ts` — `tierOf`, `pickOpponent` thuần (±2 tier, widen sau 7.5s), `MatchQueue` RAM.
2. `repo/matches.ts` — `playerStats` đếm wins/losses từ `games`; `createMatchRoom` tạo room+game, random color injectable.
3. Protocol `match`/`match_cancel` ↔ `match_queued`/`matched`/`match_timeout`/`match_cancelled`.
4. Gateway: enqueue + timer 15s (injectable), pair ⇒ createMatchRoom ⇒ `matched` + `snapshot` cho CẢ 2, attach vào registry.
5. Test: unit 10 + integration repo 6 + E2E WS 4 + verify/build.

### Debug Log

**1. Seed game bị CHECK `games_status_time_consistent`.**

Test stats insert `status='black_win'` nhưng thiếu `ended_at` ⇒ constraint fail. Thêm `CASE WHEN status IN ('black_win','white_win','draw') THEN now() ELSE NULL END`.

**2. Random color bị đảo — `playerA` là người match SAU.**

Gateway ban đầu truyền `playerA: playerId` (client kích hoạt ghép, vào queue SAU), `playerB: opponent` (vào trước) ⇒ injectable `randomInt` cho kết quả ngược kỳ vọng. Sửa `playerA = opponent.playerId` (luôn người vào trước), `playerB = playerId`; test `randomInt: () => 1` ⇒ B Đen, A Trắng.

**3. E2E snapshot race khi đợi `matched` xong mới cài listener.**

Gateway gửi `matched` + `snapshot` liên tiếp; test cài `waitFor(snapshot)` SAU khi `await matched` ⇒ lỡ message. Sửa cài både promise TRƯỚC `send(match)`.

**4. `Promise.race` reject lan ra ngoài.**

`waitFor('match_timeout', 120).catch(() => 'ok')` cần thiết để test "cancel không timeout" không fail vì timer reject.

### Completion Notes

**AC1 — PASS.** E2E 2 client: A enqueue trước, B match ⇒ cả hai `matched` cùng code < 15s (đo elapsed), cùng snapshot `kind='playing'`.

**AC2 — PASS.** Unit `pickOpponent`: ưu tiên chênh tier nhỏ nhất (không phải chờ lâu nhất); cùng tier ⇒ người chờ lâu hơn; chênh >2 tier bị từ chối trước 7.5s, nới sau; khác luật/bàn/self không ghép.

**AC3 — PASS.** Injectable `matchTimeoutMs=60` ⇒ 1 client nhận `match_timeout`, enqueue lại được. `match_cancel` ⇒ `match_cancelled`, không timeout (đợi 150ms xác nhận).

**AC4 — PASS.** `createMatchRoom` random color injectable: `randomInt=0` ⇒ A Đen, `=1` ⇒ B Đen. E2E với `randomInt=1`: B (Đen) đi H08 thành công, A (Trắng) đi trước bị `not_your_turn`.

**AC5 — PASS.** `playerStats` derived từ games: seed 5 ván (3 thắng/1 thua/1 hòa cho A) ⇒ `{3,1,1}` đúng, không cột mới.

**AC6 — PASS.** `pnpm verify` exit 0 — **44 file, 742 test**, coverage `100/100/100/100`. `pnpm build` exit 0.

**Giới hạn:** Queue RAM 1 instance — restart gateway mất queue (chấp nhận v1, 5-1 reconnect). Fallback AI là 4-5. Chưa đo p95 thật (AQ1). Retry mã trong `createMatchRoom` dùng lại `createRoom` (3-1).

**Ranh giới giữ được:** SQL chỉ repo (I3), replay server, KHÔNG AI ở story này, timer clear khi close (shutdown 1-1 không treo), KHÔNG tin client gửi color.

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/server/ws/match-queue.ts` | Mới | tier ±20%, widen, MatchQueue RAM |
| `src/server/repo/matches.ts` | Mới | playerStats + createMatchRoom |
| `src/server/ws/protocol.ts` | Sửa | match messages |
| `src/server/ws/gateway.ts` | Sửa | enqueue/timeout/pair/snapshot cả 2 |
| `tests/unit/match-queue.test.ts` | Mới | 10 test — AC2 |
| `tests/integration/matches.test.ts` | Mới | 6 test — AC5 + repo |
| `tests/integration/ws-match.test.ts` | Mới | 4 test E2E — AC1/AC3/AC4 |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D6: queue RAM trong gateway, tier win rate ±20% derived từ games, createMatchRoom ghi DB + random color, protocol match_queued/matched/match_timeout, timeout injectable, KHÔNG AI (4-5). |
| 2026-11-28 | Triển khai xong. 6/6 AC PASS, 20 test mới (742 tổng), verify/build exit 0. Debug: CHECK ended_at, playerA thứ tự ghép, snapshot race, Promise.race reject. |

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/server/ws/match-queue.ts` | Mới | queue RAM + pickOpponent thuần |
| `src/server/repo/matches.ts` | Mới | wins + createMatchRoom |
| `src/server/ws/protocol.ts` | Sửa | match messages |
| `src/server/ws/gateway.ts` | Sửa | wire queue + timeout |
| `tests/unit/match-queue.test.ts` | Mới | AC2 |
| `tests/integration/matches.test.ts` | Mới | AC5 + createMatchRoom |
| `tests/integration/ws-match.test.ts` | Mới | AC1/AC3/AC4 E2E |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D6: queue RAM trong gateway, tier win rate ±20% derived từ games, createMatchRoom ghi DB + random color, protocol match_queued/matched/match_timeout, timeout injectable, KHÔNG AI (4-5). |
