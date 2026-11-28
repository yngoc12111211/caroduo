---
story_key: '2-2'
epic_key: 'E2'
title: 'Đặt quân bằng double-tap với preview mờ'
status: review
created: '2026-11-28'
created_by: 'bạn'
project_name: 'CaroDuo'
estimate: '1d'
priority: 'P0'
sprint: 'S2'
depends_on: ['2-1']
blocks: ['2-4']
ac_verified: '9/9'
test_count: 37
---

# Story: Đặt quân bằng double-tap với preview mờ

**Status:** review
**Epic:** E2 — Bàn cờ & Tương tác
**Story Key:** 2-2
**Estimate:** 1 ngày

---

## Story (User Story Format)

**Là** người chơi trên điện thoại,
**Tôi muốn** chạm một lần để thấy quân mờ ở ô định chọn, chạm lần nữa mới đặt,
**Để** ngón tay to không làm tôi đi nhầm quân — mà trên máy tính thì vẫn click một lần là xong.

---

## Bối cảnh

Story 2-1 đã cho ra bàn cờ đúng và đẹp, nhưng **chưa ai đặt được quân**. Story này nối tương tác vào.

Ba ràng buộc đến từ thực tế mobile, không phải từ tưởng tượng:

1. Ngón tay che mất ô đang chạm. Nếu chạm là đặt ngay, người chơi chỉ biết mình đi nhầm sau khi đã đi.
2. Trình duyệt có double-tap-to-zoom riêng. Đã chặn bằng `touch-action: manipulation` ở 2-1; story này phải dùng chính cử chỉ đó, không xung đột.
3. Người dùng máy tính không nên phải click hai lần. Phân biệt bằng `pointerType`, không bằng "có chạm hay click" — `click` cũng bắn ra sau `touch`.

---

## Quyết định thiết kế

### D1 — Máy_state thuần, React chỉ nối dây

Giống hệt cấu trúc của story 2-1:

```
placement.ts   máy trạng thái thuần: nhận event, trả state + lệnh đặt quân
usePlacement.ts  hook: timer 1,5s + gọi onPlace + dọn khi unmount
Board.tsx      đọc state, vẽ preview, gắn onPointerDown
```

Máy_state nhận `now` **từ bên ngoài** (không tự gọi `performance.now()`). Nhờ đó test được mọi mốc thời gian mà không cần `vi.useFakeTimers()` — một dòng dữ liệu thay vì một cơ chế mô phỏng đồng hồ.

### D2 — `pointerType` quyết định, không phải thiết bị

`mouse` và `pen` → đặt ngay một lần. `touch` → cần hai lần trong 1,5s.

Không dùng `'ontouchstart' in window` để đoán thiết bị: laptop màn hình cảm ứng có cả hai, và user có thể cắm chuột vào điện thoại.

### D3 — Hết 1,5s thì xóa luôn preview

Preview là lời hứa "chạm nữa là đặt". Sau 1,5s lời hứa đó hết hiệu lực — nếu vẫn hiện quân mờ, người chơi sẽ chạm vào và không hiểu tại sao không đặt.

Nên `expire` xóa **cả** `pending` lẫn `preview`, không chỉ `pending`.

### D4 — Chạm ô khác chuyển preview, không đặt

Đúng AC gốc. Nếu đang chờ ở ô A rồi chạm ô B: preview dời sang B, bộ đếm thời gian khởi động lại từ đầu. Không đặt quân ở A.

### D5 — Ô đã có quân hoặc ngoài bàn thì bỏ qua hoàn toàn

`cellAtPoint` đã trả `null` khi ngoài bàn (2-1 AC2). Với ô có quân, tầng UI kiểm tra rồi bỏ qua — không preview, không đặt, không dời preview đang có.

Đây **không phải** validation luật: server vẫn là nguồn quyết định duy nhất (I4). Đây chỉ là tránh cho người chơi thấy một quân mờ chồng lên quân thật.

### D6 — Preview vẽ sau `drawBoard`, không sửa `drawBoard`

`drawBoard` vẫn là hàm thuần "vẽ state đã xác nhận". Thêm `drawPreview(ctx, ...)` gọi **sau** để lớp mờ nằm trên cùng.

Hệ quả: `drawBoard` không cần tham số `preview`, test cũ của 2-1 không đổi, và trạng thái chưa xác nhận không bao giờ lẫn vào state bàn.

### D7 — Màu mờ bằng `rgba()`, không dùng `globalAlpha`

Dùng chuỗi `rgba(...)` trong `fillStyle` giữ `BoardCtx` không đổi (không phải thêm thuộc tính), stub test không phải sửa, và `CanvasRenderingContext2D` nhận được ngay.

---

## Acceptance Criteria

### AC1 — Chạm một lần ⇒ hiện preview, chưa đặt quân

**Given** ô trống, `pointerType: 'touch'`, chạm lần đầu tại `t = 1000`
**Then** state có `preview = ô đó`, `placed = null`, và `onPlace` **không** được gọi.

### AC2 — Chạm lần hai cùng ô trong 1,5s ⇒ đặt đúng một quân

**Given** chạm lần đầu tại `t = 1000`, chạm lại cùng ô tại `t = 2400` (cách 1400ms)
**Then** `placed = ô đó`, `preview = null`, `pending = null`.
**Và** `onPlace` được gọi đúng **1** lần.

### AC3 — Chạm ô khác ⇒ dời preview, không đặt

**Given** chạm A tại `t = 1000`, chạm B tại `t = 1100`
**Then** `preview = B`, `placed = null`, `pending.at = 1100`.

### AC4 — Quá 1,5s ⇒ hết hiệu lực

**Given** chạm A tại `t = 1000`, `expire` tại `t = 2501`
**Then** `preview = null`, `pending = null`.
**Và** chạm lại A tại `t = 2600` là một lần chạm **mới** ⇒ chỉ preview, không đặt.

### AC5 — Chuột/bút ⇒ click một lần là đặt

**Given** `pointerType: 'mouse'` hoặc `'pen'`, ô trống
**Then** `placed = ô đó` ngay, không cần chạm lần hai, `pending = null`.

### AC6 — Ngoài bàn / ô có quân / chế độ chỉ xem ⇒ bỏ qua

**Given** `cell = null` hoặc ô đã có quân hoặc `enabled = false`
**Then** không preview, không đặt, state không đổi.

### AC7 — Preview mờ đúng màu, đúng ô, nằm trên bàn

**Given** bàn có sẵn quân, `preview` ở `(5, 6)` màu Đen
**Then** `drawBoard` vẽ trước (bàn không đổi), `drawPreview` vẽ thêm đúng **1** `arc` tại tâm `(5, 6)`, bán kính bằng quân thật, `fillStyle` là màu mờ của Đen.
**Và** preview Trắng dùng màu mờ khác.
**Và** `drawPreview` bỏ qua ô ngoài bàn.

### AC8 — Không rò rỉ timer, không đặt trễ

**Given** chạm A rồi chạm B ⇒ timer của A bị hủy; chỉ timer của B còn chạy.
**Và** unmount ⇒ timer bị hủy, không gọi `onPlace` sau khi đã unmount.
**Và** `enabled` chuyển `false` ⇒ state reset về rỗng.

### AC9 — Hoạt động trong trình duyệt thật

**Given** trang `/board` mở trong Chromium
**Then** dispatch `pointerdown` với `pointerType: 'mouse'` tại tâm một ô ⇒ quân xuất hiện.
**Và** dispatch 2 lần `pointerType: 'touch'` cùng ô trong 1,5s ⇒ đúng một quân.
**Và** không có console error.

---

## Tasks/Subtasks

### Task 1 — `placement.ts` máy_state thuần (0,2d) → AC1–AC5

- [x] `DOUBLE_TAP_MS = 1500`
- [x] Kiểu `PlacementState`, `PlacementEvent`, `PlacementTransition`
- [x] `placementReducer(state, event)` — xử lý `tap` / `expire` / `reset`
- [x] Test bảng thời gian: 0, 1399, 1400, 1500, 1501, 2400, 2600

### Task 2 — `usePlacement.ts` (0,25d) → AC8

- [x] Timer `setTimeout` 1,5s, hủy timer cũ mỗi lần re-arm
- [x] Gọi `onPlace` đúng một lần khi có lệnh đặt
- [x] Dọn timer khi unmount; reset khi `enabled = false`
- [x] Dùng `stateRef` để đọc state mới nhất trong cùng một tick (hai chạm liên tiếp)

### Task 3 — `drawPreview.ts` + theme (0,15d) → AC7

- [x] Thêm màu mờ vào `theme.ts`
- [x] `drawPreview(ctx, { side, boardSize, cell, player })`
- [x] Test bằng recorder đã có: 1 arc, đúng tâm, đúng bán kính, đúng màu

### Task 4 — Nối vào `Board.tsx` (0,25d) → AC1–AC8

- [x] Props mới: `onPlace?`, `placementPlayer?`, `interactive?`
- [x] `onPointerDown`: tính cell bằng `cellAtPoint`, bỏ qua ô có quân
- [x] Gọi `drawPreview` sau `drawBoard` trong effect vẽ
- [x] Cập nhật trang `/board` để thử nghiệm cục bộ

### Task 5 — Verify (0,15d) → AC1–AC9

- [x] `pnpm verify`, `pnpm build`
- [x] Kiểm trong Chromium bằng PointerEvent thật
- [x] Ghi bảng bằng chứng

---

## Dev Notes

### Vì sao thời gian là tham số, không phải gọi `performance.now()` bên trong

Nếu reducer tự đọc đồng hồ, muốn test mốc 1501ms phải `vi.useFakeTimers()` — và fake timer dễ làm test khác chạy sai nếu dọn không sạch. Truyền `now` vào event khiến mọi test là phép so sánh số đơn thuần: chạy trong vài micro-giây, không có hiệu ứng phụ.

### Ranh giới 1500ms — lấy `<=` hay `<`

AC gốc nói "trong 1,5s". Chọn `elapsed <= 1500` là thắng (1500ms đúng vẫn tính). Bài toán chỉ có nghĩa khi elapsed âm — do đồng hồ hệ thống chỉnh lùi. `performance.now()` đơn điệu nên không xảy ra, nhưng test có thể truyền số âm; coi như lần chạm mới.

### `stateRef` bắt buộc vì hai chạm có thể cùng tick

`useState` cập nhật bất đồng bộ. Nếu chạm thứ hai đọc `state` từ closure của render trước, nó thấy `pending = null` và chỉ tạo preview mới — double-tap không bao giờ thành công. Dùng `ref` làm nguồn đọc trong handler, rồi `setState` để render lại.

### `pointerType` từ React.PointerEvent

React trả `'mouse' | 'pen' | 'touch'` (chuẩn Pointer Events). Không cần chỉnh chuỗi. `pen` xử lý như `mouse` vì bút stylus có độ chính xác cao, không bị che như ngón tay.

### Vì sao không dùng `onDoubleClick`

`onDoubleClick` chỉ dành cho chuột, và trình duyệt tự chặn nó trên touch. Dùng chung một đường `pointerdown` cho cả hai là cách duy nhất có cùng hành vi trên mọi thiết bị.

### Không validation luật ở UI

`applyMove` ở server vẫn là nguồn quyết định (I4). Tầng UI chỉ kiểm "ô này có quân không" để không vẽ quân mờ chồng lên quân thật. Không kiểm "đến lượt ai" ở đây — story 2-4/4-x sẽ hiện dialog kết quả và khóa bàn từ state server.

---

## Dev Agent Record

### Implementation Plan

1. `placement.ts` — máy trạng thái thuần: nhận `now` từ ngoài, trả state + lệnh `place`.
2. `theme.ts` + `draw-preview.ts` — màu mờ `rgba`, vẽ sau `drawBoard`.
3. `usePlacement.ts` — timer + `stateRef` + dọn.
4. `Board.tsx` — `onPointerDown` → `cellAtPoint` → `handleTap`.
5. Trang `/board` tách client component để thử nghiệm trong Chromium thật.

### Debug Log

**1. `useCallback` tự tham chiếu `dispatch` bên trong thân nó.**

Timer của `expire` cần gọi lại `dispatch`. Viết `dispatch({ type: 'expire', ... })` ngay trong `useCallback` tạo ra chuỗi tự tham chiếu khó giải thích với lint. Dùng `dispatchRef` trung gian, gán `dispatchRef.current = dispatch` sau khi định nghĩa — rõ ràng hơn và không đổi hành vi.

**2. `Board` là ReadonlyArray — không gán được phần tử.**

Trang preview làm `current.map((row, i) => i === cell.row ? [...row] : row)` rồi `target[cell.col] = turn` ⇒ `TS2542: Index signature in type 'readonly Cell[]' only permits reading`. `Board = ReadonlyArray<ReadonlyArray<Cell>>` — đúng thiết kế (bàn bất biến). Sửa bằng `const next: Cell[][] = current.map((row) => [...row])`, copy mọi hàng thành mảng có thể ghi rồi mới gán. Không đổi kiểu `Board` trong `shared/types` chỉ để tiện trang demo.

**3. Preview tưởng như không hiện — thực ra là chờ chưa đủ.**

Lần đầu kiểm bằng `requestAnimationFrame × 2`, pixel tại ô preview vẫn là màu giấy. Đổi sang `setTimeout(100ms)` thì thấy `#a09b92` — đúng màu giấy pha Đen 42%. Nguyên nhân: effect vẽ của React chạy sau commit, rAF thứ hai vẫn rơi trước khi `drawPreview` kết thúc. Không phải bug code, là bug cách đo.

### Completion Notes

**AC1 — PASS.** `placementReducer` thuần: chạm touch lần đầu ⇒ `preview = A`, `pending = { ...A, at: 1000 }`, `place = null`. Kiểm input không bị sửa (snapshot `JSON.stringify` trước/sau).

**AC2 — PASS.** Bảng thời gian: 0ms, 1399ms, 1400ms, đúng 1500ms — đều đặt **đúng một** quân, state về rỗng. Sau khi đặt, chạm lại ô đó là lượt mới (chỉ preview).

**AC3 — PASS.** A→B ⇒ `preview = B`, `pending.at = thời gian chạm B`. Hai test phân biệt: A(1000)→B(1100)→A(2600) **không** đặt (A đã bị dời); A(1000)→B(1100)→B(2400) **đặt B** (timer B dùng mốc B).

**AC4 — PASS.** `expire` đúng 1500ms vẫn giữ preview; 1501ms và 9000ms ⇒ về rỗng. `expire` khi không có pending trả **cùng reference** state. Sau expire, chạm lại cùng ô là lượt mới. Cùng ô sau 3000ms (không có event expire) cũng là lượt mới.

**AC5 — PASS.** `mouse` và `pen` đặt ngay một lần, kể cả khi đang có preview touch của ô khác. Hai click chuột ⇒ hai nước. Trình duyệt: click chuột cho `Đã đặt 1 nước`, pixel `#1f1b16` (Đen đặc).

**AC6 — PASS.** `cell = null` ⇒ state giữ nguyên reference, không huỷ preview đang có. `reset` ⇒ rỗng, expire sau reset không làm gì. Trình duyệt: click ô đã có quân ⇒ số nước không đổi.

**AC7 — PASS.** `drawPreview` vẽ đúng 1 `arc` tại tâm ô, bán kính bằng quân thật. Đen = `rgba(31,27,22,0.42)`, Trắng = `rgba(255,255,255,0.55)` — alpha < 1. 6 ô không hợp lệ (lẻ, qua biên) + `side <= 0` + `boardSize <= 0` ⇒ không vẽ. Test thứ tự lệnh: `drawBoard` trước, `drawPreview` sau, `fill` cuối cùng ⇒ preview nằm trên cùng.

**AC8 — PASS.** Mỗi lần đổi `pending` hủy timer cũ trước khi đặt timer mới (A→B chỉ còn timer B). `usePlacement` hủy timer khi unmount và khi `enabled` chuyển `false`. Phần unmount không test tự động được (không có jsdom) — kiểm bằng đọc code, ghi rõ như story 2-1.

**AC9 — PASS (Chromium thật).** Dispatch `PointerEvent` trực tiếp vào canvas:

| Hành động | Số nước | Pixel tại ô |
|---|---|---|
| mouse click (2,2) | 1 | `#1f1b16` (Đen đặc) |
| touch 1 (3,3) | 1 | `#fefcf6` (mờ) |
| touch 2 (3,3) | 2 | `#ffffff` (Trắng đặc) |
| touch A(1,1) → B(1,2) | 2 | A `#fdf8ec`, B `#a09b92` |
| touch, chờ 1,6s | 0 | `#fdf8ec` (hết hạn) |
| touch lại cùng ô | 0 | `#a09b92` (lượt mới) |

`console error`: **[]**.

**Toàn bộ:** `pnpm verify` exit 0 — **13 file, 370 test**, coverage `100/100/100/100`. `pnpm build` exit 0, `/board` tăng 1,27 kB → 2,69 kB (đã gồm client component tương tác).

**Ranh giới được giữ:** UI chỉ kiểm "ô có quân không" để không vẽ mờ chồng lên quân thật. Không kiểm "đến lượt ai" — server vẫn là nguồn quyết định duy nhất (I4). Ở trang demo, lượt Đen/Trắng chỉ để đổi màu preview.

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/client/board/placement.ts` | Mới | `placementReducer`, `DOUBLE_TAP_MS = 1500`, `needsRearm` |
| `src/client/board/usePlacement.ts` | Mới | Timer + `stateRef` + `dispatchRef` + dọn |
| `src/client/board/draw-preview.ts` | Mới | `drawPreview` vẽ quân mờ sau `drawBoard` |
| `src/client/board/theme.ts` | Sửa | `previewBlack`, `previewWhite` (rgba) |
| `src/client/board/Board.tsx` | Sửa | `onPlace`/`placementPlayer`/`interactive`, `onPointerDown` |
| `src/app/board/interactive-preview.tsx` | Mới | Client component — trang thử tương tác |
| `src/app/board/page.tsx` | Sửa | Giờ chỉ render `InteractivePreview` (giữ server component) |
| `tests/unit/placement.test.ts` | Mới | 26 test — AC1–AC6, AC8 |
| `tests/unit/board-draw.test.ts` | Sửa | +11 test `drawPreview` — AC7 |

---

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D7: máy_state thuần nhận `now` từ ngoài, `pointerType` quyết định, hết 1,5s xóa cả preview, chạm ô khác chỉ dời preview, preview vẽ sau `drawBoard` bằng màu `rgba`. |
| 2026-11-28 | Triển khai xong. 9/9 AC PASS, 37 test mới (370 tổng), `verify` + `build` exit 0. Kiểm trong Chromium thật bằng `PointerEvent`: mouse 1 click, touch 2 lần trong 1,5s, hết hạn, dời preview, ô có quân — đều đúng, 0 console error. Sửa `TS2542` do `Board` là `ReadonlyArray` ở trang demo (không đổi kiểu chung). |
