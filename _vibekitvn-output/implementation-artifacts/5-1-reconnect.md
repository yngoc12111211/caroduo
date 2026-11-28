---
story_key: '5-1'
epic_key: 'E5'
title: 'Reconnect exponential backoff + full resync từ server (F-07, NFR-P7)'
status: review
created: '2026-11-28'
priority: 'P0'
sprint: 'S5'
depends_on: ['4-2']
blocks: ['5-2']
ac_verified: '6/6'
test_count: 17
---

# Story: Reconnect + resync

**Status:** review

## Yêu cầu

- F-07: mạng rớt rồi có lại ⇒ tự vào lại phòng, không mất trạng thái.
- NFR-P7: reconnect hoàn tất **< 3s** kể từ khi mạng có lại.
- NFR-S1: state lấy TỪ SERVER, không tin bản local.
- "Phát lại nước bị lỡ" = snapshot mới nhất từ DB, KHÔNG tự replay ở client (I1).

## Quyết định

### D1 — Backoff thuần, tách khỏi React

`src/client/room/reconnect.ts` chứa:
- `backoffDelay(attempt, random?, options?)` — exponential + full-jitter.
- `MAX_RECONNECT_ATTEMPTS`.
- `connectionReducer` — máy trạng thái thuần: `connecting | online | reconnecting | offline`.

Không `setTimeout` trong hàm thuần ⇒ test 1ms, không jsdom.

### D2 — Tham số backoff để đạt NFR-P7 < 3s

`base = 250ms`, `max = 4000ms`, jitter ±50% (full jitter: `d/2 + random*d/2`).
Lũy tiến: 250 → 500 → 1000 → 2000 → 4000 (chặn). Tổng 3 lần đầu = 1750ms ⇒
mạng có lại sau ≤ 3s gần như chắc chắn đã vào lại (attempt 3). `max` chặn để
không bỏ rơi người chơi lâu.

### D3 — Fast path: `online` event + tab focus

Ngoài timer, `window.addEventListener('online')` và `visibilitychange`
(visible) gọi `reconnectNow()` — bỏ qua thời gian chờ còn lại. Mobile hay bị
suspend timer khi khoá máy; đây là đường thoát nhanh.

### D4 — Resync đếm nước bị lỡ

Reducer giữ `lastSyncedMoves`. Khi snapshot tới với `moves.length > lastSyncedMoves`
**và** trước đó đang `reconnecting` ⇒ `resyncNotice = "Đã đồng bộ lại N nước bị lỡ."`.
Không hiện notice khi mở trang lần đầu (lastSyncedMoves = 0 hoặc chưa từng mất kết nối).

### D5 — Không gửi move khi chưa có snapshot mới

`onPlace` khi socket không OPEN ⇒ `reject` mã `OFFLINE` ⇒ notice "Mất kết nối.
Đang kết nối lại…". Không xếp hàng move offline (v1) — tránh ghi trùng sau resync.

### D6 — Server không cần đổi

`join` đã hydrate từ DB và gửi `snapshot` đầy đủ (4-1 D2). Reconnect chỉ là
client gọi lại `join` trên socket mới. `registry.attach` đã terminate socket cũ
nếu còn treo (4-1 D4) ⇒ không có 2 stream song song.

## Acceptance Criteria

- AC1: `backoffDelay` tăng theo cấp số nhân, có jitter, chặn ở `max`; tổng 3 lần đầu < 3000ms (NFR-P7).
- AC2: `connectionReducer` — `closed` ⇒ `reconnecting` + attempt tăng; vượt `MAX` ⇒ `offline`; `open` ⇒ `online` + attempt 0.
- AC3: snapshot sau khi mất kết nối với nhiều nước hơn ⇒ `resyncNotice` đúng số nước bị lỡ; lần đầu mở trang KHÔNG có notice.
- AC4: E2E — đóng socket giữa ván, mở lại ⇒ nhận snapshot mới nhất từ DB, `move_log` khớp, không mất nước nào.
- AC5: E2E — nước đi của đối thủ trong lúc client mất kết nối vẫn có trong snapshot sau resync.
- AC6: verify + build exit 0.

## Tasks

- [ ] Task 1 — `src/client/room/reconnect.ts` (backoff + reducer) + unit test.
- [ ] Task 2 — `LiveRoom.tsx` dùng vòng reconnect + banner trạng thái + fast path online/visibility.
- [ ] Task 3 — `noticeFor` map `OFFLINE`.
- [ ] Task 4 — E2E reconnect test + verify + artifact.

## Dev Agent Record

### Implementation Plan

1. `client/room/reconnect.ts` — `backoffDelay` (250ms base, ×2, chặn 4s, full jitter), `connectionReducer` (`connecting|online|reconnecting|offline`, `attempt`, `lastSyncedMoves`, `resyncNotice`, `awaitingResync`).
2. `LiveRoom.tsx` — vòng mở socket có backoff, timer ref, `connectRef` cho fast path `online`/`visibilitychange`, banner theo `phase`, `onPlace` chặn khi socket đóng với mã `OFFLINE`.
3. `optimistic-board.ts` — `noticeFor('OFFLINE')`.
4. Test unit 15 + E2E 2.

### Debug Log

**1. `resyncNotice` không bắn khi snapshot tới lúc đang `reconnecting`.**

Bản đầu kiểm `state.phase === 'reconnecting'` bên trong `snapshot` — nhưng snapshot tới SAU `open`, lúc đó phase đã là `online`. Thêm cờ `awaitingResync` set khi `open` với `attempt > 0` (tức là nối lại, không phải mở trang đầu).

**2. E2E helper `playAndSync` chờ nhầm message.**

Chờ `snapshot` ngay sau `move` — gateway không gửi snapshot sau move, chỉ broadcast `move`. Sửa: chờ `move` rồi gửi `join` và chờ `snapshot` (giống reconcile thật của client).

**3. TSC: `snapshot.view.state` optional.**

`RoomView` là union — phải narrow `kind === 'playing'` trước khi đọc `state`, cả trong test.

**4. TSC: `let state = { ...createConnectionState(), phase: 'online' as const }`.**

Suy ra literal type, không nhận `ConnectionState` từ reducer. Khai báo tường minh `let state: ConnectionState`.

**5. Cleanup unmount phải gỡ `onclose` trước `close()`.**

Nếu không, `close()` kích hoạt backoff sau khi component đã unmount ⇒ socket mồ côi. Set `socket.onclose = null` trước `socket.close()`.

### Completion Notes

**AC1 — PASS.** Unit: delays `250/500/1000/2000/4000/4000/4000` với `random=1`; jitter trong `[nominal/2, nominal]`; tổng 3 lần đầu = 1750ms (< 3000ms, NFR-P7); attempt âm/lẻ và override base/max đều đúng.

**AC2 — PASS.** Unit: `open` ⇒ `online` + `attempt=0`; `closed` tăng `attempt`; lần thứ `MAX_RECONNECT_ATTEMPTS` ⇒ `offline`; `give_up` ⇒ `offline`; `reset` ⇒ state mới.

**AC3 — PASS.** Unit: mở trang lần đầu ⇒ `resyncNotice=''`; mất kết nối rồi nối lại với 4→7 nước ⇒ "Đã đồng bộ lại 3 nước bị lỡ."; nối lại không nước mới ⇒ `''`; notice chỉ một lần.

**AC4 — PASS.** E2E: A+B chơi 2 nước, A đóng socket, B đi nước 3, A nối lại ⇒ snapshot `moves.length=3`, danh sách `[H08, J08, F08]` đúng thứ tự, `turn='white'`, DB `move_log='H08J08F08'`, `move_count=3`.

**AC5 — PASS.** Nước của B trong lúc A offline có mặt trong snapshot sau resync — cùng test trên (nước 3 là của B).

**AC6 — PASS.** `pnpm verify` exit 0 — **51 file, 780 test**, coverage `100/100/100/100`. `pnpm build` exit 0.

**Giới hạn:** NFR-P7 (< 3s) chỉ verify bằng tính toán backoff, chưa đo trên mạng thật (cần hạ tầng ENV1). Không xếp hàng move offline (v1) — người chơi phải chạm lại sau khi nối. `visibilitychange` trên iOS Safari có thể không bắn khi app bị kill hoàn toàn. Chưa có chỉ báo "đối thủ mất kết nối" (5-2).

**Ranh giới giữ được:** Client KHÔNG replay (I1) — resync = snapshot server; server KHÔNG đổi (join đã hydrate từ DB, 4-1 D2); registry terminate socket cũ nên không 2 stream; backoff thuần không timer ⇒ test 1ms.

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/client/room/reconnect.ts` | Mới | backoff thuần + connectionReducer |
| `src/client/room/LiveRoom.tsx` | Sửa | vòng reconnect, banner, fast path, `OFFLINE` |
| `src/client/room/optimistic-board.ts` | Sửa | notice `OFFLINE` |
| `tests/unit/reconnect.test.ts` | Mới | 15 test — AC1–AC3 |
| `tests/integration/ws-reconnect.test.ts` | Mới | 2 test E2E — AC4/AC5 |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D6: backoff thuần 250ms→4s full-jitter, reducer trạng thái, fast path online/visibility, resync đếm nước bị lỡ, không xếp hàng move offline, server không đổi. |
| 2026-11-28 | Triển khai xong. 6/6 AC PASS, 17 test mới (780 tổng), verify/build exit 0. Debug: cờ `awaitingResync`, helper chờ `move` rồi join, narrow `RoomView`, literal type, gỡ `onclose` khi unmount. |

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/client/room/reconnect.ts` | Mới | backoff thuần + connectionReducer |
| `src/client/room/LiveRoom.tsx` | Sửa | vòng reconnect, banner, fast path |
| `src/client/room/optimistic-board.ts` | Sửa | notice `OFFLINE` |
| `tests/unit/reconnect.test.ts` | Mới | AC1–AC3 |
| `tests/integration/ws-reconnect.test.ts` | Mới | AC4/AC5 |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D6: backoff thuần 250ms→4s full-jitter, reducer trạng thái, fast path online/visibility, resync đếm nước bị lỡ, không xếp hàng move offline, server không đổi. |
