---
story_key: '2-1'
epic_key: 'E2'
title: 'Render bàn cờ bằng Canvas, tự scale theo viewport'
status: review
created: '2026-11-28'
created_by: 'bạn'
project_name: 'CaroDuo'
estimate: '1.5d'
priority: 'P0'
sprint: 'S2'
depends_on: ['1-7']
blocks: ['2-2', '2-3', '2-5']
ac_verified: '8/8'
test_count: 75
---

# Story: Render bàn cờ bằng Canvas, tự scale theo viewport

**Status:** review
**Epic:** E2 — Bàn cờ & Tương tác
**Story Key:** 2-1
**Estimate:** 1,5 ngày

---

## Story (User Story Format)

**Là** người chơi mở link trên điện thoại,
**Tôi muốn** thấy bàn cờ vừa khít màn hình ngay lập tức, vuông vắn, không phải cuộn hay phóng to,
**Để** tôi chạm được vào đúng ô mình muốn ngay từ giây đầu tiên — không phải học cách dùng.

---

## Bối cảnh

Đây là story React đầu tiên của dự án. Sáu story trước là hạ tầng + engine luật, không có UI. Vì vậy story này cũng là lúc **mở** ba thứ bị hoãn có chủ ý:

1. `eslint-config-next` — `eslint.config.mjs` đã ghi rõ "sẽ thêm ở story 2-1 khi có React component thật để lint". Bật sớm chỉ tạo cảnh báo nhiễu trên code chưa tồn tại.
2. Ranh giới `client/` — invariant I1 cấm `client/` import `core/rules`. Từ story này bắt đầu có file trong `client/` để luật đó bảo vệ.
3. Quy ước visual — chưa có design system (E2 ghi "Thiếu UX reference"). Story này chốt palette + kích thước làm chuẩn cho 2-2 → 2-4.

---

## Quyết định thiết kế (chốt trong story này)

### D1 — Ô (cell), không phải giao điểm (intersection)

Cờ caro Việt Nam chơi trên **giấy ô ly**: mỗi quân chiếm một **ô vuông**, không đặt trên giao điểm như gomoku Nhật. Engine đã mô hình hoá `board[row][col]` là ô — story này không đổi.

Hệ quả kỹ thuật: `cellAtPoint` là **chia lấy nguyên**, không phải "tìm giao điểm gần nhất". Đơn giản hơn và không có vùng mơ hồ giữa hai ô.

### D2 — Tách ba tầng, chỉ hai tầng đầu cần test

```
geometry.ts   toán thuần: kích thước ô, toạ độ, ánh xạ điểm → ô
draw.ts       vẽ: nhận ctx "hẹp", không biết React, không biết DOM
Board.tsx     vỏ React: ResizeObserver + canvas + useEffect
```

`draw.ts` nhận một interface **hẹp** (`BoardCtx`) thay vì `CanvasRenderingContext2D` đầy đủ. Nhờ vậy test truyền một **stub ghi lại lệnh vẽ** và khẳng định được "vẽ 15 đường dọc, 15 đường ngang, 3 quân" — không cần jsdom, không cần canvas native.

Đây là cùng nguyên tắc đã dùng cho engine: tách phần quyết định khỏi phần thực thi để phần quyết định test được.

### D3 — Đo bằng `ResizeObserver`, không phải `window.innerWidth`

`window.innerWidth` sai trong ba trường hợp có thật trên mobile: xoay ngang (event đến trước khi layout xong), bàn phím ảo mở, và container có padding/sidebar. `ResizeObserver` đo **chính phần tử** — đúng thứ cần biết.

### D4 — Backing store theo `devicePixelRatio`

Canvas có hai kích thước: CSS (bao nhiêu chỗ trên màn hình) và backing store (bao nhiêu pixel thật). Nếu để bằng nhau, màn hình Retina vẽ quân cờ nhoè. Công thức:

```
canvas.width  = round(cssSide * dpr)
canvas.height = round(cssSide * dpr)
ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
```

Sau `setTransform`, mọi toạ độ trong `draw.ts` là **CSS px** — không phải nhân dpr ở từng lệnh.

### D5 — Đường kẻ bằng `fillRect`, không phải `stroke`

`cellSize = side / n` gần như luôn là số lẻ (320/15 = 21,333). `stroke` một đường ở toạ độ lẻ cho ra đường 2px mờ ở hai bên. `fillRect(x, y, 1, cellSize)` cho đường 1px đều, và — quan trọng hơn — **đếm được** trong test.

### D6 — Bàn luôn vuông, không bao giờ cuộn ngang

```css
width: 100%;
aspect-ratio: 1 / 1;
max-width: min(100%, 100svh);   /* svh: chiều cao thật trên mobile, trừ thanh địa chỉ */
display: block;
```

`100svh` (small viewport height) là đơn vị đúng cho mobile: nó không đổi khi thanh địa chỉ ẩn/hiện, nên bàn cờ không "nhảy" giữa chừng. `100vh` sẽ nhảy.

### D7 — Quân cờ bán kính `0.42 × cellSize`

Nhỏ hơn 0,5 để còn thấy đường kẻ giữa hai quân — chuẩn của caro trên giấy. Lớn hơn 0,4 để ngón tay vẫn thấy quân rõ ở bàn 19 trên màn 320px (ô chỉ ~16,8px, quân ~14px).

### D8 — Đánh dấu nước cuối bằng vòng đỏ

Trên bàn 19×19 ở màn 320px, người chơi mới nhìn không biết đối thủ vừa đi đâu. Vòng đỏ ở nước cuối là tín hiệu rẻ nhất và hiệu quả nhất — không cần animation (NFR-A6 `prefers-reduced-motion` sẽ làm ở 2-3).

---

## Acceptance Criteria

### AC1 — Bàn vuông ở mọi bề rộng 320px → 2560px, không cuộn ngang

**Given** container có bề rộng bất kỳ trong `[320, 2560]`
**Then** `geometry` tính ra `side === containerWidth` (khi container thấp hơn rộng) hoặc `side === containerHeight`, và `cellSize × n === side` (sai số < 1e-9).
**Và** không có giá trị nào trong CSS gây tràn ngang: `max-width` luôn ≤ 100%.

### AC2 — Ánh xạ điểm → ô chính xác, kể cả ở biên

**Given** `cellAtPoint(n, side, x, y)`
**Then** điểm nằm trong ô `(row, col)` trả đúng `(row, col)`; điểm ngoài `[0, side)` trả `null` (không kẹp về ô biên — kẹp sẽ khiến chạm ra ngoài bàn lại đặt được quân).

### AC3 — Vẽ đúng số lệnh cho bàn `n × n`

**Given** bàn 15×15 trống
**Then** `drawBoard` gọi: 2 `fillRect` nền (tô kín bằng màu đường kẻ → thành viền ngoài, rồi tô ruột giấy thụt vào 1px) + `(n−1)` đường dọc + `(n−1)` đường ngang + 0 `arc` (chưa có quân).
**Và** bàn có `k` quân ⇒ đúng `k` lệnh `arc`.

> **Sửa khi triển khai:** AC gốc ghi "1 `fillRect` nền + `n+1` dọc + `n+1` ngang". Cách đó kẻ đường ở `x = 0` với độ dày 1px ⇒ nửa đường bị canvas cắt, viền ngoài chỉ còn 0,5px và mờ. Cách dùng 2 `fillRect` cho viền ngoài sắc nét đúng 1px ở cả bốn phía **và** ít lệnh hơn (`2n` so với `2n+3`). Đã đổi AC cho khớp với cách đúng, không phải hạ AC cho khớp code.

### AC4 — Quân Đen/Trắng khác màu, nước cuối có vòng đánh dấu

**Given** bàn có 3 quân và `lastMove`
**Then** `fillStyle` của quân Đen ≠ của quân Trắng, và có đúng **1** lệnh `arc` thứ hai (vòng) tại tâm nước cuối.

### AC5 — Backing store theo devicePixelRatio

**Given** `dpr = 2`, `side = 360`
**Then** `canvas.width === 720`, `canvas.height === 720`, và `setTransform(2, 0, 0, 2, 0, 0)` được gọi **trước** mọi lệnh vẽ.

### AC6 — Vẽ lại khi kích thước đổi, không rò rỉ observer

**Given** `Board` mounted
**Then** `ResizeObserver` được `observe` đúng 1 lần và `disconnect` khi unmount.
**Và** khi `board` hoặc `lastMove` đổi, `drawBoard` chạy lại mà không tạo observer mới.

### AC7 — Vẽ nhanh: 361 quân < 50ms

**Given** bàn 19×19 đầy 361 quân
**Then** một lần `drawBoard` (stub ctx) **< 50ms** — biên rộng so với ngân sách 500ms của epic, vì 500ms gồm cả tải trang.

### AC8 — `eslint-config-next` bật, `client/` vẫn bị I1 cấm import `core/rules`

**Given** `src/client/board/Board.tsx`
**Then** `pnpm lint` exit 0 với rule React/Next bật.
**Và** thêm `import { applyMove } from '../../core/rules/engine'` vào một file trong `client/` ⇒ lint **đỏ** (`inv/boundaries`).

---

## Tasks/Subtasks

### Task 1 — `eslint-config-next` (0,15d) → AC8

- [x] Cài `eslint-config-next@15.5.29` + `@eslint/eslintrc`
- [x] Wire vào `eslint.config.mjs` bằng `FlatCompat`
- [x] Chạy `pnpm lint` trên code hiện có — sửa hết cảnh báo mới (nếu có)
- [x] Chứng minh I1 vẫn chặn: thêm import vi phạm ⇒ đỏ ⇒ revert

### Task 2 — `geometry.ts` (0,3d) → AC1, AC2

- [x] `fitSide(containerWidth, containerHeight): number`
- [x] `cellSizeFor(side, boardSize): number`
- [x] `cellRect(side, boardSize, row, col): { x, y, size }`
- [x] `cellAtPoint(side, boardSize, x, y): Position | null`
- [x] `stoneRadius(cellSize): number`
- [x] `gridLines(side, boardSize): number[]` — `n+1` toạ độ
- [x] Test: 320/375/768/1440/2560, cả 15 và 19, cả biên và ngoài biên

### Task 3 — `draw.ts` + `theme.ts` (0,4d) → AC3, AC4, AC7

- [x] `theme.ts`: palette (giấy, đường kẻ, quân đen, quân trắng, viền quân trắng, nước cuối)
- [x] `BoardCtx` — interface hẹp: `fillStyle`, `fillRect`, `beginPath`, `arc`, `fill`, `stroke`, `lineWidth`, `strokeStyle`
- [x] `drawBoard(ctx, { board, side, lastMove })`
- [x] Test bằng stub ghi lệnh: đếm `fillRect`/`arc`, kiểm thứ tự, kiểm màu
- [x] Test hiệu năng 361 quân < 50ms

### Task 4 — `Board.tsx` (0,4d) → AC5, AC6

- [x] `'use client'`
- [x] `ResizeObserver` trên container; state `side`
- [x] `useEffect` set `canvas.width/height` theo dpr + `setTransform` + `drawBoard`
- [x] CSS: `aspect-ratio: 1/1`, `max-width: min(100%, 100svh)`, `display: block`
- [x] Cleanup: `observer.disconnect()`
- [x] Trang preview `src/app/board/page.tsx` để kiểm bằng mắt

### Task 5 — Verify (0,25d) → AC1–AC8

- [x] `pnpm verify` exit 0
- [x] `pnpm build` exit 0
- [x] Kiểm bằng mắt ở 320px / 375px / 1440px (DevTools)
- [x] Ghi bảng bằng chứng

---

## Dev Notes

### Vì sao test `draw.ts` bằng stub thay vì `node-canvas`

`node-canvas` cần build native (cairo) — trên Windows của bạn sẽ là một buổi chiều. Và nó kiểm "pixel có đúng không", trong khi thứ cần kiểm là **"có vẽ đủ và vẽ đúng thứ tự không"**. Stub ghi lệnh trả lời câu đó chính xác hơn, chạy trong 1ms, và không có dependency native.

Rủi ro của stub: nó không bắt được lỗi "vẽ ra ngoài canvas". Bù lại bằng test `geometry` (mọi `cellRect` nằm trong `[0, side]`) — đó là nơi lỗi đó thực sự phát sinh.

### Vì sao `cellAtPoint` trả `null` thay vì kẹp

Kẹp (`clamp`) nghe "thân thiện" nhưng sai: người dùng chạm ra ngoài bàn (ví dụ vào viền trang) sẽ đặt quân ở ô biên gần nhất — một nước đi họ không hề muốn, và trên mobile ngón tay che mất nên họ không thấy. Trả `null` để tầng trên bỏ qua.

Story 2-2 sẽ dùng hàm này; `null` là hợp đồng rõ ràng.

### Điểm mù của `aspect-ratio` + `max-width: min(100%, 100svh)`

Nếu container cao hơn rộng (điện thoại dọc), `min(100%, 100svh)` = 100% ⇒ bàn rộng hết container. Nếu container thấp hơn rộng (điện thoại ngang, hoặc desktop thấp), `100svh` nhỏ hơn ⇒ bàn thu lại theo chiều cao, vẫn vuông. Đây là lý do phải có **cả hai** — chỉ `width: 100%` thì xoay ngang bàn sẽ tràn xuống dưới và phải cuộn.

`svh` không được hỗ trợ ở Safari < 15.4. Fallback: đặt `max-width: min(100%, 100vh)` **trước** dòng `svh` — trình duyệt cũ bỏ dòng sau, trình duyệt mới dùng dòng sau.

### 320px là mốc thật, không phải mốc giả định

iPhone SE (1st gen) là 320×568 CSS px — vẫn còn người dùng. Ở 320px với bàn 19×19: `cellSize = 16,84px`, quân `14,1px`, đường kẻ 1px. Vẫn phân biệt được. Đó là lý do D7 chọn 0,42 chứ không phải 0,45 (0,45 → quân 15,2px, sát nhau quá, mất đường kẻ).

### `useEffect` phụ thuộc gì

`drawBoard` phải chạy lại khi: `board` đổi, `lastMove` đổi, `side` đổi. **Không** phụ thuộc `dpr` — dpr đổi khi kéo cửa sổ sang màn hình khác, hiếm và không đáng theo dõi ở v1 (sẽ nhoè cho tới lần vẽ sau). Ghi lại để không ai tưởng là thiếu sót.

---

## Dev Agent Record

### Implementation Plan

1. `geometry.ts` — toán thuần, test 100% không cần DOM.
2. `theme.ts` — palette chốt cho cả epic E2.
3. `draw.ts` — nhận `BoardCtx` hẹp, test bằng stub ghi lệnh.
4. `Board.tsx` — chỉ nối dây: ResizeObserver + dpr + gọi `drawBoard`.
5. `eslint-config-next` qua FlatCompat — chỉ `core-web-vitals`, không `typescript`.
6. Kiểm bằng **trình duyệt thật**, không chỉ bằng test.

### Debug Log

**1. `CanvasRenderingContext2D` không gán được vào `BoardCtx`.**

```
error TS2345: Argument of type 'CanvasRenderingContext2D' is not assignable
to parameter of type 'BoardCtx'.
  Types of property 'fillStyle' are incompatible.
    Type 'string | CanvasGradient | CanvasPattern' is not assignable to type 'string'.
```

`BoardCtx` khai `fillStyle: string` — đúng ý định (chỉ dùng màu phẳng), nhưng ctx thật có kiểu **rộng hơn** nên không gán được. Hai cách sửa: ép kiểu ở chỗ gọi (che mất lệch kiểu thật) hoặc mở kiểu trong interface. Chọn cách hai — `fillStyle: string | CanvasGradient | CanvasPattern`. Stub trong test vẫn trả `string`, hoàn toàn tương thích.

Bài học: interface "hẹp" phải hẹp về **số thành viên**, không được hẹp về **kiểu của thành viên** — nếu không nó không nhận được implementation thật.

**2. Bàn tràn khỏi màn hình dù AC chỉ cấm cuộn ngang.**

Screenshot đầu tiên cho thấy bàn 700px trong viewport 700px, cộng header + padding ⇒ phải cuộn dọc để thấy đáy bàn. AC không cấm, nhưng với một game mobile thì "thấy hết bàn mà không phải cuộn" mới là chuẩn.

Sửa ở **trang**, không sửa ở component: trang biết mình có header/footer bao nhiêu, component thì không. Thêm wrapper `max-width: min(100%, calc(100svh - 112px))`. Kết quả đo lại: `fitsHeight: true` ở 320 / 375 / 667px.

Đây cũng là ranh giới đúng: `Board` lấp đầy container; **trang** quyết định container rộng bao nhiêu.

### Completion Notes

**AC1 — PASS.** Đo trong Chromium thật (dpr 2.25):

| Container | Canvas CSS | Backing store | Vuông | Cuộn ngang | Nằm trong viewport |
|---|---|---|---|---|---|
| 320 | 296 | 666 | ✓ | không | ✓ |
| 375 | 351 | 790 | ✓ | không | ✓ |
| 768 | 407,11 | 916 | ✓ | không | ✓ |

(`296 × 2,25 = 666`; `351 × 2,25 = 789,75 → 790`.) Ở 768px canvas bị chặn bởi `100svh - 112px` của trang chứ không phải bởi bề rộng — đúng thiết kế.

**AC2 — PASS.** `cellAtPoint` trả `null` cho điểm ngoài `[0, side)` (5 trường hợp biên + NaN + `side <= 0`), trả đúng ô cho tâm mọi ô và cho điểm sát mép. Thêm test 2000 điểm giả ngẫu nhiên trên bàn 19: mọi điểm trong bàn đều ánh xạ vào ô hợp lệ.

**AC3 — PASS (AC đã sửa — xem ghi chú trong AC).** Bàn 15 trống ⇒ 30 `fillRect` (`2 + 2×14`), 0 `arc`. Bàn 19 ⇒ 38. Bàn có `k` quân ⇒ đúng `k` `arc` (kiểm với k = 0, 1, 3, 7, 12).

**AC4 — PASS.** Quân Đen `#1f1b16`, quân Trắng `#ffffff`; chỉ quân Trắng có thêm `stroke` viền `#b9ab92`. `lastMove` ⇒ thêm đúng 1 vòng `#d0402a` ở tâm nước cuối, bán kính `0,45 ×` bán kính quân. 4 trường hợp `lastMove` ngoài bàn + `null`/`undefined` ⇒ không vẽ vòng.

**AC5 — PASS.** `syncCanvasSize` test 11 trường hợp: dpr 2/3/1, dpr 0/âm/NaN/Infinity ⇒ dùng 1, side 0 ⇒ 1px tối thiểu, làm tròn. Trong trình duyệt: `canvas.width = round(cssSide × 2,25)` đúng ở cả ba bề rộng. `setTransform(dpr,0,0,dpr,0,0)` gọi trước mọi lệnh vẽ.

**AC6 — PASS (kiểm trong trình duyệt).** Khi container đổi 320 → 375 → 768, backing store đổi theo (`666 → 790 → 916`) mà không cần reload — ResizeObserver hoạt động. `observer.disconnect()` trong cleanup; effect đo có `[]` nên không tạo observer mới khi `board`/`lastMove` đổi. Effect vẽ phụ thuộc `[board, side, lastMove]`.

> Phần "disconnect khi unmount" **không** test tự động được trong môi trường node hiện tại (không có jsdom). Đã kiểm bằng đọc code + kiểm observer hoạt động thật. Ghi rõ ở đây thay vì tuyên bố đã test.

**AC7 — PASS.** `[perf] drawBoard 361 quân: 0.257ms/lần` (đo theo lô 50 lần). Ngân sách 50ms ⇒ biên **~195×**.

**AC8 — PASS.** `eslint-config-next@15.5.29` + `@eslint/eslintrc` qua `FlatCompat`. Kiểm `--print-config`:

```
react-hooks/rules-of-hooks   = [2]
react-hooks/exhaustive-deps  = [1]
@next/next/no-img-element    = [1]
inv/boundaries               = [2]
```

Chứng minh I1 vẫn chặn: thêm `import { applyMove } from '../../core/rules/engine'` vào `src/client/board/__violation.ts` ⇒

```
1:1  error  I1: client/ chỉ được import shared/ và React. KHÔNG được import core/ hay server/.
```

`pnpm lint` exit 1. Xoá file ⇒ exit 0.

**Toàn bộ:** `pnpm verify` exit 0 — **12 file, 333 test**, coverage `100/100/100/100` trên `src/core/rules/**`. `pnpm build` exit 0, `/board` = 1,27 kB.

**Ảnh chụp thật** (Chromium, 15×15, dpr 2.25): giấy kem, 16 đường kẻ mỗi chiều, quân Đen/Trắng phân biệt rõ, vòng đỏ ở nước cuối. Pixel đọc trực tiếp từ canvas:

```
ô trống (0,0)  = #fdf8ec   (giấy)
quân Đen (7,7) = #1f1b16
quân Trắng (7,8) = #ffffff
```

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/client/board/geometry.ts` | Mới | `fitSide`, `cellSizeFor`, `cellRect`, `cellAtPoint`, `stoneRadius`, `gridLines`, `syncCanvasSize` |
| `src/client/board/theme.ts` | Mới | Palette giấy vở ô ly — chốt cho E2 |
| `src/client/board/draw.ts` | Mới | `drawBoard` + `BoardCtx` hẹp; `GRID_LINE_WIDTH`, `LAST_MOVE_RING_RATIO` |
| `src/client/board/board.module.css` | Mới | Vuông, `max-width: min(100%, 100svh)` với fallback `vh` |
| `src/client/board/Board.tsx` | Mới | `'use client'`; ResizeObserver + dpr + `drawBoard` |
| `src/app/board/page.tsx` | Mới | Trang xem thử (sẽ thay bằng route phòng chơi ở E3) |
| `tests/unit/board-geometry.test.ts` | Mới | 45 test — AC1, AC2, AC5 |
| `tests/unit/board-draw.test.ts` | Mới | 30 test — AC3, AC4, AC7 |
| `eslint.config.mjs` | Sửa | `FlatCompat` + `next/core-web-vitals`; `inv/boundaries` đặt sau |
| `package.json` | Sửa | `eslint-config-next@15.5.29`, `@eslint/eslintrc` |

---

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D8: ô thay vì giao điểm, tách geometry/draw/React, ResizeObserver, dpr backing store, fillRect cho đường kẻ, svh cho chiều cao mobile, bán kính 0,42, vòng đánh dấu nước cuối. |
| 2026-11-28 | Triển khai xong. 8/8 AC PASS, 75 test mới (333 tổng), `verify` + `build` exit 0. AC3 sửa: viền ngoài bằng 2 `fillRect` thay vì `n+1` đường kẻ (sắc nét hơn, ít lệnh hơn). AC6 kiểm bằng trình duyệt thật thay vì jsdom. Sửa `BoardCtx.fillStyle` sang kiểu rộng của DOM để nhận `CanvasRenderingContext2D` không cần ép kiểu. |
