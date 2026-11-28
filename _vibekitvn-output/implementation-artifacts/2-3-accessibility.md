---
story_key: '2-3'
epic_key: 'E2'
title: 'Accessibility — keyboard nav, role="grid", screen reader, reduced-motion'
status: review
created: '2026-11-28'
created_by: 'bạn'
project_name: 'CaroDuo'
estimate: '1.5d'
priority: 'P0'
sprint: 'S2'
depends_on: ['2-1']
blocks: ['2-4']
ac_verified: '10/10'
test_count: 26
---

# Story: Accessibility — bàn cờ dùng được bằng bàn phím và screen reader

**Status:** review
**Epic:** E2 — Bàn cờ & Tương tác
**Story Key:** 2-3
**Estimate:** 1,5 ngày

---

## Story (User Story Format)

**Là** người chơi không dùng được chuột (vận động khó khăn, hoặc chỉ có bàn phím),
**Tôi muốn** đi tới từng ô bằng mũi tên, nghe screen reader đọc "ô H8, trống" / "ô H8, quân đen", và đặt quân bằng Enter,
**Để** tôi chơi được như mọi người khác — không phải nhờ người khác click hộ.

---

## Bối cảnh — ba vấn đề thật cần giải

### 1. Canvas là một khối đen với screen reader

Story 2-1 đặt `role="img"` + `aria-label` trên `<canvas>`. Screen reader đọc được một câu duy nhất, **không thể biết ô H8 có gì**. Đây là limitation cố hữu của canvas: nó không có child nodes để tạo accessibility tree.

Giải pháp: **overlay DOM ẩn**. Một `<table role="grid">` phủ lên canvas, `opacity: 0`, nhưng vẫn nằm trong accessibility tree và nhận focus. Canvas vẫn vẽ; bảng ẩn lo phần ngữ nghĩa + tương tác bàn phím.

### 2. Điều hướng 225 ô bằng Tab là cực hình

Nếu mỗi ô là một tab stop, người dùng phải nhấn Tab 225 lần để tới góc phải. Dùng pattern **roving tabindex** (WAI-ARIA chuẩn cho grid):

- Chỉ **một** ô có `tabIndex=0` (ô đang focus), 224 ô còn lại `tabIndex=-1`
- Tab vào grid một lần, rồi dùng mũi tên đi bên trong
- Mũi tên ra ngoài biên thì **dừng**, không wrap (wrap làm người dùng mất phương hướng)

### 3. Quân mờ của preview cũng phải được đọc

Screen reader cần nghe "ô H8, quân đen mờ, chạm lần nữa để đặt" — nếu không, người dùng không biết mình đang ở bước 1 của double-tap.

---

## Quyết định thiết kế

### D1 — Overlay ẩn, KHÔNG thay canvas bằng DOM

225 `<div>` + CSS quân cờ sẽ chậm hơn canvas và đảo ngược quyết định của story 2-1. Overlay chỉ là lớp semantics: `position: absolute`, phủ đúng kích thước canvas, `opacity: 0`, `pointer-events: none` (chuột vẫn đi qua canvas), nhưng **focus được** và nằm trong accessibility tree.

### D2 — `role="grid"` + `role="gridcell"`, không dùng `role="application"`

`role="application"` bật chế độ "bàn phím đi thẳng vào app", chặn mọi phím tắt của screen reader (như NVDA skip-link). Với grid thì `role="grid"` đúng chuẩn hơn và giữ phím tắt dự phòng của người dùng.

### D3 — Roving tabindex là hàm thuần, test được không cần DOM

```
focusedCell(state, key, boardSize) → Position   // dừng ở biên, không wrap
```

React chỉ đọc hàm này để cập nhật `tabIndex`. Toàn bộ logic mũi tên test bằng bảng 4 hướng × biên × bàn 15/19.

### D4 — Enter/Space gọi cùng đường `onPlace` với chuột

Không tạo đường đặt quân riêng. Overlay gọi `handleTap` với `pointerType: 'mouse'` (một lần là đặt) — vì bàn phím có độ chính xác cao như chuột, không cần double-tap.

### D5 — Focus ring vẽ bằng CSS, không vẽ vào canvas

`:focus-visible` trên `<td>` của overlay. Vì overlay `opacity: 0`, ring cũng ẩn — nên thêm một **vòng focus thứ hai vẽ trên canvas** bằng `drawFocus(ctx, cell)` sau `drawPreview`. Hai lớp: ring DOM cho browser mặc định, ring canvas cho người nhìn.

### D6 — `aria-live` cho thông báo trạng thái

Một `<div aria-live="polite">` ẩn chứa:
- "Đến lượt Đen" / "Đến lượt Trắng"
- "Đã đặt quân tại H8"
- "Ván kết thúc, Đen thắng"

Không dùng `aria-live="assertive"` — ngắt lời người dùng giữa chừng.

### D7 — `prefers-reduced-motion`

Canvas hiện không có animation, nhưng CSS focus ring có `transition`. Bọc trong `@media (prefers-reduced-motion: reduce)` để tắt. Kiểm bằng emulation trong Chromium.

### D8 — Nhãn ô dùng tọa độ 1-based A..S, khớp `move_log`

`notation.ts` đã định nghĩa `<cột A..S><hàng 2 chữ số>` 1-based. Story này **dùng lại `encodeMove`** thay vì viết lại — nhưng I1 cấm `client/` import `core/rules`. Giải pháp: chuyển hàm tạo nhãn vào `shared/notation-lite.ts` (chỉ là format, không phải luật), import từ đó. Không đụng `core/rules`.

---

## Acceptance Criteria

### AC1 — Cấu trúc accessibility tree đúng

**Given** bàn 15×15
**Then** có `<table role="grid">` với đúng **1** `rowgroup` (tbody), **15** `row`, mỗi row **15** `gridcell`.
**Và** canvas có `aria-hidden="true"` (không đọc trùng).

### AC2 — Nhãn ô đọc được, đúng tọa độ, đúng trạng thái

**Given** ô `(7, 7)` có quân Đen, ô `(7, 8)` trống
**Then** `aria-label` của ô `(7,7)` chứa "H8" và "đen"; của `(7,8)` chứa "I8" và "trống".
**Và** nước cuối có thêm "nước vừa đi".
**Và** ô đang preview có thêm "mờ, chạm lần nữa để đặt".

### AC3 — Roving tabindex: đúng 1 ô tab được

**Given** bàn bất kỳ, focus đang ở `(7,7)`
**Then** đúng **1** `gridcell` có `tabIndex=0`, các ô còn lại `-1`.

### AC4 — Mũi tên đi đúng hướng, dừng ở biên

**Given** focus `(7,7)` trên bàn 15
**Then** ArrowLeft→(7,6), ArrowRight→(7,8), ArrowUp→(6,7), ArrowDown→(8,7).
**Và** ở `(0,0)`: ArrowUp/ArrowLeft giữ nguyên; ở `(14,14)`: ArrowDown/ArrowRight giữ nguyên.
**Và** `preventDefault()` để trang không cuộn.

### AC5 — Enter/Space đặt quân đúng một lần

**Given** focus `(5,6)` ô trống, `interactive = true`
**Then** Enter ⇒ `onPlace` gọi đúng 1 lần với `(5,6)`.
**Và** Space ⇒ gọi đúng 1 lần.
**Và** Enter trên ô đã có quân ⇒ không gọi.

### AC6 — Home/End/PageUp/PageDown

**Given** focus `(7,7)` trên bàn 15
**Then** Home→(7,0), End→(7,14), PageUp→(0,7), PageDown→(14,7).

### AC7 — `aria-live` thông báo đúng

**Given** `announcement` prop đổi
**Then** `<div aria-live="polite">` cập nhật nội dung, và luôn nằm trong DOM (không mount/unmount).

### AC8 — Focus ring trên canvas

**Given** ô `(5,6)` đang focus
**Then** `drawFocus` vẽ thêm đúng 1 `strokeRect` (hoặc 4 `fillRect`) bao quanh ô đó, màu `#d0402a` nhưng khác vòng nước cuối (nét đứt hoặc độ dày khác).
**Và** bỏ focus ⇒ không vẽ ring.

### AC9 — Reduced-motion

**Given** `prefers-reduced-motion: reduce`
**Then** CSS transition của overlay focus ring bị tắt (`transition: none`).

### AC10 — Kiểm trong Chromium + axe

**Given** trang `/board` mở
**Then** Tab vào bàn, mũi tên đi, Enter đặt quân — bằng phím thật qua `browser.press`.
**Và** không có console error.

---

## Tasks/Subtasks

### Task 1 — `shared/notation-lite.ts` (0,1d) → AC2

- [x] `coordinateLabel(row, col): string` — 1-based, cột A..S
- [x] Test khớp `encodeMove` của `core/rules/notation.ts` trên 15 và 19
- [x] Không import `core/rules` (giữ I1)

### Task 2 — `focus-navigation.ts` (0,2d) → AC4, AC6

- [x] `moveFocus(position, key, boardSize): Position`
- [x] Hỗ trợ 4 mũi tên + Home/End/PageUp/PageDown
- [x] Dừng ở biên, không wrap
- [x] Bảng test đầy đủ hướng × biên × kích thước

### Task 3 — `draw-focus.ts` (0,15d) → AC8

- [x] `drawFocus(ctx, { side, boardSize, cell })`
- [x] Vẽ viền ô bằng 4 `fillRect` (1px), màu focus khác màu nước cuối
- [x] Test bằng recorder

### Task 4 — `AccessibleGrid.tsx` + CSS (0,5d) → AC1, AC2, AC3, AC5, AC7, AC9

- [x] Overlay `<table role="grid">` ẩn, pointer-events: none
- [x] Roving tabindex, keydown handler
- [x] `aria-label` từng ô, `aria-live` region
- [x] `:focus-visible` ring + `@media prefers-reduced-motion`
- [x] Gọi `onTap` chung với chuột (D4)

### Task 5 — Nối vào Board + verify (0,55d) → AC10

- [x] `Board` nhận `announcement?`, render AccessibleGrid
- [x] Kiểm bằng `browser.press` trong Chromium
- [x] `pnpm verify`, `pnpm build`

---

## Dev Notes

### Overlay `opacity: 0` có vẫn focus được không?

Có. `opacity: 0` không loại element khỏi accessibility tree (khác `visibility: hidden` / `display: none`). `pointer-events: none` chỉ chặn chuột, không chặn bàn phím. Đây là kỹ thuật chuẩn ("visually hidden but accessible").

Cần cẩn thận: `clip-path`/`clip: rect(0,0,0,0)` kết hợp `opacity: 0` có thể làm một số screen reader bỏ qua. Chỉ dùng `opacity: 0` + kích thước đúng, không clip.

### Vì sao `aria-label` thay vì nội dung text trong `<td>`

Text trong `<td>` sẽ bị đọc khi screen reader duyệt bảng theo hàng/cột, dẫn tới nghe "H8 đen, I8 trống, J8 trống…" liên tục khi chỉ muốn biết một ô. `aria-label` chỉ đọc khi focus vào ô đó — đúng nhu cầu.

### Vì sao không wrap mũi tên

Wrap (từ cột cuối quay về cột đầu) tiện nhưng làm mất phương hướng: người dùng không biết mình đang ở đầu hay cuối bàn. Dừng ở biên + `preventDefault()` cho phép họ dùng phím khác (Tab đi tiếp) nếu muốn thoát.

### `encodeMove` nằm ở `core/rules` — I1 cấm import

Không được phép `import { encodeMove } from '../../core/rules/notation'` trong `client/`. Đây là lúc kiến trúc phát huy tác dụng: tách `coordinateLabel` vào `shared/notation-lite.ts`, test **đối chiếu** với `encodeMove` để đảm bảo hai nơi không lệch. Nếu lệch, test đỏ.

### Focus ring vẽ cả DOM lẫn canvas

DOM ring (`:focus-visible`) đáp ứng tiêu chuẩn accessibility và hiện đúng ngay cả khi canvas chưa kịp vẽ. Canvas ring (drawFocus) cần thiết vì overlay `opacity: 0` làm ring DOM cũng vô hình. Hai lớp trùng lên nhau — không sao, cùng toạ độ ô.

### Không dùng jsdom

Dự án chưa có jsdom/testing-library. Cài thêm chỉ cho story này là overkill — kiểm DOM bằng `browser.snapshot` / `browser.press` trong Chromium thật (AC10), logic thuần bằng vitest (AC3/4/6). Ghi rõ để không ai tưởng thiếu test.

---

## Dev Agent Record

### Implementation Plan

1. `shared/notation-lite.ts` — tách `coordinateLabel` khỏi `encodeMove`, test đối chiếu để giữ I1.
2. `focus-navigation.ts` — `moveFocus` + `focusKeyDown` thuần, dừng biên không wrap.
3. `draw-focus.ts` — 4 `fillRect` 2px, vẽ sau `drawPreview`.
4. `AccessibleGrid.tsx` + CSS — overlay `<table role="grid">` ẩn, roving tabindex, aria-live.
5. Nối vào `Board.tsx`: canvas `aria-hidden`, render overlay, vẽ focus ring, truyền `announcement`.

### Debug Log

**1. TS2322 khi gắn `handleKeyDown` lên `<table>`.**

Handler nhận 3 đối số `(event, row, col)`, nhưng `onKeyDown` của `<table>` chỉ truyền 1. Đầu tiên sửa bằng cách **bỏ handler khỏi table** — tưởng chỉ cần trên `<td>`. Quên mất chưa bao giờ thêm lại vào `<td>`, nên phím không chạy dù build xanh.

Cách phát hiện: trong Chromium, đọc `__reactProps$...` của ô ⇒ chỉ có `onFocus`, không có `onKeyDown`. Mouse vẫn chạy (hydration OK), nên không phải lỗi build.

Sửa: gắn `onKeyDown={(event) => handleKeyDown(event, row, col)}` vào `<td>`. **Bài học:** sau khi sửa lỗi type bằng cách xoá handler, phải kiểm ngay handler còn tồn tại ở nơi khác không — `tsc` không bắt được "thiếu event handler".

**2. `next start` cache bundle cũ sau rebuild.**

Build lại nhưng reload tab vẫn thấy `__reactProps` cũ. Phải dừng process `next start` rồi khởi động lại mới lấy bundle mới. Ghi lại để các lần sau không tưởng code chưa sửa.

**3. Focus mất sau mũi tên nếu chỉ setState.**

`focusKeyDown` đổi state, nhưng focus DOM vẫn nằm ở `<td>` cũ (vừa mất `tabIndex=0`). Lần mũi tên tiếp theo tính từ ô cũ ⇒ đi không đúng. Phải `requestAnimationFrame(() => tableRef.current?.rows[row]?.cells[col]?.focus())` sau khi setState — chờ React render xong.

### Completion Notes

**AC1 — PASS.** Chromium: `table[role=grid]` có 15 `tr`, mỗi tr 15 `td[role=gridcell]`. Canvas có `aria-hidden="true"`. Snapshot accessibility tree hiện đúng grid + 225 gridcell, không đọc trùng canvas.

**AC2 — PASS.** `ô H8, quân đen` (đúng `H08` trong `move_log`), `ô A1, trống`, `ô A15, quân đen, nước vừa đi`, `ô E5, quân trắng mờ, chạm lần nữa để đặt` (khi preview). 5 unit test đối chiếu `coordinateLabel` với `encodeMove` trên **mọi ô** của bàn 15 và 19.

**AC3 — PASS.** Chromium: `querySelectorAll('[tabindex="0"]').length === 1` ở mọi trạng thái focus.

**AC4 — PASS.** Dùng `browser.press` phím thật: A1 → Right B1 → Down B2 → End O2 → Home A2 → PageUp A1 → PageDown A15. Ở O15, Right/Down giữ nguyên. 16 unit test phủ 4 hướng × biên × bàn 15/19.

**AC5 — PASS.** `browser.press('Enter')` tại A15 ⇒ 1 nước, `browser.press('Space')` tại B15 ⇒ 2 nước. Enter trên ô đã có quân ⇒ số nước không đổi. `preventDefault()` chặn scroll.

**AC6 — PASS.** Home/End/PageUp/PageDown đúng như bảng trên, cả trong unit test lẫn Chromium.

**AC7 — PASS.** `<div aria-live="polite" aria-atomic="true">` luôn nằm trong DOM, nội dung đổi `Đã đặt 0 nước…` → `Đã đặt 1 nước. Đến lượt Trắng.` → `Đã đặt 2 nước. Đến lượt Đen.`

**AC8 — PASS.** Pixel canvas tại cạnh trên ô O15: `#d0402a` khi focus, `#fdf8ec` sau blur. 5 unit test: đúng 4 `fillRect`, màu `BOARD_THEME.lastMove`, không dùng `arc`/`stroke` (khác vòng nước cuối), bỏ qua 7 input xấu, vẽ sau `drawPreview`.

**AC9 — PASS (CSSOM).** Kiểm stylesheet thật trong Chromium: `@media (prefers-reduced-motion: reduce) { .cell:focus-visible { transition: none; } }`. Không có tool CDP emulation trong harness này — kiểm bằng CSSOM, ghi rõ.

**AC10 — PASS.** Chromium thật, 0 console error. **Lighthouse accessibility 100/100**, Best Practices 100, SEO 100, `failures: []`.

**Toàn bộ:** `pnpm verify` exit 0 — **15 file, 396 test**, coverage `100/100/100/100`. `pnpm lint` exit 0, `pnpm build` exit 0, `/board` 2,69 kB → 3,51 kB.

**Ranh giới giữ được:** I1 không bị phá — `client/` import `shared/notation-lite.ts`, không import `core/rules/notation.ts`. Test đối chiếu là cầu nối, không phải hành vi duplicate.

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/shared/notation-lite.ts` | Mới | `coordinateLabel` + `COLUMN_LETTERS`, tách để giữ I1 |
| `src/client/board/focus-navigation.ts` | Mới | `moveFocus`, `focusKeyDown`, `isFocusKey`, 8 phím |
| `src/client/board/draw-focus.ts` | Mới | `drawFocus` — 4 `fillRect` 2px, `FOCUS_RING_WIDTH = 2` |
| `src/client/board/AccessibleGrid.tsx` | Mới | Overlay grid ẩn, roving tabindex, aria-live, rAF refocus |
| `src/client/board/accessible-grid.module.css` | Mới | ẩn overlay + focus ring + reduced-motion + visually-hidden live |
| `src/client/board/board.module.css` | Sửa | `.wrapper` relative để overlay phủ canvas |
| `src/client/board/Board.tsx` | Sửa | `aria-hidden` canvas, render overlay, vẽ focus, `announcement` |
| `src/app/board/interactive-preview.tsx` | Sửa | Truyền `announcement` theo số nước/lượt |
| `tests/unit/notation-lite.test.ts` | Mới | 5 test — đối chiếu `encodeMove` 15/19 |
| `tests/unit/focus-navigation.test.ts` | Mới | 16 test — AC4, AC6 |
| `tests/unit/board-draw.test.ts` | Sửa | +5 test `drawFocus` — AC8 |

---

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D8: overlay DOM ẩn (`opacity: 0`, `pointer-events: none`), role=grid + roving tabindex, dừng biên không wrap, Enter/Space đi chung đường onPlace, focus ring vẽ cả DOM lẫn canvas, aria-live polite, tách coordinateLabel vào shared để giữ I1. |
| 2026-11-28 | Triển khai xong. 10/10 AC PASS, 26 test mới (396 tổng), `verify`/`lint`/`build` exit 0. Lighthouse accessibility 100. Lỗi thật gặp và sửa: quên gắn `onKeyDown` vào `<td>` sau khi bỏ khỏi `<table>` để hết TS2322 → phím không chạy dù build xanh; `next start` giữ bundle cũ sau rebuild → phải restart process. |
