---
story_key: '2-4'
epic_key: 'E2'
title: 'Dialog kết quả + đấu lại (F-18)'
status: review
created: '2026-11-28'
created_by: 'bạn'
project_name: 'CaroDuo'
estimate: '1.5d'
priority: 'P0'
sprint: 'S3'
depends_on: ['2-2']
blocks: ['7-1', '7-5']
ac_verified: '10/10'
test_count: 20
---

# Story: Dialog kết quả + đấu lại

**Status:** review
**Epic:** E2 — Bàn cờ & Tương tác
**Story Key:** 2-4
**Estimate:** 1,5 ngày

---

## Story

**Là** người chơi vừa kết thúc một ván,
**Tôi muốn** thấy ngay mình thắng/thua/hòa **và lý do**, rồi bấm một nút để đấu lại ngay,
**Để** không phải quay về trang chủ, tạo phòng lại từ đầu — và để ván của tôi được tính vào WCM.

---

## Bối cảnh — đọc từ PRD F-18, không tự bịa

PRD F-18 AC:

| AC | Nội dung |
|---|---|
| AC1 | Ván kết thúc ⇒ có **thắng/thua/hòa + lý do** (5 quân, bàn đầy, đối thủ bỏ) |
| AC2 | Bấm **"Đấu lại"** ⇒ tạo ván mới **cùng phòng**, **đổi bên đi trước** |
| AC3 | Bấm **"Về trang chủ"** ⇒ lưu ván vào lịch sử |
| AC4 | Ván PvP kết thúc ⇒ cập nhật leaderboard + đếm WCM |

Backlog E2 ghi: `2-4 | Dialog kết quả + đấu lại (F-18) | Hiện thắng/thua/hòa + lý do; nút "Đấu lại" đổi bên đi trước | 1.5d | 2-2`.

### Phạm vi story này (quan trọng — tránh làm thừa)

- **Làm**: UI dialog, map kết quả → thông điệp, logic đổi bên, phát sự kiện `onRematch`/`onHome`, gọi `onResultSeen` phục vụ WCM.
- **KHÔNG làm**: ghi DB, update leaderboard, đếm WCM thật — đó là story **7-1/7-2**, nằm ở server. Story này chỉ **phát callback** để server-side story sau nối dây. Không tự `fetch` tới endpoint chưa tồn tại.
- **KHÔNG làm**: ruleset/opening toggle (3-2), replay viewer (7-4), rewarded ads (7-5). Chỉ **chừa chỗ** (xem D5).

---

## Hợp đồng dữ liệu — cái "lý do" từ đâu mà ra

Engine (`src/core/rules/types.ts`, story 1-5/1-6) trả:

```ts
type DetectedOutcome =
  | { kind: 'win'; winner: Player }
  | { kind: 'draw' }
  | { kind: 'continue' }

type GameStatus = 'playing' | 'black_win' | 'white_win' | 'draw' | 'abandoned'
```

`DetectedOutcome` **không có field lý do**. Vì vậy:

### D1 — Lý do được SUY RA, không bịa thêm field vào engine

| Input | Lý do hiển thị |
|---|---|
| `status = 'black_win'` / `'white_win'` + bàn có 5 quân liên tiếp | "5 quân liên tiếp — hai đầu không bị chặn" (VN) hoặc "5 quân liên tiếp" (Standard/Free-style) |
| `status = 'draw'` | "Bàn đầy, không có bên nào thắng" (R5) |
| `status = 'abandoned'` | "Đối thủ đã rời ván" |

**Không sửa** `DetectedOutcome` để thêm `reason: string`. Lý do là **trình bày**, không phải dữ liệu luật — đưa chuỗi vào engine sẽ làm `core/rules` phụ thuộc ngôn ngữ UI, phá I2 (`shared` thuần) và làm coverage 100% của rules khó hơn.

### D2 — Hàm thuần `describeResult` nằm ở `shared/result-copy.ts`

Nhận `GameStatus` + `Player | null` (người xem) + **một boolean `blocksBothEnds`** + số quân trên bàn ⇒ trả:

```ts
{
  tone: 'win' | 'loss' | 'draw' | 'neutral',
  title: string,
  reason: string,
}
```

⚠️ **Không nhận `RulesetId`.** `RulesetId` được khai báo ở `core/rules/types.ts`, không có trong `shared/types.ts`. Đặt ở `shared/` mà import `core/rules` là phá I1 ngay. Thay vào đó, copy chỉ cần biết một câu: "luật này có chặn 2 đầu không?" ⇒ `blocksBothEnds: boolean`. Caller (story 3-2 sau này) tự map `rulesetId === 'vn'` thành boolean đó khi gọi.

Đặt ở `shared/` vì `client/` cần, và story 7-x (server) cũng có thể dùng lại — hoàn toàn không import gì từ `core/`.

**Quan trọng:** hàm chỉ **đọc** `GameStatus`. Nó không tự detect thắng/thua — server đã quyết (NFR-S1). Client không được phép tự kết luận "tôi thắng" từ bàn cờ.

### D3 — Góc nhìn người chơi là prop, không tự đoán

`viewer: Player` do caller truyền. Không tự lấy từ anonymous cookie ở client (I4). Với spectator, truyền `viewer = null` ⇒ tone `neutral`, title "Đen thắng" thay vì "Bạn thắng".

### D4 — Đấu lại đổi bên đi trước

`onRematch(previousFirstPlayer)` — caller quyết tạo ván mới. Story này cung cấp hàm thuần `nextFirstPlayer(current: Player): Player` + test. Ở trang demo, nhãn cập nhật "Lượt đầu: Trắng".

Không tự gọi API tạo phòng — chưa có endpoint (story 3-1). Chỉ callback.

### D5 — Chừa chỗ cho quảng cáo, không implement

Dialog có prop `slots?: { beforeActions?: ReactNode }`. Story 7-5 sẽ nhét nút "Xem quảng cáo" vào đó. Story này **không** render nút nào liên quan ads, không import SDK, không gọi network.

### D6 — Focus trap + Escape + backdrop

Dialog là `<div role="dialog" aria-modal="true">`:
- Khi mở, focus vào nút đầu tiên ("Đấu lại").
- Tab/Shift+Tab đi vòng trong dialog (3 nút tối đa), không thoát ra bàn cờ phía sau.
- `Escape` **không đóng** dialog — kết quả phải được xác nhận (WCM tính khi người chơi bấm xem — PRD §North-star). Chỉ có 3 nút thoát rõ ràng.
- Backdrop `onClick` cũng **không đóng** — tránh chạm nhầm trên mobile làm mất kết quả.
- Dialog render ở **trang**, không nhét vào `Board`. `Board` chỉ nhận `inactive` để tự `inert` + chặn pointer. Tách trách nhiệm: Board vẽ bàn, trang quyết khi nào có kết quả.

### D7 — Gọi `onResultSeen` đúng một lần

Prop `onResultSeen?: () => void` — gọi trong `useEffect` khi dialog mount, **chỉ 1 lần** cho mỗi `resultId`. Dùng `useRef` chặn double-invoke (React StrictMode chạy effect 2 lần ở dev). Story 7-2 sẽ nối callback này để đếm WCM.

### D8 — Reduced-motion

Dialog fade-in 120ms; bọc trong `@media (prefers-reduced-motion: reduce) { animation: none }`. Nhất quán với story 2-3.

---

## Acceptance Criteria

### AC1 — Map đúng 3 loại kết quả + lý do

**Given** `status = 'black_win'`, viewer = black, ruleset VN
**Then** tone `win`, title "Bạn thắng", reason chứa "5 quân liên tiếp" và "hai đầu không bị chặn".
**Given** viewer = white ⇒ tone `loss`, title "Bạn thua".
**Given** `status = 'draw'` ⇒ tone `draw`, title "Hòa", reason "Bàn đầy…".
**Given** `status = 'abandoned'` ⇒ tone `neutral`/`loss`, reason "Đối thủ đã rời ván".
**Given** `status = 'playing'` ⇒ hàm trả `null` (không hiện dialog).

### AC2 — Mỗi nhóm luật có lý do đúng

`blocksBothEnds = true` (VN) ⇒ reason chứa "hai đầu không bị chặn". `false` (Standard/Free-style) ⇒ reason chỉ "5 quân liên tiếp". Unit test bảng 2 nhóm × win.

### AC3 — Dialog render đúng cấu trúc

**Given** result không null
**Then** `<div role="dialog" aria-modal="true" aria-labelledby=…>` có:
- tiêu đề, dòng lý do,
- 2 nút bắt buộc: "Đấu lại", "Về trang chủ",
- focus nằm trong dialog,
- bàn cờ phía sau có `aria-hidden` / `inert` (không nhận Tab).

### AC4 — Nút "Đấu lại" gọi callback đúng một lần, kèm bên đi trước mới

**Given** bên đi trước là Đen
**Then** click ⇒ `onRematch('white')` gọi đúng 1 lần.
**Và** hàm `nextFirstPlayer('black') === 'white'`, `nextFirstPlayer('white') === 'black'`.

### AC5 — Nút "Về trang chủ" gọi callback đúng một lần

Click ⇒ `onHome()` gọi đúng 1 lần, không gọi `onRematch`.

### AC6 — `onResultSeen` gọi đúng một lần

Mount dialog (kể cả StrictMode double-effect) ⇒ `onResultSeen` gọi 1 lần. Đổi `resultId` ⇒ gọi lại 1 lần cho id mới.

### AC7 — Escape/backdrop không đóng

Dispatch `KeyboardEvent('Escape')` và click backdrop ⇒ dialog vẫn còn trong DOM, không gọi `onHome`.

### AC8 — Spectator neutrality

`viewer = null` ⇒ title "Đen thắng" / "Trắng thắng" / "Hòa", không có chữ "Bạn".

### AC9 — Reduced-motion

CSS có `@media (prefers-reduced-motion: reduce)` với `animation: none`. Kiểm bằng CSSOM trong Chromium như story 2-3.

### AC10 — Chromium thật + Lighthouse accessibility 100

Mở trang demo có dialog, kiểm bằng `browser.snapshot`/`browser.press`: Tab vòng trong dialog, Enter kích hoạt, console error = []. Lighthouse accessibility ≥ 95.

---

## Tasks/Subtasks

### Task 1 — `shared/result-copy.ts` (0,2d) → AC1, AC2, AC8

- [x] `describeResult(status, viewer, blocksBothEnds, stoneCount): ResultCopy | null`
- [x] `nextFirstPlayer(current): Player`
- [x] Test bảng: 5 status × 3 viewer × 2 nhóm luật

### Task 2 — `ResultDialog.tsx` + CSS (0,6d) → AC3–AC9

- [x] `<div role="dialog" aria-modal="true">`, focus trap, inert bàn
- [x] 2 nút + slot `beforeActions`
- [x] `onResultSeen` guard bằng `useRef`
- [x] CSS animation + reduced-motion

### Task 3 — Nối vào trang demo + kiểm (0,7d) → AC10

- [x] `/board` có nút "Giả lập kết quả" để mở dialog (không đổi luật chơi)
- [x] `pnpm verify`, `pnpm build`, Chromium, Lighthouse

---

## Dev Notes

### Vì sao "lý do" không phải field của engine

`DetectedOutcome` là **sự thật luật**; "5 quân liên tiếp — hai đầu không bị chặn" là **cách nói với người Việt**. Trộn hai thứ này lại thì mỗi lần đổi copy (A/B test, thêm ngôn ngữ) phải sửa engine + chạy lại 100% coverage rules. Tách ra thì story 7-3 (trang luật SEO) cũng dùng lại copy này — một nguồn, không duplicate.

### `status = 'abandoned'` — ai thắng?

PRD journey 4: đối thủ rớt > 60s ⇒ người chơi **chọn** nhận thắng hoặc tiếp tục chờ. Quyết định đó là của story 5-x, nằm ở server. Ở đây `describeResult` chỉ nhận `abandoned` và nói trung tính "Đối thủ đã rời ván" — **không tự gán thắng cho viewer**, vì server có thể đã xử lý khác (ví dụ 10 phút tự xử thắng). Tránh mâu thuẫn với story sau.

### `stoneCount` để phân biệt hòa do bàn đầy

R5: bàn đầy = hòa. `draw` chỉ có một lý do trong v1, nên `stoneCount` thực ra không bắt buộc — nhưng truyền vào để sau này phân biệt "hòa do bàn đầy" vs "hòa do thỏa thuận" mà không đổi chữ ký hàm. Dùng `boardSize * boardSize` làm ngưỡng, không hard-code 225 (bàn 19 = 361).

### Focus trap không dùng thư viện

Chỉ 2–3 nút. Cài `focus-trap-react` là overkill. Dùng `onKeyDown` trên dialog: nếu Tab từ nút cuối ⇒ focus nút đầu; Shift+Tab từ nút đầu ⇒ focus nút cuối. 15 dòng, test được bằng `browser.press`.

### `inert` vs `aria-hidden` trên bàn

`inert` chặn focus + click + accessibility tree (Chrome 102+, Safari 15.5+) — đúng cái cần. `aria-hidden` chỉ chặn accessibility tree, vẫn Tab được. Dùng **cả hai** để tương thích trình duyệt cũ: bàn `inert` + `aria-hidden="true"` khi dialog mở.

### Không test DOM bằng jsdom

Nhất quán story 2-3: logic thuần dùng vitest, DOM dùng Chromium thật. Không cài thêm dependency.

---

## Dev Agent Record

### Implementation Plan

1. `shared/result-copy.ts` — `describeResult` thuần, nhận boolean `blocksBothEnds` thay vì `RulesetId` (giữ I1).
2. `ResultDialog.tsx` + CSS — focus trap, `onResultSeen` guard, 2 nút + slot ads.
3. `Board.tsx` — thêm `inactive` ⇒ `inert` + chặn pointer/overlay; **không render dialog ở đây**.
4. Trang `/board` — nút giả lập 4 status, nối `onRematch`/`onHome`/`onResultSeen`.

### Debug Log

**1. Spec ban đầu viết `describeResult` nhận `RulesetId` — sai I1 ngay từ đầu.**

Kiểm tra thì `RulesetId` nằm ở `core/rules/types.ts`, **không có** trong `shared/types.ts`. Nếu làm theo spec, `shared/result-copy.ts` phải import `core/rules` ⇒ phá I1. Sửa trước khi code: thay `RulesetId` bằng `blocksBothEnds: boolean`; caller tự map `rulesetId === 'vn'`. Đây là lần thứ hai I1 phát huy tác dụng ở mức thiết kế (lần trước là `coordinateLabel` story 2-3).

**2. `abandoned` không được tự gán thắng cho viewer.**

Ban đầu định cho tone `win` nếu viewer còn online. PRD journey 4 nói server quyết sau khi người chơi chọn "nhận thắng" hay "tiếp tục chờ" — client tự gán sẽ mâu thuẫn với story 5-x. Chọn tone `loss`/`neutral`, title trung tính, reason "Đối thủ đã rời ván".

**3. Không nhét dialog vào `Board`.**

Ban đầu định `Board` nhận props result/rematch. Sửa: `Board` chỉ nhận `inactive`, dialog render ở trang. Lý do: Board là "vỏ bàn cờ", không phải "màn hình kết quả"; tách ra thì story 3-x dùng dialog với màn hình phòng khác được luôn.

### Completion Notes

**AC1 — PASS.** 20 unit test + Chromium:
- `black_win` + viewer black ⇒ `Bạn thắng`, `rgb(31,122,61)`, reason `5 quân liên tiếp — hai đầu không bị chặn`.
- `white_win` + viewer black ⇒ `Bạn thua`, `rgb(163,58,37)`.
- `draw` ⇒ `Hòa`, `rgb(107,97,82)`, reason `Bàn đầy (N nước)…`.
- `abandoned` ⇒ `Ván đã kết thúc`, reason `Đối thủ đã rời ván`.
- `playing` ⇒ `null` (không dialog).

**AC2 — PASS.** `blocksBothEnds=true` có cụm "hai đầu không bị chặn"; `false` thì không. Standard/Free-style dùng chung nhóm `false`.

**AC3 — PASS.** `<div role="dialog" aria-modal="true" aria-labelledby="result-title" aria-describedby="result-reason">`. Focus ban đầu nằm ở nút "Đấu lại" (đọc được bằng `document.activeElement`). Bàn có `inert` + `aria-hidden="true"`.

**AC4 — PASS.** Enter trên "Đấu lại" ⇒ dialog đóng, nhãn đổi `lượt đầu: Trắng`, `lượt Trắng`. `nextFirstPlayer('black') === 'white'`, `('white') === 'black'`, áp dụng 2 lần về bên cũ.

**AC5 — PASS.** Click "Về trang chủ" ⇒ dialog đóng, không gọi `onRematch` (kiểm bằng nhãn lượt đầu không đổi).

**AC6 — PASS.** `seen` tăng 1→2→3→4 qua 4 `resultId` khác nhau. Guard `useRef` chặn StrictMode double-effect (cùng id mở lại không tăng).

**AC7 — PASS.** `browser.press('Escape')` và `backdrop.click()` đều giữ dialog open.

**AC8 — PASS.** Unit test spectator: `viewer=null` ⇒ title `Đen thắng`/`Trắng thắng`/`Ván kết thúc`, không chứa chữ "Bạn".

**AC9 — PASS (CSSOM).** `@media (prefers-reduced-motion: reduce) { .result-dialog_dialog__… { animation: none } }` hiện trong stylesheet thật.

**AC10 — PASS.** 0 console error. **Lighthouse accessibility 100**, Best Practices 100, SEO 100, `failures: []`.

**Toàn bộ:** `pnpm verify` exit 0 — **16 file, 416 test**, coverage `100/100/100/100`. `lint` + `build` exit 0, `/board` 3,51 kB → 5,15 kB.

**Ranh giới giữ được:** Không ghi DB, không fetch endpoint, không import SDK ads. Chỉ phát callback — story 7-1/7-2/7-5 nối dây sau. I1 không bị phá (shared không import core).

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/shared/result-copy.ts` | Mới | `describeResult(status, viewer, blocksBothEnds, stoneCount)`, `nextFirstPlayer` |
| `src/client/board/ResultDialog.tsx` | Mới | Dialog, focus trap tự viết, `onResultSeen` guard theo resultId |
| `src/client/board/result-dialog.module.css` | Mới | backdrop + tone màu + reduced-motion |
| `src/client/board/Board.tsx` | Sửa | `inactive` ⇒ `inert` + chặn pointer/overlay; KHÔNG render dialog |
| `src/app/board/interactive-preview.tsx` | Sửa | 4 nút giả lập status, nối rematch/home/seen |
| `tests/unit/result-copy.test.ts` | Mới | 20 test — AC1, AC2, AC4, AC8 |

---

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D8: lý do SUY RA từ `GameStatus` (không thêm field vào engine), copy thuần ở `shared/`, góc nhìn là prop, đấu lại đổi bên qua callback, chừa slot ads cho 7-5, focus trap tự viết, Escape/backdrop KHÔNG đóng, `onResultSeen` guard StrictMode, reduced-motion. |
| 2026-11-28 | Triển khai xong. 10/10 AC PASS, 20 test mới (416 tổng), `verify`/`lint`/`build` exit 0. Lighthouse accessibility 100. Sửa spec trước khi code: `RulesetId` không có trong `shared` ⇒ đổi sang `blocksBothEnds: boolean` để giữ I1. Dialog render ở trang, Board chỉ nhận `inactive`. |
