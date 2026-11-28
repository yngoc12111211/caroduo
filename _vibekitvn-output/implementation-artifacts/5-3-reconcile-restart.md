---
story_key: '5-3'
epic_key: 'E5'
title: 'Reconcile trạng thái mất kết nối khi WS restart (Gap G2)'
status: review
created: '2026-11-28'
priority: 'P1'
sprint: 'S5'
depends_on: ['5-2']
blocks: []
ac_verified: '6/6'
test_count: 19
---

# Story: Reconcile sau WS restart

**Status:** review

## Yêu cầu

- Gap G2: restart gateway không được làm treo ván. Ván phải tiếp tục hoặc kết
  thúc đúng, không "kẹt" ở `playing` với đối thủ đã bỏ đi từ lâu.
- F-08 AC4 phải vẫn đúng sau restart: người bỏ đi > 10 phút ⇒ tự xử thắng.

## Vấn đề

5-2 đã persist `disconnected_at` + `disconnected_player`, và gateway chạy sweep
mỗi 60s. Nhưng:

1. **Sweep đầu tiên chỉ chạy sau 60s kể từ khi process lên.** Nếu gateway restart
   lúc 03:00 và có 200 ván bị bỏ từ hôm qua, chúng vẫn `playing` trong 60s đầu —
   và nếu process restart liên tục (crash loop) thì sweep không bao giờ chạy.
2. **Người chơi join lại sau restart không thấy nút "Nhận thắng".** `peer_disconnected`
   chỉ được gửi khi socket đóng — sau restart, socket cũ đã mất, không có event
   nào bắn. Người chơi phải chờ đối thủ "rớt lại" mới thấy nút (không bao giờ).
3. **Đồng hồ grace bị reset.** Nếu client nhận `graceMs` đầy đủ sau restart, họ
   phải chờ thêm 60s vô ích dù đối thủ đã vắng 5 phút.

## Quyết định

### D1 — Sweep đồng bộ NGAY khi gateway start

`createGateway` chạy `reconcileOnStartup(db, nowMs, abandonMs)` **trước** khi
`listen()`. Trả về danh sách ván đã đóng để log. Không chặn vô hạn: chỉ 1 câu
SELECT + N UPDATE (N = ván bỏ hoang thật, thường 0).

### D2 — `join` gửi `peer_disconnected` với grace CÒN LẠI

Mở rộng `getDisconnectState` trả `disconnectedAtMs` (epoch). Thêm hàm thuần
`graceRemainingMs(disconnectedAtMs, nowMs, graceMs)`:
- `<= 0` ⇒ đã hết grace ⇒ client hiện nút ngay.
- `> 0` ⇒ còn phải chờ.

Khi `join` vào ván `playing` có `disconnected_player` khác người join ⇒ gửi
`peer_disconnected { graceMs: remaining }`. Nếu `remaining = 0`, client hiện
2 nút ngay lập tức.

### D3 — Người rớt quay lại thì không bị "tự tố"

`join` của chính người đang bị đánh dấu rớt ⇒ `clearDisconnected` (5-2) chạy
trước, nên không gửi `peer_disconnected` cho họ. Thứ tự trong handler: clear →
gửi snapshot → nếu vẫn còn dấu của người khác thì gửi `peer_disconnected`.

### D4 — Không đụng ván AI, không đụng ván đã kết thúc

`reconcileOnStartup` chỉ quét `status='playing' AND is_ai=false`. Ván AI không
có socket nên "rớt" là vô nghĩa (5-2 D1).

### D5 — Test injectable thời gian

`reconcileOnStartup(db, nowMs)` nhận `nowMs` để test không phải chờ. Gateway
truyền `Date.now()`.

## Acceptance Criteria

- AC1: unit — `graceRemainingMs` trả đúng số ms còn lại, `0` khi đã quá, không âm.
- AC2: integration — `reconcileOnStartup` đóng ván bỏ > 10 phút ngay lập tức (không chờ interval), trả danh sách outcome đúng màu.
- AC3: integration — ván bỏ 5 phút KHÔNG bị đóng bởi reconcile, nhưng `join` gửi `peer_disconnected` với grace còn lại ~5 phút (không reset về 60s).
- AC4: E2E — gateway restart (close + create mới) ⇒ ván bỏ 11 phút đã `finished` trong DB ngay sau khi gateway lên.
- AC5: E2E — A join lại ván có B đã rớt 2 phút ⇒ nhận `peer_disconnected { graceMs: 0 }`, claim được ngay.
- AC6: verify + build exit 0.

## Tasks

- [ ] Task 1 — `graceRemainingMs` + `disconnectedAtMs` trong repo, unit test.
- [ ] Task 2 — `reconcileOnStartup` + gọi trong `createGateway` trước listen.
- [ ] Task 3 — `join` gửi `peer_disconnected` với grace còn lại.
- [ ] Task 4 — E2E restart + verify + artifact.

## Dev Agent Record

### Implementation Plan

1. `repo/disconnects.ts` — thêm `disconnectedAtMs` (epoch ms từ `EXTRACT(EPOCH …)`), hàm thuần `graceRemainingMs(disconnectedAtMs, nowMs, graceMs)` trả `max(0, …)`, và `reconcileOnStartup` (uỷ quyền `sweepAbandonedGames`).
2. `gateway.ts` — `reconcileOnStartup` chạy **trước** `httpServer.listen()`; `join` tính `pendingPeerDisconnected` = grace còn lại và gửi `peer_disconnected` sau `snapshot`.
3. Test: unit 5 (`graceRemainingMs`), integration 8 (reconcile + epoch), E2E 6 (restart + grace còn lại).

### Debug Log

**1. `Promise.race` với `waitFor` bị reject ⇒ test "không ai rớt" fail.**

`waitFor` reject sau 250ms, mà nhánh kia resolve sau 300ms ⇒ race reject trước, ném lỗi thay vì trả `'none'`. Viết helper `expectNoMessage` bắt cả reject (`.catch(() => false)`) và cho nhánh fallback sớm hơn (`waitMs + 150`).

**2. `ws-move-rate-limit.test.ts` flaky dưới tải full suite (4-6).**

Test cũ `setTimeout(300)` rồi đọc mảng `errors`. Full verify chạy 56 file song song ⇒ 300ms không đủ để 11 message tuần tự xử lý xong. Sửa: poll tới 10s chờ `MOVE_RATE_LIMITED` xuất hiện, và nâng timeout `pong` lên 10s. Đây là sửa test, KHÔNG đổi logic rate limit.

**3. `pendingPeerDisconnected` phải tính TRƯỚC khi gửi snapshot.**

Đặt tính toán trong nhánh `view.kind === 'playing'`, gửi sau `sendJson(snapshot)` để client có state trước khi thấy banner (đúng thứ tự UI).

### Completion Notes

**AC1 — PASS.** Unit: `graceRemainingMs` trả `graceMs` khi vừa rớt, `40_000` sau 20s, `0` khi quá hạn và khi đúng mốc — không bao giờ âm; grace tuỳ biến đúng.

**AC2 — PASS.** Integration: `reconcileOnStartup` đóng ván bỏ > 10 phút ngay (không chờ interval), trả `[{ gameId, winner: 'black' }]`; ván không rớt / ván AI / gọi 2 lần đều không đụng; `nowMs` injectable mô phỏng tương lai.

**AC3 — PASS.** Integration: ván bỏ 5 phút — `reconcileOnStartup` trả `[]`, nhưng `graceRemainingMs` = 0 (grace đã hết) ⇒ client hiện nút ngay. Vắng 20s ⇒ còn ~40s, **không** reset về 60s.

**AC4 — PASS.** E2E: ván bỏ 11 phút, `status='playing'` trước khi start gateway ⇒ sau `createGateway` DB đã `black_win` + `end_reason='disconnect'`. Kịch bản restart thật (close → rớt trong lúc down → create) cũng reconcile đúng (`white_win`).

**AC5 — PASS.** E2E: B rớt 2 phút ⇒ A join nhận `peer_disconnected { graceMs: 0 }`; B rớt 20s ⇒ `graceMs` trong `(30_000, 40_000]`; không ai rớt ⇒ không gửi; B (người đang rớt) join lại ⇒ không nhận banner của chính mình và DB `disconnected_player` = NULL.

**AC6 — PASS.** `pnpm verify` exit 0 — **56 file, 820 test**, coverage `100/100/100/100`. `pnpm build` exit 0.

**Giới hạn:** Reconcile chạy đồng bộ trước `listen` ⇒ nếu có hàng nghìn ván bỏ hoang, thời gian khởi động tăng tuyến tính theo N (mỗi ván 1 UPDATE). v1 chấp nhận; nếu cần, gộp thành 1 UPDATE theo màu. Nhiều instance cùng reconcile ⇒ đua nhưng `WHERE status='playing'` giữ idempotent. Chưa đo NFR-P7 trên mạng thật (ENV1). Client chưa hiện thông báo riêng khi bị xử thua do bỏ hoang — họ thấy snapshot `finished`.

**Ranh giới giữ được:** `reconcileOnStartup` không chứa SQL riêng (uỷ quyền `sweepAbandonedGames`, I3); grace tính ở SERVER; `join` vẫn hydrate DB (D2 4-1); không đụng ván AI; lỗi reconcile chỉ log, không chặn `listen` (gateway vẫn lên được).

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/server/repo/disconnects.ts` | Sửa | `disconnectedAtMs`, `graceRemainingMs`, `reconcileOnStartup` |
| `src/server/ws/gateway.ts` | Sửa | reconcile trước listen, join gửi `peer_disconnected` |
| `tests/unit/disconnects-time.test.ts` | Mới | 5 test — AC1 |
| `tests/integration/disconnects-reconcile.test.ts` | Mới | 8 test — AC2/AC3 |
| `tests/integration/ws-restart.test.ts` | Mới | 6 test E2E — AC4/AC5 |
| `tests/integration/ws-move-rate-limit.test.ts` | Sửa | bỏ sleep cố định 300ms (flaky dưới tải) |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D5: reconcile đồng bộ trước listen, join gửi peer_disconnected với grace còn lại, clear trước khi gửi, không đụng ván AI. |
| 2026-11-28 | Triển khai xong. 6/6 AC PASS, 19 test mới (820 tổng), verify/build exit 0. Debug: `Promise.race` reject, flaky rate-limit test dưới tải, thứ tự snapshot → banner. |

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/server/repo/disconnects.ts` | Sửa | `disconnectedAtMs`, `graceRemainingMs`, `reconcileOnStartup` |
| `src/server/ws/gateway.ts` | Sửa | reconcile trước listen + join gửi peer_disconnected |
| `tests/unit/disconnects-time.test.ts` | Mới | AC1 |
| `tests/integration/disconnects-reconcile.test.ts` | Mới | AC2/AC3 |
| `tests/integration/ws-restart.test.ts` | Mới | AC4/AC5 |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D5: reconcile đồng bộ trước listen, join gửi peer_disconnected với grace còn lại, clear trước khi gửi, không đụng ván AI. |
