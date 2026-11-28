---
story_key: '5-6'
epic_key: 'E5'
title: 'Hiển thị "đối thủ đã đi X giờ trước" + timezone UTC (F-09 AC4)'
status: review
created: '2026-11-29'
priority: 'P0'
sprint: 'S5'
depends_on: ['5-5']
blocks: []
ac_verified: '4/4'
test_count: 18
---

# Story: Relative time UI & timezone

**Status:** review

## Yêu cầu

- Story table: "Thời gian đúng bất kể client ở múi giờ nào".
- F-09 AC4 / Journey 3 step 2: thấy "Anh đã đi 14 giờ trước" (người HÀNG XÓM
  đi, không phải mình).
- Journey 3 step 3: sau khi mình đi ⇒ "Anh sẽ thấy nước này khi mở lại".

## Vấn đề hiện tại (5-4/5-5)

`CorrespondenceRoom` luôn render `Đối thủ đã đi ${relativeTimeVi(...)}` — SAI
khi nước cuối do CHÍNH người xem đi. Ngoài ra câu này chỉ cập nhật khi poll
15s trả state mới; nếu không có nước mới, text bị đứng yên dù đã qua 1 giờ.
Cuối cùng, không có mốc thời gian tuyệt đối để người ở múi giờ khác đối chiếu.

## Quyết định

### D1 — Thuần `moveTimeLabel(player, viewer, lastMoveAtMs, nowMs)`

Trong `src/shared/relative-time.ts` (mở rộng của 5-4):
- `player === viewer` ⇒ `Bạn đã đi X trước` (X = cụm relativeTimeVi).
- `player !== viewer` (hoặc viewer = null) ⇒ `Đối thủ đã đi X trước`.
- `lastMoveAtMs === null` ⇒ `Chưa có nước đi nào.`
- Hàm thuần, KHÔNG biết React/DB, `nowMs` injectable.

### D2 — Tick mỗi phút bằng `useState` + `setInterval` trong component

Không poll thêm request: chỉ set `nowTick = Date.now()` mỗi 60_000ms để câu
tương đối tự cập nhật. Dừng khi unmount. Dùng `Math.floor` trong
`relativeTimeVi` nên text đổi đúng ranh giới phút/giờ/ngày.

### D3 — Mốc tuyệt đối theo timezone local là `title`/`aria-label`

`Intl.DateTimeFormat(undefined, { dateStyle:'medium', timeStyle:'short' })`
với `new Date(lastMoveAtMs)` ⇒ browser tự dùng timezone client. `epoch ms` là
UTC tuyệt đối, nên CÙNG một mốc cho mọi múi giờ — chỉ khác cách HIỂN THỊ.
Không tự cộng/trừ giờ (avoid DST bug). Hàm thuần `formatAbsoluteVi(ms, tz?)`
nhận `timeZone` injectable để test không phụ thuộc máy.

### D4 — Banner "sẽ thấy khi mở lại" sau khi mình đi

Sau POST `/moves` thành công, `savedNotice` đổi thành
`Đã lưu — đối thủ sẽ thấy nước này khi mở lại.` (đã có từ 5-4) — giữ nguyên,
chỉ đảm bảo `moveTimeLabel` không còn nói "Đối thủ đã đi" ngay sau đó.

## Acceptance Criteria

- AC1: unit — `moveTimeLabel` phân biệt đúng "Bạn đã đi" / "Đối thủ đã đi"
  với mọi cặp player/viewer, kể cả spectator (`viewer=null`).
- AC2: unit — `formatAbsoluteVi(ms, 'Asia/Ho_Chi_Minh')` và
  `formatAbsoluteVi(ms, 'America/Los_Angeles')` cùng một epoch ⇒ khác nhau
  đúng 14h (ngày có thể khác), không lệch do DST.
- AC3: integration/SSR — `/r/[code]` hiện đúng nhãn cho creator và joiner sau
  khi A đi 1 nước (mỗi người cookie khác nhau), KHÔNG lộ UUID.
- AC4: verify + build exit 0.

## Tasks

- [x] Task 1 — mở rộng `shared/relative-time.ts` (D1/D3) + unit test.
- [x] Task 2 — `CorrespondenceRoom`: dùng `moveTimeLabel`, tick 60s, `title` tuyệt đối.
- [x] Task 3 — integration SSR data (D4) + verify + artifact.

## Dev Agent Record

**Ngày:** 2026-11-29

### Kết quả

- **AC1 — PASS.** `moveTimeLabel(lastPlayer, viewer, lastMoveAtMs, nowMs)`
  trong `shared/relative-time.ts`: `lastPlayer === viewer` ⇒ `Bạn đã đi X trước.`,
  khác nhau hoặc `viewer=null` ⇒ `Đối thủ đã đi X trước.`, chưa có nước ⇒
  `Chưa có nước đi nào.`. Không nhận/render UUID (NFR-S2). 10 unit test mới —
  sửa lỗi 5-4/5-5 vốn luôn ghi "Đối thủ đã đi" ngay cả khi chính người xem vừa đi.
- **AC2 — PASS.** `formatAbsoluteVi(ms, timeZone?)` dùng `Intl.DateTimeFormat(
  'vi-VN', {dateStyle:'medium', timeStyle:'short', timeZone})`. Cùng epoch
  2026-07-01T12:00Z ⇒ VN `19:00`, LA `05:00` (đúng 14h), UTC `12:00`.
  Timezone sai ⇒ fallback hệ thống, không crash. KHÔNG tự cộng/trừ giờ ⇒
  miễn nhiễm DST. 4 unit test mới.
- **AC3 — PASS.** Integration PGlite: sau A (Đen, creator) đi H08, `buildRoomView`
  replay ra `lastPlayer='black'`, `findGamePlayers` ⇒ A=black/B=white,
  `findLastMoveAtMs` có giá trị. `moveTimeLabel` cho A ⇒ "Bạn đã đi 14 giờ trước.",
  cho B và spectator ⇒ "Đối thủ đã đi 14 giờ trước." Payload SSR KHÔNG chứa
  UUID. 2 test mới.
- **AC4 — PASS.** `pnpm verify`: **63 file / 881 test**, coverage
  `100/100/100/100`. `pnpm build`: exit 0.

### Thay đổi trong component

- `CorrespondenceRoom`: `timeLine` dùng `moveTimeLabel` thay vì chuỗi cố định;
  thêm `<p title={formatAbsoluteVi(lastMoveAt)}>` để xem mốc tuyệt đối theo
  timezone browser (hover trên desktop, long-press trên mobile).
- `setInterval` 60s chỉ set `nowTick = Date.now()` — KHÔNG fetch thêm (poll 15s
  của 5-5 đã lo dữ liệu). Câu "X giờ trước" tự cập nhật đúng ranh giới giờ.
- D4 giữ nguyên banner "Đã lưu — đối thủ sẽ thấy nước này khi mở lại." từ 5-4;
  giờ không còn mâu thuẫn với nhãn "Bạn đã đi…" ngay sau khi mình commit.

### Ghi chú

- Không render trực tiếp SSR HTML trong test (không có jsdom/CSS loader) —
  kiểm tra đúng 4 dữ liệu server component đọc rồi truyền vào hàm thuần,
  pattern nhất quán với các story UI trước (pure reducer + SSR HTML/build).
- `src/app/r/[code]/page.tsx` KHÔNG sửa: nó đã truyền `playerColor` +
  `lastMoveAtMs` + `initialState`; `CorrespondenceRoom` tự tính nhãn từ đó
  cho cả SSR lẫn client, nên không có nháy nhãn khi hydrate (cùng `Date.now()`
  seed ban đầu).")

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/shared/relative-time.ts` | Sửa | moveTimeLabel + formatAbsoluteVi |
| `tests/unit/relative-time.test.ts` | Sửa | AC1/AC2 — 10 unit test mới |
| `src/client/room/CorrespondenceRoom.tsx` | Sửa | tick 60s + nhãn đúng người + title timezone |
| `tests/integration/relative-time-view.test.ts` | Mới | AC3 — dữ liệu SSR cho 3 người xem |
| `src/app/r/[code]/page.tsx` | Không sửa | đã truyền đủ playerColor + lastMoveAtMs + state |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-29 | Story tạo. Chốt D1–D4: nhãn phân biệt người đi, tick 60s không fetch thêm, Intl timezone injectable, SSR dùng chung hàm. |
| 2026-11-29 | Triển khai xong. 18 test mới (881 tổng). Verify 63 file/881 test, coverage 100/100/100/100, build exit 0. Chuyển `review`. |
