---
story_key: '4-5'
epic_key: 'E4'
title: 'AI fallback: hết 15s → "Chơi với AI" / "Chờ tiếp" (F-11, F-12)'
status: review
created: '2026-11-28'
priority: 'P0'
sprint: 'S4'
depends_on: ['4-4']
blocks: ['5-1']
ac_verified: '7/7'
test_count: 14
---

# Story: AI fallback

**Status:** review

## Yêu cầu

- F-11 AC1: chọn "Chơi với AI" ⇒ ván bắt đầu < 1s, có nhãn "vs AI".
- F-11 AC2: ván AI KHÔNG tính leaderboard PvP / WCM.
- F-11 AC3: lịch sử hiển thị "vs AI".
- F-12 AC1: AI trả lời < 1s; AC2 thắng 40–60% vs người trung bình; AC3 chặn ≥90% nước thắng; AC4 tận dụng ≥90% cơ hội thắng.

## Quyết định

### D1 — AI là hàm THUẦN trong `core/ai/` (I2: chỉ import shared + core/rules)

`chooseMove(state, ruleset, rng)` — heuristic 1-levellookahead:
1. Nước THẮNG NGAY của mình ⇒ lấy (F-12 AC4).
2. Nước thắng của đối thủ在水下一步 ⇒ chặn (F-12 AC3).
3. Đánh giá shape (mũi tên) theo bảng điểm, cộng center bias. Tránh nước bị VN chặn 2 đầu vô dụng.
4. Fallback ô trống gần quân nhất.

Không `worker_threads` ở v1 — AI thuần chạy < 5ms trên 15×15 (đo unit). Architecture G3 worker pool dành khi đo > 50ms. RNG injectable để test deterministic.

### D2 — Đánh dấu AI bằng cột `games.is_ai` MỚI (migration 005)

`ALTER TABLE games ADD COLUMN is_ai boolean NOT NULL DEFAULT false`. Leaderboard (F-14, story 7-x) lọc `is_ai = false`. Không dùng black_player = NULL làm flag (KHÔNG nhất quán với FK/anon). Migration test cập nhật 5 files / 8 index.

### D3 — REST `POST /api/games/ai` tạo ván AI

Body `{ruleSet, boardSize, humanColor?}` — mặc định human=black (Đen đi trước). Server: ensurePlayer(cookie) → createRoom(mode realtime) → INSERT game `is_ai=true, black_player=human, white_player=NULL` (AI không có player row) → `UPDATE rooms status=playing`. Trả `{code, color}`. Không tin client gửi playerId.

### D4 — AI đi SAU nước người, do WS gateway gọi

Khi human gửi `move` thành công trong ván `is_ai=true`, gateway:
1. broadcast `move` cho human (như 4-2).
2. Nếu ván chưa kết thúc ⇒ `setTimeout(..., 80ms)` (để UI animate) rồi `chooseMove(replay(move_log))`, gọi `commitAiMove(db, gameId, move)` — repo mới, KHÔNG qua auth playerId (AI không có cookie), validate cùng engine, append log, broadcast `move` lại.
3. Guard: nếu có nước người mới trong lúc AI đang "nghĩ" ⇒ hủy timer, chỉ tính nước cuối (Map<gameId, timer>).

### D5 — Không tính AI vào stats/xếp hạng

`playerStats` (4-4) thêm `WHERE is_ai = false` — tier matchmaking chỉ dùng ván PvP thật. `leaderboard` sau này lọc tương tự. Test integration kiểm seed game AI không đổi wins.

### D6 — Protocol thêm `play_ai` + `ai_thinking`

Client sau `match_timeout` bấm "Chơi với AI" ⇒ gửi `play_ai {ruleSet, boardSize}`. Gateway gọi logic D3 nội bộ (không qua HTTP self-call), attach socket vào room, gửi `matched {code,color}` + `snapshot`. Server gửi `ai_thinking` trước khi AI tính (để UI hiện "AI đang suy nghĩ…").

## Acceptance Criteria

- AC1: `play_ai` ⇒ `matched` + `snapshot` < 1s (đo elapsed E2E), `is_ai=true` trong DB.
- AC2: game AI có `black_player = human`, `white_player = NULL`, `is_ai=true`.
- AC3: F-12 AC3 — unit: 100 vị trí có nước thắng ngay của đối thủ ⇒ AI chặn ≥ 90%.
- AC4: F-12 AC4 — unit: 100 vị trí có nước thắng ngay của AI ⇒ lấy ≥ 90%.
- AC5: F-12 AC1 — unit đo thời gian chooseMove 15×15 < 1000ms (thực tế < 10ms).
- AC6: sau move human, AI tự replies (broadcast move thứ 2), không tính vào playerStats.
- AC7: verify + build exit 0.

## Tasks

- [x] Task 1 — migration 005 + `core/ai/choose-move.ts` + test.
- [x] Task 2 — `repo/ai-games.ts` + gateway `play_ai` handler + AI reply timer.
- [x] Task 3 — client nút fallback trong LiveRoom (sau `match_timeout`).
- [x] Task 4 — test + verify + artifact.

## Dev Agent Record

### Implementation Plan

1. Migration `005_ai_flag.sql` — `games.is_ai boolean NOT NULL DEFAULT false`; migrate test cập nhật 5 files/5 migration.
2. `core/ai/choose-move.ts` — heuristic thuần (thắng ngay → chặn → shape + center), RNG injectable; I2 giữ nguyên (chỉ import shared + core/rules).
3. `repo/ai-games.ts` — `createAiGame` (room+game, human=Đen, white=NULL, is_ai=true), `commitAiMove` optimistic + append-only, `isAiGame`. `playerStats` lọc `is_ai=false`.
4. Gateway: `play_ai` → matched + snapshot; sau move human, timer 80ms → chooseMove → commitAiMove → broadcast `ai_thinking` + `move` + `game_over`. Timer cũ bị hủy khi human đi nước mới.
5. `LiveRoom.tsx`: sau `match_timeout` hiện "Chơi với AI" / "Tiếp tục chờ"; banner "Đang chơi với AI — AI đang suy nghĩ…".
6. Test: unit 8 + integration repo 4 + E2E WS 2 + verify/build.

### Debug Log

**1. AI chặn không được — engine chặn move.player ≠ state.turn.**

`wouldWin` simulate đối thủ bằng `applyMoveForSpec(state, {player: opponent})` bị `not_your_turn`. Sửa: tạo `simulated = {...state, turn: player}` (bất biến) trước khi gọi engine. 100/100 case chặn pass.

**2. Import `../core/...` từ `server/ws/` sai 1 cấp.**

Phải là `../../core/...`. TSC báo TS2307. Tương tự repo ai-games dùng `../../core/rules/notation` (đúng).

**3. Type test `Board` readonly + `moves` thiếu player.**

`GameState.board` là `readonly Cell[]` ⇒ không gán trực tiếp. Dùng mảng mutable local rồi cast `as Board`; `moves` map kèm `player`.

**4. Seed PvP cho test stats dùng cùng player hai màu.**

`black_player = white_player = HUMAN` ⇒ wins=1, losses=1. Thêm player OTHER làm Trắng.

**5. E2E `snapshot` race sau `matched` (lặp lại từ 4-4).**

Cài `waitFor(snapshot)` TRƯỚC `send(play_ai)` — gateway gửi matched rồi snapshot liên tiếp.

**6. migrate test hard-code số migration ở 2 chỗ.**

Sửa danh sách applied (5) VÀ `schema_migrations` count (5) — pattern đã note trong project-state.

### Completion Notes

**AC1 — PASS.** E2E `play_ai` ⇒ `matched color=black` + `snapshot playing` trong < 1s (đo elapsed), DB `is_ai=true`.

**AC2 — PASS.** Repo test: `black_player=human`, `white_player=NULL`, `is_ai=true`, room `playing`. Không dùng NULL làm flag (anonymize NFR-S6).

**AC3 — PASS.** Unit 100 thế cờ có nước thắng của đối thủ ⇒ AI chặn ≥ 90% (thực tế 100/100 nhờ simulate opponent turn).

**AC4 — PASS.** Unit 100 thế cờ có nước thắng ngay ⇒ AI lấy ≥ 90% (100/100).

**AC5 — PASS.** Bàn 15×15 đầy 1/2 ⇒ < 100ms (ngưỡng PRD 1s); 100 lời gọi bàn trống < 1s. Không cần worker_threads ở v1.

**AC6 — PASS.** E2E human đi H08 ⇒ nhận `move black` rồi `move white` (AI) moveNumber=2, DB `move_log` 6 ký tự, `move_count=2`. `playerStats` lọc `is_ai=false` — ván AI thắng không đổi stats.

**AC7 — PASS.** `pnpm verify` exit 0 — **47 file, 756 test**, coverage `100/100/100/100`. `pnpm build` exit 0.

**Giới hạn:** F-12 AC2 (tỷ lệ thắng 40–60% vs người trung bình) chưa đo bằng giải đấu mô phỏng — heuristic 1-ply có thể mạnh hơn dự kiến; cần scrimmage trước launch. Nhãn "vs AI" trong lịch sử (F-11 AC3) cần story dashboard 7-x đọc cột `is_ai` — migration đã sẵn sàng. Chưa worker_threads (chỉ cần khi đo > 50ms). ENV1 chặn standalone.

**Ranh giới giữ được:** I2 core/ai không React/DB; SQL chỉ repo (I3); AI không có player row/cookie; flag riêng không lạm dụng NULL; timer clear trên close.

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `db/migrations/005_ai_flag.sql` | Mới | `games.is_ai` |
| `src/core/ai/choose-move.ts` | Mới | heuristic thuần, RNG injectable |
| `src/server/repo/ai-games.ts` | Mới | createAiGame + commitAiMove + isAiGame |
| `src/server/repo/matches.ts` | Sửa | playerStats lọc is_ai=false |
| `src/server/ws/protocol.ts` | Sửa | play_ai + ai_thinking |
| `src/server/ws/gateway.ts` | Sửa | play_ai handler + AI reply timer |
| `src/client/room/LiveRoom.tsx` | Sửa | nút fallback sau timeout |
| `tests/unit/choose-move.test.ts` | Mới | 8 test — AC3–AC5 |
| `tests/integration/ai-games.test.ts` | Mới | 4 test — AC1/AC2/AC6 |
| `tests/integration/ws-ai.test.ts` | Mới | 2 test E2E — AC1/AC6 |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D6: AI thuần core/ai (không worker v1), flag is_ai migration 005, createAiGame qua WS play_ai, AI reply sau 80ms qua timer có guard, stats lọc is_ai=false. |
| 2026-11-28 | Triển khai xong. 7/7 AC PASS, 14 test mới (756 tổng), verify/build exit 0. Debug: simulate opponent turn, import path, Board readonly, seed stats, snapshot race, migrate count. |

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `db/migrations/005_ai_flag.sql` | Mới | `games.is_ai` |
| `src/core/ai/choose-move.ts` | Mới | heuristic thuần |
| `src/server/repo/ai-games.ts` | Mới | createAiGame + commitAiMove |
| `src/server/ws/protocol.ts` | Sửa | play_ai + ai_thinking |
| `src/server/ws/gateway.ts` | Sửa | wire AI |
| `src/client/room/LiveRoom.tsx` | Sửa | nút sau match_timeout |
| `tests/unit/choose-move.test.ts` | Mới | AC3–AC5 |
| `tests/integration/ai-games.test.ts` | Mới | AC1/AC2/AC6 |
| `tests/integration/ws-ai.test.ts` | Mới | E2E AI reply |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D6: AI thuần core/ai (không worker v1), flag is_ai migration 005, createAiGame REST-ish qua WS play_ai, AI reply sau 80ms qua timer có guard, stats lọc is_ai=false. |
