---
story_key: '5-2'
epic_key: 'E5'
title: 'Đối thủ mất kết nối > 60s → "Nhận thắng" / "Tiếp tục chờ" (F-08)'
status: review
created: '2026-11-28'
priority: 'P0'
sprint: 'S5'
depends_on: ['5-1']
blocks: ['5-3']
ac_verified: '6/6'
test_count: 21
---

# Story: Đối thủ mất kết nối

**Status:** review

## Yêu cầu

- F-08 AC1: đối thủ rớt > 60s ⇒ hiện thông báo + 2 nút "Nhận thắng" / "Tiếp tục chờ".
- F-08 AC2: chọn "Nhận thắng" ⇒ ván kết thúc thắng cho người còn lại, ghi lịch sử.
- F-08 AC3: chọn "Tiếp tục chờ" ⇒ đối thủ quay lại thì ván tiếp tục bình thường.
- F-08 AC4: đối thủ không quay lại sau 10 phút ⇒ tự động xử thắng.

## Quyết định

### D1 — Cột `disconnected_player` (migration 006)

`games` đã có `disconnected_at` từ 001, nhưng **không biết ai** rớt ⇒ không xác
định được người thắng khi sweep sau restart (registry RAM đã mất). Thêm:

```sql
ALTER TABLE games ADD COLUMN disconnected_player uuid
  REFERENCES players(id) ON DELETE SET NULL;
```

`disconnected_at` + `disconnected_player` phải cùng NULL hoặc cùng có giá trị —
ràng buộc bằng CHECK để tránh trạng thái nửa vời.

### D2 — Server ghi nhận disconnect/join lại

- `socket.on('close')` khi đang ở phòng `playing` ⇒ `markDisconnected(gameId, playerId)`.
- `join` thành công ⇒ `clearDisconnected(gameId, playerId)` nếu chính player đó
  đang bị đánh dấu (đối thủ join lại không xoá dấu của người khác).
- Không đánh dấu ván AI (`is_ai=true`) — AI không có socket, "rớt" là vô nghĩa.

### D3 — Grace 60s kiểm ở SERVER, không tin client

`claimDisconnectWin(gameId, claimerId)` chỉ thành công khi:
- ván `status='playing'`,
- `disconnected_player` = người kia (không phải claimer),
- `disconnected_at <= now() - 60s`.

Client chỉ hiện nút sau 60s (UX), server vẫn là nơi quyết định (NFR-S1). Nếu
đối thủ đã quay lại, `disconnected_at` đã NULL ⇒ claim bị từ chối.

### D4 — Sweep 10 phút chạy định kỳ trong gateway

`sweepAbandonedGames(db, now)` — ván `playing` có `disconnected_at < now - 10min`
⇒ xử thắng cho người còn lại, `end_reason='disconnect'`. Gateway chạy
`setInterval` mỗi 60s (`sweepIntervalMs` injectable), `unref()` để không giữ
process sống, clear trong `close()`.

### D5 — Protocol

- Server → client: `peer_disconnected { graceMs }` khi đối thủ rớt.
- Client → server: `claim_win` (không tham số — server tự suy từ registry).
- Server → client: `game_over` với `reason: 'disconnect'` (đã có sẵn shape).

### D6 — Client: đếm ngược, hai nút, không chặn bàn

Sau `peer_disconnected`, hẹn `graceMs` (60s) rồi hiện banner 2 nút. Chọn
"Nhận thắng" ⇒ gửi `claim_win`, chờ `game_over`. Chọn "Tiếp tục chờ" ⇒ ẩn
banner, bật lại khi có `peer_disconnected` mới. Nếu đối thủ quay lại ⇒
`peer_joined` xoá banner + timer.

## Acceptance Criteria

- AC1: E2E — B rớt, A nhận `peer_disconnected` với `graceMs=60000`.
- AC2: E2E — sau 60s (disconnected_at lùi giờ trong DB), A gửi `claim_win` ⇒ `game_over` winner=A, DB `status` đúng màu + `end_reason='disconnect'`.
- AC3: E2E — A gửi `claim_win` khi đối thủ đã join lại ⇒ `error` (không đổi DB); ván tiếp tục đi được.
- AC4: unit — `sweepAbandonedGames` xử thắng khi > 10 phút, KHÔNG đụng ván < 10 phút, KHÔNG đụng ván AI.
- AC5: E2E — A gửi `claim_win` khi chưa đủ 60s ⇒ `error CLAIM_TOO_EARLY`.
- AC6: verify + build exit 0.

## Tasks

- [ ] Task 1 — migration 006 + `repo/disconnects.ts` + unit.
- [ ] Task 2 — protocol `claim_win`/`peer_disconnected`, gateway hook close/join/sweep.
- [ ] Task 3 — client banner + đếm ngược + 2 nút.
- [ ] Task 4 — E2E + verify + artifact.

## Dev Agent Record

### Implementation Plan

1. Migration `006_disconnected_player.sql` — cột `disconnected_player` + CHECK cặp `(disconnected_at, disconnected_player)` cùng NULL/cùng có; dùng lại `idx_games_disconnected` của 002.
2. `repo/disconnects.ts` — `markDisconnected` (bỏ qua ván AI/đã kết thúc/người ngoài ván, không ghi đè), `clearDisconnected` (chỉ xoá dấu của chính mình), `claimDisconnectWin` (grace 60s + không phải người đang rớt), `sweepAbandonedGames` (10 phút, idempotent), `getDisconnectState`.
3. Protocol: `claim_win` (client), `peer_disconnected { graceMs }` (server), `CLAIM_TOO_EARLY`/`CLAIM_REJECTED`.
4. Gateway: `markDisconnected` + `notifyPeerDisconnected` trong `socket.on('close')`; `clearDisconnected` + `peer_joined` trong `join`; handler `claim_win`; `setInterval` sweep 60s (`unref`, clear trong `close()`); deps injectable `disconnectGraceMs`/`sweepIntervalMs`/`disconnectAbandonMs`.
5. Client `LiveRoom`: state `peerGone`/`claimable` + timer grace, banner 2 nút, ẩn khi `peer_joined` với `count >= 2`, `noticeFor` cho 2 mã lỗi mới.
6. Test: integration repo 17 + E2E WS 4.

### Debug Log

**1. `claimDisconnectWin` trả `too_early` khi chính người đang rớt claim.**

Nhánh phân loại lý do chỉ kiểm `disconnected_player === null`. Người đang rớt claim thì `disconnected_player` là chính họ (không null) ⇒ rơi vào `too_early`, sai nghĩa. Thêm nhánh `disconnected_player === claimerId ⇒ opponent_present`.

**2. `migrate` test hard-code số migration ở 3 chỗ.**

Thêm `'006_disconnected_player'` vào danh sách applied, `toHaveLength(5→6)`, và `schema_migrations count 5→6`.

**3. CHECK cặp disconnect bắt lỗi khi test seed.**

`UPDATE games SET disconnected_at = now()` không set player ⇒ `games_disconnect_pair_consistent` chặn. Đây là hành vi ĐÚNG — test có case riêng xác nhận.

### Completion Notes

**AC1 — PASS.** E2E: B đóng socket ⇒ A nhận `peer_disconnected` với `graceMs` injectable (120ms trong test), DB `disconnected_player = B`.

**AC2 — PASS.** E2E: quá grace ⇒ `claim_win` ⇒ `game_over { winner: 'black', reason: 'disconnect' }`, DB `status='black_win'`, `end_reason='disconnect'`, `ended_at` có.

**AC3 — PASS.** E2E: B join lại ⇒ `peer_joined`, DB `disconnected_player = NULL`, `claim_win` ⇒ `CLAIM_REJECTED`, sau đó A đi H08 thành công (ván tiếp tục).

**AC4 — PASS.** Integration: sweep > 10 phút ⇒ xử thắng đúng màu (B rớt ⇒ A thắng black; A rớt ⇒ B thắng white), `end_reason='disconnect'`; ván < 10 phút không đụng; ván AI không đụng; chạy 2 lần idempotent.

**AC5 — PASS.** E2E: claim ngay sau rớt ⇒ `CLAIM_TOO_EARLY`, DB vẫn `playing`.

**AC6 — PASS.** `pnpm verify` exit 0 — **53 file, 801 test**, coverage `100/100/100/100`. `pnpm build` exit 0.

**Giới hạn:** Grace 60s và sweep 10 phút chỉ verify bằng injectable (chưa chờ thật — ENV1). Sweep trong gateway 1 instance: nếu chạy nhiều instance, mỗi instance đều sweep — `UPDATE ... WHERE status='playing'` làm idempotent nhưng vẫn có thể đua; v1 self-hosted 1 instance nên chấp nhận. Nếu đối thủ rớt rồi quay lại trong < 60s, `peer_disconnected` đã gửi nhưng `peer_joined` sẽ xoá banner ngay — không có claim. Chưa có thông báo cho người bị xử thua khi họ quay lại sau 10 phút (họ thấy snapshot `finished` — chấp nhận v1). Persist/reconcile sau WS restart là 5-3.

**Ranh giới giữ được:** Grace + sweep kiểm ở SERVER (NFR-S1); SQL chỉ repo (I3); sweep `unref` không giữ process; clear interval trong `close()`; không đụng ván AI; không lộ UUID (chỉ winner màu).

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `db/migrations/006_disconnected_player.sql` | Mới | cột + CHECK cặp |
| `src/server/repo/disconnects.ts` | Mới | mark/clear/claim/sweep/getState |
| `src/server/ws/protocol.ts` | Sửa | `claim_win`, `peer_disconnected`, 2 mã lỗi |
| `src/server/ws/gateway.ts` | Sửa | hook close/join, claim handler, sweep interval |
| `src/client/room/LiveRoom.tsx` | Sửa | banner + đếm ngược grace |
| `src/client/room/optimistic-board.ts` | Sửa | notice 2 mã lỗi |
| `tests/integration/disconnects.test.ts` | Mới | 17 test — AC2/AC4/AC5 + repo |
| `tests/integration/ws-disconnect.test.ts` | Mới | 4 test E2E — AC1/AC2/AC3/AC5 |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D6: cột disconnected_player, grace 60s kiểm ở server, sweep 10 phút trong gateway, claim_win từ client, peer_disconnected có graceMs. |
| 2026-11-28 | Triển khai xong. 6/6 AC PASS, 21 test mới (801 tổng), verify/build exit 0. Debug: nhánh `claimer === disconnected_player`, migrate count 6, CHECK cặp disconnect. |

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `db/migrations/006_disconnected_player.sql` | Mới | cột + CHECK + index |
| `src/server/repo/disconnects.ts` | Mới | mark/clear/claim/sweep |
| `src/server/ws/protocol.ts` | Sửa | `claim_win`, `peer_disconnected` |
| `src/server/ws/gateway.ts` | Sửa | hook close/join + sweep interval |
| `src/client/room/LiveRoom.tsx` | Sửa | banner + đếm ngược |
| `tests/unit/disconnects.test.ts` | Mới | AC4 |
| `tests/integration/ws-disconnect.test.ts` | Mới | AC1/AC2/AC3/AC5 |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D6: cột disconnected_player, grace 60s kiểm ở server, sweep 10 phút trong gateway, claim_win từ client, peer_disconnected có graceMs. |
