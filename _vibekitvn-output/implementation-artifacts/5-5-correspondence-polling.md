---
story_key: '5-5'
epic_key: 'E5'
title: 'Correspondence polling 15s + refetch khi tab focus'
status: review
created: '2026-11-29'
priority: 'P0'
sprint: 'S5'
depends_on: ['5-4']
blocks: ['5-6']
ac_verified: '5/5'
test_count: 19
---

# Story: Correspondence polling

**Status:** review

## Yêu cầu

- Story table: "Cập nhật trong 15s; focus lại → refetch ngay".
- F-09 AC2/AC5: người chơi mở tab cũ vẫn thấy nước mới của đối thủ trong ≤15s,
  không cần tải lại trang. Kết quả kết thúc cũng hiện trong ≤15s.

## Quyết định

### D1 — Endpoint GET state (SELECT-only)

`GET /api/rooms/[code]/state` trả `{ state, status, lastMoveAtMs }` từ
`buildRoomView` + `findLastMoveAtMs`. Không ghi DB, không ensurePlayer. Chỉ cho
phòng `correspondence` (chặn lạm dụng đọc phòng realtime). `playerId` không nằm
trong response — client suy màu từ SSR, KHÔNG render UUID (NFR-S2).

### D2 — Helper thuần `correspondence-poll.ts`

`POLL_INTERVAL_MS = 15_000`, `FOCUS_DEBOUNCE_MS = 500`.
`nextPollDelay(nowMs, lastFetchMs, intervalMs)` → ms đến lần fetch tiếp (≥0).
`shouldRefetchOnFocus(nowMs, hiddenAtMs, debounceMs)` → true nếu tab đã ẩn
≥ debounce (tránh focus liên tục gây spam). Cả 2 hàm thuần, injectable, test
unit không cần jsdom (pattern `reconnect.ts`). Component dùng hằng số làm
`setInterval`; `nextPollDelay` là contract cho trường hợp timer bị trễ (tài
liệu + test biên), không tạo timer riêng — tránh 2 nguồn chạy poll cùng lúc.

### D3 — `useCorrespondencePolling` trong `CorrespondenceRoom`

- `setInterval` 15_000ms gọi fetch `/state`; kể cả tab ẩn (browser tự throttle —
  chấp nhận v1), cộng thêm listener `visibilitychange` + `focus` ⇒ refetch ngay.
- Dừng hoàn toàn khi `status !== 'playing'` (game Over) hoặc component unmount.
- Dùng `AbortController` hủy request cũ trước khi gửi request mới (tránh race
  old state ghi đè new state).
- Khi fetch trả `state` mới: `dispatch({type:'reset', serverState})` — state
  server là nguồn sự thật, KHÔNG giữ pending local (I1/NFR-S1).
- Pending move của chính mình vẫn hiển thị cho tới khi `/moves` trả kết quả;
  poll chỉ thay `serverState`, lớp `pending` được `confirm` xóa như cũ.

### D4 — Không poll khi đang gửi move

`setSending(true)` trong `onPlace` ⇒ hook tạm dừng fetch (tránh /state trả state
cũ hơn /moves vừa commit). Sau `/moves` xong ⇒ resume + reset timer.

## Acceptance Criteria

- AC1: unit — `nextPollDelay` trả 15_000 ms ngay sau fetch, 0 khi quá hạn.
- AC2: unit — `shouldRefetchOnFocus` chỉ true sau ≥ debounce, false khi vừa fetch.
- AC3: route unit — GET `/state` trả state + status + lastMoveAtMs, 400 nếu
  sai mode, 404 nếu phòng không tồn tại.
- AC4: integration — sau 2 người đi nước, GET state trả đúng `moves.length=2`
  và `turn=black`; không ghi DB (SELECT-only).
- AC5: verify + build exit 0.

## Tasks

- [x] Task 1 — route GET `/state` + `src/client/room/correspondence-poll.ts` thuần.
- [x] Task 2 — hook trong `CorrespondenceRoom` (interval + focus + AbortController + stop khi end).
- [x] Task 3 — unit/integration test + verify + artifact.

## Dev Agent Record

**Ngày:** 2026-11-29

### Kết quả

- **AC1/AC2 — PASS.** `nextPollDelay(now, lastFetch, interval)` và
  `shouldRefetchOnFocus(now, hiddenAt, debounce)` là hàm thuần (`nowMs`
  injectable), 9 unit test: vừa fetch ⇒ 15s, quá hạn ⇒ 0 (không âm); tab ẩn
  < 500ms rồi focus lại ⇒ KHÔNG refetch (tránh spam).
- **AC3 — PASS.** `GET /api/rooms/[code]/state` trả `{state, status,
  lastMoveAtMs}`; 400 cho mã sai/phòng realtime, 404 phòng không tồn tại,
  409 cho expired/corrupt/unsupported, 200 waiting/finished không kèm state.
  Response KHÔNG chứa UUID hay `playerId`.
- **AC4 — PASS.** Integration trên PGlite: sau A đi H08, B đi J08 ⇒ view trả
  đúng 2 nước, `turn=black`, `lastMoveAtMs` có giá trị; `buildRoomView` +
  `findLastMoveAtMs` không đổi số row `games` (SELECT-only).
- **AC5 — PASS.** `pnpm verify`: **62 file / 869 test**, coverage
  `100/100/100/100`. `pnpm build`: exit 0, route `/state` xuất hiện.

### Ghi chú kỹ thuật

- Poll trong `CorrespondenceRoom`: `setInterval` 15s + listener
  `visibilitychange` (tab ẩn ≥ 500ms mới fetch khi focus lại). Dừng hẳn khi
  `state.serverState.status !== 'playing'` (game over) hoặc unmount.
- `AbortController` hủy request `/state` cũ trước mỗi lần fetch mới — response
  trễ không ghi đè state mới. `sendingRef` tạm dừng poll trong lúc POST `/moves`
  đang bay (tránh state cũ từ `/state` ghi đè state vừa commit).
- Poll dùng `dispatch({type:'reset'})` — thay toàn bộ serverState, KHÔNG tự
  replay (I1/NFR-S1). `pending` lớp mờ của người chơi vẫn do `/moves` confirm.
- Không dùng `nextPollDelay` trực tiếp trong effect (timer setInterval đã đủ);
  hàm chỉ làm tài liệu hợp đồng + test cho các trường hợp biên.

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/app/api/rooms/[code]/state/route.ts` | Mới | GET state SELECT-only |
| `src/client/room/correspondence-poll.ts` | Mới | helper thuần nextPollDelay/shouldRefetchOnFocus |
| `src/client/room/CorrespondenceRoom.tsx` | Sửa | interval 15s + focus + AbortController, dừng khi game over |
| `tests/unit/correspondence-poll.test.ts` | Mới | AC1/AC2 |
| `tests/unit/state-route.test.ts` | Mới | AC3 |
| `tests/integration/correspondence-state.test.ts` | Mới | AC4 |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-29 | Story tạo. Chốt D1–D4: GET /state SELECT-only, helper thuần injectable, interval 15s + focus debounce, dừng khi game over. |
| 2026-11-29 | Triển khai xong. 19 test mới (869 tổng). Verify 62 file/869 test, coverage 100/100/100/100, build exit 0. Chuyển `review`. |
