---
story_key: '4-3'
epic_key: 'E4'
title: 'Optimistic UI + reconciliation: quân mờ → xác nhận hoặc rollback'
status: review
created: '2026-11-28'
priority: 'P0'
sprint: 'S4'
depends_on: ['4-2']
blocks: ['5-1']
ac_verified: '6/6'
test_count: 20
---

# Story: Optimistic UI + reconciliation

**Status:** review

## Yêu cầu

- Quân hiện NGAY khi chạm (trước khi server trả `move`), dưới dạng mờ (`rgba`).
- Server xác nhận ⇒ quân mờ biến thành quân thật (state từ server).
- Server từ chối ⇒ quân mờ biến mất + thông báo tiếng Việt.
- Không tin state local làm nguồn sự thật (NFR-S1) — chỉ là lớp phủ tạm.

## Quyết định

### D1 — Pure reducer `optimistic-board.ts`, KHÔNG jsdom

`createOptimisticBoard(serverState)` giữ `{serverState, pending: Position|null, pendingPlayer, notice}`. Các transition thuần: `place(cell)` (chỉ khi chưa có pending, ô trống, chưa ended), `confirm(serverState)` (xóa pending), `reject(code, reason)` (xóa pending + notice). Test thuần trong 1ms, không React.

### D2 — Board nhận prop `pending` + vẽ mờ

Board vẫn vẽ `state.board` (server truth). Nếu có `pending` ⇒ gọi `drawPreview` sau `drawBoard` — đã có sẵn từ story 2-2, KHÔNG vẽ vào board state. `interactive` bị tắt trong lúc pending (chặn double-submit ở UI; server vẫn chắn AC3 4-2).

### D3 — Client room (`LiveRoom`) là nơi nối WS

`src/client/room/LiveRoom.tsx` ('use client') nhận `code` + SSR `RoomView` ban đầu; mở WS `ws(s)://host/ws` với cookie tự động (same-origin, browser gửi httpOnly cookie); gửi `join`, lắng nghe `snapshot/move/game_over/error`; dùng reducer D1 để cập nhật. Không import `core/rules` (I1) — `snapshot.view.state` từ server đã replay.

### D4 — Reconnect KHÔNG làm ở story này

Nếu socket đóng ⇒ hiện banner "Đang kết nối lại…" nhưng KHÔNG tự reconnect/backoff (đó là 5-1). Không gửi move khi chưa có snapshot.

### D5 — Notice tiếng Việt, KHÔNG lộ UUID/code nội bộ

Map `MOVE_REJECTED reason` → câu ngắn: not_your_turn / occupied / out_of_bounds / game_over; `MOVE_CONFLICT` → "Có nước đi khác vừa được ghi, bàn đã đồng bộ lại."; lỗi khác → "Không ghi được nước. Thử lại.".

## Acceptance Criteria

- AC1: chạm ô hợp lệ ⇒ `pending` set NGAY (trước WS round-trip); Board vẽ quân mờ.
- AC2: nhận `move` từ server ⇒ pending cleared, board = state server (ô có quân thật, `moves.length` tăng 1).
- AC3: nhận `error MOVE_REJECTED/MOVE_CONFLICT` ⇒ pending cleared, board KHÔNG đổi, notice đúng tiếng Việt.
- AC4: pending đang tồn ⇒ chạm ô khác bị reducer bỏ (UI disable); server vẫn chắn nếu client lạ.
- AC5: SSR ban đầu (3-3) vẫn render board đúng; LiveRoom chỉ hydrate sau, KHÔNG replay ở client.
- AC6: verify + build exit 0; 4-1/4-2 tests vẫn pass.

## Tasks

- [x] Task 1 — `client/room/optimistic-board.ts` reducer thuần + test.
- [x] Task 2 — `Board.tsx` prop `pending`, `LiveRoom.tsx`, wire `/r/[code]`.
- [x] Task 3 — test + verify + artifact.

## Dev Agent Record

### Implementation Plan

1. `client/room/optimistic-board.ts` — reducer thuần `place`/`confirm`/`reject`/`reset` + `noticeFor` (shared types only, I1).
2. `Board.tsx` — prop `pending`/`pendingPlayer`: vẽ quân mờ qua `drawPreview` có sẵn, `enabled=false` khi pending.
3. `client/room/LiveRoom.tsx` — WS same-origin, gửi `join`, lắng nghe `snapshot/move/peer/error`; `move` ⇒ gửi lại `join` lấy state server (KHÔNG tự dựng state).
4. `/r/[code]/page.tsx` — SSR `findGamePlayers` + verify cookie để suy màu, render `LiveRoom` cho playing; waiting giữ Board tĩnh.
5. Test unit 20 + verify/build.

### Debug Log

**1. I1 chặn import `ServerMessage` từ `server/ws/protocol`.**

Zone `client` chỉ cho import `shared/` + React. Định nghĩa lại type `WireMessage` tối giản ngay trong `LiveRoom.tsx` (chỉ các message client cần) — KHÔNG nới rule ESLint. Đây là lý do đúng: I1 là invariant kiến trúc.

**2. `GameInfo` không có player IDs.**

`findGameForRoom` trả `GameInfo` (không có black/white player). Thêm `findGamePlayers(db, roomId)` SELECT riêng, trả `{black, white}` — tránh lộ UUID ra HTML (page chỉ so sánh rồi gán 'black'/'white'/null).

**3. eslint-disable directive thừa.**

`react-hooks/exhaustive-deps` không cảnh báo dù effect dùng `state` trong closure snapshot — xóa comment disable để lint sạch.

### Completion Notes

**AC1 — PASS.** Reducer `place` set `pending` NGAY, KHÔNG đụng `serverState.board` (unit kiểm `toBe`). Board vẽ quân mờ qua `drawPreview` `rgba`, không ghi vào board state.

**AC2 — PASS.** `move` từ server ⇒ client gửi `join` lại ⇒ `snapshot` với `GameState` đã replay ở server ⇒ `reset` thay hoàn toàn. Unit `confirm`/`reset` kiểm board[7][7]='black', moves.length=1.

**AC3 — PASS.** `error` ⇒ `reject`: pending cleared, board giữ nguyên (`toBe` serverState cũ), `notice` đúng tiếng Việt. 11 case `noticeFor` map hết `MoveErrorCode`.

**AC4 — PASS.** Reducer bỏ chạm thứ 2 khi pending ≠ null; Board `enabled=false` khi pending. Server vẫn chắn double-submit (4-2 AC3).

**AC5 — PASS.** SSR vẫn replay ở server (`buildRoomView`), `LiveRoom` chỉ hydrate sau. `playerColor` suy từ cookie đã ký + `findGamePlayers` — KHÔNG render UUID. Build exit 0.

**AC6 — PASS.** `pnpm verify` exit 0 — **41 file, 722 test**, coverage `100/100/100/100`. `pnpm build` exit 0. Các test 4-1/4-2 vẫn xanh.

**Giới hạn:** Chưa có browser snapshot (ENV2) nên chưa chạm thật trên Chromium; reducer + Board canvas đã test thuần. Reconnect/backoff là 5-1. Chạy `next start` cần `DATABASE_URL` (ENV1).

**Ranh giới giữ được:** I1 client KHÔNG import core/server; replay CHỈ server; pending KHÔNG phải state authority; notice KHÔNG UUID; KHÔNG reconnect v2.

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/client/room/optimistic-board.ts` | Mới | reducer thuần + noticeFor |
| `src/client/board/Board.tsx` | Sửa | prop `pending` → drawPreview, disable khi pending |
| `src/client/room/LiveRoom.tsx` | Mới | WS client + reconcile, type WireMessage local |
| `src/app/r/[code]/page.tsx` | Sửa | SSR + suy màu, render LiveRoom |
| `src/server/repo/room-lookup.ts` | Sửa | `findGamePlayers` SELECT-only |
| `tests/unit/optimistic-board.test.ts` | Mới | 20 test — AC1–AC4 |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D5: reducer thuần, Board vẽ pending qua drawPreview có sẵn, LiveRoom hydrate sau SSR, KHÔNG reconnect (5-1), notice tiếng Việt không UUID. |
| 2026-11-28 | Triển khai xong. 6/6 AC PASS, 20 test mới (722 tổng), verify/build exit 0. Debug: I1 WireMessage, GameInfo thiếu player IDs, lint directive thừa. |

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/client/room/optimistic-board.ts` | Mới | reducer thuần, shared types only |
| `src/client/board/Board.tsx` | Sửa | prop `pending` → drawPreview |
| `src/client/room/LiveRoom.tsx` | Mới | WS client, reconciler |
| `src/app/r/[code]/page.tsx` | Sửa | render LiveRoom cho playing |
| `tests/unit/optimistic-board.test.ts` | Mới | AC1–AC4 |
| `tests/integration/eslint-boundaries.test.mjs` | Giữ nguyên | I1 unverified |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D5: reducer thuần, Board vẽ pending qua drawPreview có sẵn, LiveRoom hydrate sau SSR, KHÔNG reconnect (5-1), notice tiếng Việt không UUID. |
