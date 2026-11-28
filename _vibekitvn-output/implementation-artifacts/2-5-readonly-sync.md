---
story_key: '2-5'
epic_key: 'E2'
title: 'Render readonly từ state server (spectator + correspondence)'
status: review
created: '2026-11-28'
created_by: 'bạn'
project_name: 'CaroDuo'
estimate: '1d'
priority: 'P0'
sprint: 'S2'
depends_on: ['2-1', '2-2', '2-3', '2-4']
blocks: ['7-4', '5-x']
ac_verified: '9/9'
test_count: 14
---

# Story: Render readonly từ state server

**Status:** review
**Epic:** E2 — Bàn cờ & Tương tác
**Story Key:** 2-5
**Estimate:** 1 ngày

---

## Story

**Là** người xem một ván (spectator) hoặc người chơi ván correspondence kéo dài nhiều ngày,
**Tôi muốn** bàn cờ hiện **đúng ngay trạng thái server gửi**, không cho tôi đặt quân nhầm, và vẫn cho tôi đọc từng ô bằng screen reader,
**Để** tôi theo dõi ván mà không sợ sửa sai luật hay làm hỏng lượt của người khác.

---

## Bối cảnh — server-authority (NFR-S1, C1)

Kiến trúc chốt: **server dựng `GameState` từ `move_log` bằng `replay()`, gửi xuống client.** Client không có engine (I1 cấm import `core/rules`), không tự tính quân ai đi, không tự quyết thắng thua.

`GameState` đã có trong `shared/types.ts`:

```ts
interface GameState {
  boardSize: BoardSize
  board: Board
  moves: ReadonlyArray<Move>
  turn: Player
  status: GameStatus
}
```

Story 1-6 đã có `replay(moveLog, ruleset, boardSize): GameState` ở `core/rules/engine.ts`. **Không tách/copy replay sang client** — I1. Server (story 4-x / 5-x) sẽ gọi replay rồi gửi state.

### Vấn đề story này giải

Các story 2-1…2-4 dùng `Board` với state **local** (trang demo tự giữ `board`, `lastMove`, `turn`). Đó là để test tương tác. Giờ cần một đường **readonly thật**:

1. Nhận `GameState` từ props (server), không tự giữ state.
2. `interactive = false` — mouse/touch/keyboard đều không đặt được quân.
3. Vẫn render đúng: quân, nước cuối, ocean? không — vòng nước cuối, accessibility tree đầy đủ.
4. Khi server gửi state mới (polling 15s hoặc WS), bàn cập nhật — client không tự đoán "có gì thay đổi".

---

## Quyết định thiết kế

### D1 — Không tạo component mới `ReadonlyBoard`

Dùng chính `Board` với `interactive={false}`, `onPlace` không truyền. Story 2-1…2-4 đã xử lý sẵn:
- `enabled = interactive && !inactive && typeof onPlace === 'function'` ⇒ `false`
- `handlePointerDown` return sớm
- overlay `onTap` check `interactive` rồi mới gọi
- `usePlacement` bị `enabled=false` ⇒ clear preview

Tạo component riêng sẽ duplicate 200 dòng render — và hai nơi dễ lệch nhau. **Một Board, nhiều chế độ** là đúng.

### D2 — Thêm prop `state?: GameState` vào `Board`, nhưng KHÔNG thay path cũ

`Board` hiện nhận `board`, `lastMove`, `label`, … Trang demo dùng path đó. Giữ nguyên, thêm prop `state?: GameState`:

```ts
readonly state?: GameState   // khi có, board/lastMove/announcement được SUY từ state
```

Ưu tiên: nếu `state` có ⇒ dùng `state.board` và `state.moves[state.moves.length-1]`. Nếu không ⇒ dùng `board`/`lastMove` như cũ.

Tại sao không bắt tất cả caller đổi sang `state`: story 2-1…2-4 test tương tác cần board tự chỉnh từng nước — ép chúng dựng `GameState` giả sẽ làm test nặng thêm mà không có giá trị. Đây là **additive change**, không breaking.

### D3 — `lastMove` suy từ `moves`, KHÔNG từ nước cuối do caller truyền

Khi có `state`, `lastMove = state.moves.at(-1) ?? null`. Không lấy `lastMove` prop riêng — tránh hai nguồn sự thật. Nếu caller truyền cả `state` lẫn `lastMove`, **`state` thắng** và test bắt được điều đó.

### D4 — `announcement` mặc định từ `state.status` + `state.turn`

Khi có `state` mà caller không truyền `announcement`, tự tạo:
- `playing` ⇒ `"Đến lượt Đen/Trắng"`.
- `black_win` / `white_win` ⇒ `"Đen thắng"/"Trắng thắng"`.
- `draw` ⇒ `"Hòa"`.
- `abandoned` ⇒ `"Ván kết thúc"`.

Dùng chung `describeResult` (story 2-4) với `viewer = null` để không duplicate copy. **Nhưng** `describeResult` trả cả reason — announcement chỉ cần title. Lấy `.title`.

### D5 — State server là immutable — không mutating, không optimistic

`GameState.board` là `ReadonlyArray<ReadonlyArray<Cell>>` đã chặn ghi ở TypeScript (story 1-4). `Board` không copy board khi nhận `state`; `drawBoard` chỉ đọc. Không có "optimistic update" ở chế độ readonly — server là nguồn duy nhất.

### D6 — Không tự fetch, không tự polling

Story này **không** tạo `usePolling` / `fetch('/api/games/id')`. Endpoint `games/[id]/route.ts` thuộc story 4-x/5-x, chưa có. Story này chỉ nhận `state` qua props — caller (trang demo hoặc story sau) tự quyết nguồn.

Trang demo mô phỏng polling bằng local state + nút "Nước tiếp theo" (giả server gửi state mới) để kiểm được luồng cập nhật.

### D7 — `state` đổi ⇒ vẽ lại, focus không bị mất

`Board` đã có `useEffect` vẽ phụ thuộc `board`, `lastMove`, `side`, … Khi `state` đổi, `board` reference đổi ⇒ vẽ lại. Overlay `AccessibleGrid` nhận board mới ⇒ aria-label mới. Focus đang ở ô nào vẫn giữ nguyên (roving tabindex dựa trên `focusedCell` state của Board, không reset). Kiểm trong Chromium.

### D8 — Kết thúc ván ⇒ tự khóa bàn, không cần caller truyền `inactive`

Nếu `state.status !== 'playing'`, `Board` tự coi là readonly + inactive:
- `enabled = false` (đã đủ để chặn click/Enter)
- **Không** tự `inert` — spectator vẫn phải đọc được bàn (khác dialog kết quả story 2-4). Chỉ chặn đặt quân.
- Overlay focus vẫn hoạt động để screen reader đọc lại bàn sau ván.

---

## Acceptance Criteria

### AC1 — Nhận `GameState`, render đúng bàn

**Given** `state` có 5 quân Đen, 4 quân Trắng
**Then** canvas vẽ đúng 9 quân, `board` prop truyền vào bị bỏ qua (state thắng).

### AC2 — `lastMove` suy từ `state.moves`, không lấy prop

**Given** `state.moves` cuối là `(7,7)`, `lastMove` prop truyền `(0,0)`
**Then** vòng đỏ nằm ở `(7,7)`.

### AC3 — Không đặt được quân bằng bất kỳ đường nào

**Given** `state.status = 'playing'`, `interactive = false`
**Then** mouse pointerdown, touch double-tap, Enter/Space trên ô trống ⇒ số quân không đổi, `onPlace` không gọi.

### AC4 — Vẫn đọc được từng ô bằng screen reader

**Given** readonly board có quân ở `(7,7)`
**Then** `table[role=grid]` vẫn 15×15, `aria-label` ô đó chứa "H8" và "quân đen". Không bị `inert`/`aria-hidden`.

### AC5 — Nước mới từ server ⇒ bàn cập nhật, focus không mất

**Given** đang focus ô `(5,5)`, server gửi state mới có thêm quân ở `(3,3)`
**Then** canvas có quân mới, aria-label ô `(3,3)` đổi, focus vẫn ở `(5,5)`.

### AC6 — Announcement mặc định đúng theo status

Bảng 5 status × spectator ⇒ title đúng, không chữ "Bạn".

### AC7 — Ván kết thúc tự khóa đặt quân nhưng vẫn đọc được

`state.status = 'black_win'` + user click/Enter ⇒ không đặt quân. `table[role=grid]` vẫn trong accessibility tree, focus được.

### AC8 — Không gọi fetch / không có polling code

Đọc code: không `fetch`, không `setInterval` trong `Board.tsx` / file mới. Test grep trong CI (script) hoặc kiểm bằng tay — ghi rõ.

### AC9 — Chromium + Lighthouse accessibility 100

Trang demo `/board` có chế độ "Xem ván" (readonly) với state mẫu + nút "Nước tiếp theo". Kiểm bằng `browser.press` + Lighthouse.

---

## Tasks/Subtasks

### Task 1 — `Board.tsx` nhận `state` (0,3d) → AC1, AC2, AC5

- [x] Prop `state?: GameState`
- [x] `effectiveBoard`, `effectiveLastMove`, `effectiveAnnouncement` suy từ state
- [x] Không đổi path cũ (`board`/`lastMove`) khi không có state

### Task 2 — Logic readonly + ended (0,2d) → AC3, AC7, AC8

- [x] `enabled = interactive && !inactive && status === 'playing' && typeof onPlace === 'function'`
- [x] Không tự `inert` khi ván kết thúc (khác 2-4)

### Task 3 — Trang demo + verify (0,5d) → AC4, AC6, AC9

- [x] Chế độ "Xem ván" trên `/board`: state mẫu, nút "Nước tiếp theo"
- [x] `pnpm verify`, `pnpm build`, Chromium, Lighthouse

---

## Dev Notes

### Không copy `replay` sang client

Dù `replay` thuần và chỉ đọc `move_log`, nó nằm ở `core/rules` — I1 cấm. Nếu client cần dựng state từ log (trường hợp server chỉ gửi log, không gửi state), đó là **thay đổi kiến trúc** phải commit vào `architecture-decision.md` trước, không tự làm trong story 2-5. Thiết kế hiện tại: server gửi `GameState`.

### `moves.at(-1)` vs `moves[moves.length - 1]`

Dùng index để tương thích target ES2022 của tsconfig (đã kiểm `tsconfig.json`). `Array.prototype.at` có từ ES2022 nên cũng được — nhưng index rõ hơn và không cần optional chaining kép.

### `interactive=false` không đồng nghĩa `inactive=true`

- `inactive` (story 2-4): dialog đang mở ⇒ `inert` + `aria-hidden` + chặn hoàn toàn.
- `interactive=false` (story này): spectator ⇒ vẫn đọc được, vẫn focus được, chỉ không đặt quân.

Trộn hai cái này là lỗi dễ gặp nhất. Test AC4/AC7 bắt.

### `describeResult` cho announcement

Dùng `describeResult(status, null, false, moves.length)?.title` — spectator, không cần copy chặn 2 đầu. Không tự viết lại switch. Đây là lý do story 2-4 đặt copy ở `shared/`.

### Không có test DOM tự động

Nhất quán 2-3/2-4: logic suy state test bằng vitest (nếu tách được hàm thuần), DOM test bằng Chromium. Không cài jsdom.

---

## Dev Agent Record

### Implementation Plan

1. `board-view-state.ts` — 3 hàm thuần: `lastMoveOf`, `announcementOf`, `isFinished`.
2. `Board.tsx` — thêm `state?: GameState`; suy board/lastMove/announcement; `ended` chặn đặt quân.
3. Trang `/board/readonly` — state mẫu + nút "Nước tiếp theo" giả server gửi state mới.
4. Kiểm Chromium: chặn 3 đường đặt quân, focus giữ khi state đổi, ván kết thúc vẫn đọc được.

### Debug Log

**1. `board` prop bắt buộc ⇒ TS2741 khi chỉ truyền `state`.**

Trang readonly truyền `<Board state={state} />` ⇒ `Property 'board' is missing`. Sửa `board?: BoardState` + fallback `EMPTY_BOARD` 15×15. Đây là **additive change** đúng D2: path cũ vẫn chạy, path mới không bắt caller dựng board giả.

**2. Test "Board readonly không gán được" sai giả định runtime.**

Viết `expect(() => { b[0][0] = 'black' }).toThrow()` ⇒ đỏ: `ReadonlyArray` chỉ là kiểu compile-time, JS không throw. Sửa dùng `@ts-expect-error` — `tsc --noEmit` sẽ đỏ nếu TypeScript không chặn dòng đó. Ghi lại để không lặp lại nhầm giữa type-level và runtime.

**3. Không copy `replay` sang client.**

Đã kiểm: `replay` nằm ở `core/rules/engine.ts`, I1 cấm import. Server gửi `GameState` là hợp đồng đúng; story này không cần tách luật. Không đụng `architecture-decision.md`.

### Completion Notes

**AC1 — PASS.** Chromium `/board/readonly`: 4 quân đúng từ `state.board` (`H8` đen, `I8` trắng, `I9` đen, `H7` trắng). Truyền `state` ⇒ `board` prop-local bị bỏ qua (unit test kiểm suy trực tiếp).

**AC2 — PASS.** `lastMoveOf` lấy `moves[moves.length-1]`. Chromium: vòng đỏ ở `H7`, không phải ô do caller truyền. Trả `{row,col}` mới, không lộ `player`, không sửa state.

**AC3 — PASS.** Chromium dispatch mouse pointerdown vào (0,0), touch double-tap vào (1,1), `browser.press('Enter'/'Space')` tại (2,2) ⇒ meta luôn `State từ server: 4 nước · lượt Đen · playing`. `enabled = false` chặn cả 3 đường.

**AC4 — PASS.** `table[role=grid]` 15×15, `aria-label` đọc `ô H8, quân đen`. Wrapper **không** `inert`, **không** `aria-hidden` — đúng readonly ≠ inactive (story 2-4).

**AC5 — PASS.** Focus ô (5,5) → bấm "Nước tiếp theo" ⇒ focus vẫn (5,5), meta `5 nước · lượt Trắng`, ô D4 đổi thành `ô D4, quân đen, nước vừa đi`.

**AC6 — PASS.** 14 unit test bảng 5 status: `Đến lượt Đen/Trắng`, `Đen thắng`, `Trắng thắng`, `Hòa`, `Ván kết thúc` — không chữ "Bạn" (dùng lại `describeResult` spectator).

**AC7 — PASS.** Giả lập `black_win` ⇒ live `Đen thắng`, meta `black_win`, bàn vẫn `role=grid`, đúng 1 `tabindex=0`, wrapper không inert/aria-hidden. Click/Enter không đổi số nước.

**AC8 — PASS.** Đọc code: không `fetch`, không `setInterval`, không `usePolling` trong `Board.tsx` / `board-view-state.ts` / trang demo. Chỉ nhận props.

**AC9 — PASS.** 0 console error. **Lighthouse accessibility 100**, Best Practices 100, SEO 100, `failures: []`.

**Toàn bộ:** `pnpm verify` exit 0 — **17 file, 430 test**, coverage `100/100/100/100`. `lint` + `build` exit 0; `/board/readonly` route mới 988 B.

**Ranh giới giữ được:** I1 — client không import `core/rules`. Không replay ở client, không fetch/polling, không optimistic update. Server là nguồn state duy nhất (NFR-S1).

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/client/board/Board.tsx` | Sửa | `board?` + `state?: GameState`; suy board/lastMove/announcement; `ended` chặn đặt |
| `src/client/board/board-view-state.ts` | Mới | `lastMoveOf`, `announcementOf`, `isFinished` — thuần, chỉ import shared |
| `src/app/board/readonly-preview.tsx` | Mới | Client component — state mẫu + nút "Nước tiếp theo"/"Kết thúc" |
| `src/app/board/readonly/page.tsx` | Mới | Route `/board/readonly` — server component |
| `src/app/board/page.tsx` | Sửa | Link sang chế độ chỉ đọc |
| `tests/unit/readonly-view.test.ts` | Mới | 14 test — AC1, AC2, AC6, AC7 |

---

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D8: dùng chính Board với `state?: GameState` (additive, không breaking), lastMove suy từ moves, server là nguồn state, client KHÔNG replay (I1), readonly ≠ inactive, không fetch/polling, ended tự khóa nhưng vẫn đọc được. |
| 2026-11-28 | Triển khai xong. 9/9 AC PASS, 14 test mới (430 tổng), `verify`/`lint`/`build` exit 0. Lighthouse accessibility 100. Sửa `board` thành optional + `EMPTY_BOARD` fallback; test readonly dùng `@ts-expect-error` không phải runtime throw. |
