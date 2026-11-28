---
story_key: '1-6'
epic_key: 'E1'
title: 'engine — applyMove + replay + định dạng move_log'
status: review
created: '2026-11-28'
created_by: 'bạn'
project_name: 'CaroDuo'
estimate: '1d'
priority: 'P0'
sprint: 'S1'
depends_on: ['1-5']
blocks: ['1-7', '4-3', '7-4']
ac_verified: '8/8'
test_count: 75
---

# Story: engine — applyMove + replay + định dạng move_log

**Status:** review
**Epic:** E1 — Nền tảng & Engine luật
**Story Key:** 1-6
**Estimate:** 1 ngày (ước lượng gốc 0,5d — xem "Vì sao tăng gấp đôi")

---

## Story (User Story Format)

**Là** người chơi CaroDuo,
**Tôi muốn** mọi nước đi của tôi được kiểm tra đúng luật trước khi ghi xuống, và ván đấu của tôi được dựng lại chính xác từ lịch sử nước đi,
**Để** không ai đi được nước bất hợp lệ, và khi tôi mở lại ván cũ hay mất mạng rồi kết nối lại, bàn cờ hiện ra đúng y như lúc tôi đang chơi.

---

## Bối cảnh — vì sao story này không còn là 0,5 ngày

Epic ghi 0,5d với lý do "detectOutcome đã xong, MoveResult đã khai báo sẵn". Điều đó đúng với `applyMove`. Nhưng khi đọc kỹ `replay`, hai lỗ hổng lộ ra — cả hai đều **không thể bỏ qua** vì chúng là hợp đồng dữ liệu vĩnh viễn (dữ liệu đã ghi xuống DB không sửa lại được):

**1. Mẫu `replay` trong `architecture-decision.md` (P3) hỏng thật.** Code mẫu là:

```ts
moveLog.match(/.{2,3}/g)   // ← SAI
```

Đã chạy thử: `"H8J8H9O15".match(/.{2,3}/g)` → `["H8J","8H9","O15"]`. Regex tham lam cắt sai hoàn toàn. Không phải lỗi đánh máy — `.{2,3}` không thể tách đúng một chuỗi có độ dài thay đổi.

**2. Định dạng `move_log` chưa từng được đặc tả.** Architecture chỉ ghi chú `"H8J8H9..."`. Không nói:
- Mỗi nước 2 hay 3 ký tự?
- Toạ độ 0-based hay 1-based?
- Bàn 19×19 (cột A–S, hàng 1–19) mã hoá thế nào?
- Log bị cắt cụt thì phát hiện ra sao?

`move_log` là **append-only** (I6, cưỡng chế bằng DB trigger) ⇒ định dạng chốt sai thì mọi ván đã ghi sẽ vĩnh viễn không đọc lại được. Đây là quyết định một chiều.

Ngoài ra `replay(moveLog, ruleset)` trong mẫu dựa vào `ruleset.boardSize` — trường đó **không tồn tại** trong `RulesetSpec` (story 1-4 tách board size thành trục riêng `BOARD_SIZES`). Đây là lỗi thứ 3 của code mẫu.

---

## Quyết định thiết kế — định dạng `move_log`

### Chọn: **3 ký tự cố định mỗi nước**, `<cột><hàng 2 chữ số>`, 1-based

```
H08S19A01...
 ││ └┴─ hàng, 2 chữ số, 01..19
 │└──── (không có gì ở giữa)
 └───── cột, chữ cái A..S
```

`H08` = cột H, hàng 8. `S19` = góc dưới-phải bàn 19×19. `A01` = góc trên-trái.

### Vì sao CỐ ĐỊNH 3 ký tự, không phải 2/3 ký tự biến độ dài

| | 2/3 ký tự (`H8`, `J10`) | **3 cố định (`H08`, `J10`)** |
|---|---|---|
| Kích thước 225 nước | ~450–560 ký tự | 675 ký tự |
| Tách chuỗi | cần state machine (đọc chữ → đọc số) | `slice(i, i+3)` |
| **Log bị cắt cụt** | **KHÔNG phát hiện được** | phát hiện ngay (`length % 3`) |
| Kiểm tra tính hợp lệ | phải parse hết mới biết | kiểm tra độ dài trước |

Dòng thứ ba là lý do quyết định. Với biến độ dài, `H8J1` là **nhập nhằng**: đó là nước `J1` hợp lệ, hay `J10` bị cắt cụt? Không có cách nào phân biệt. Một log hỏng sẽ replay thành **ván khác** mà không báo lỗi — loại bug tệ nhất: sai lặng lẽ.

Với độ dài cố định, log cụt bị chặn ngay ở bước kiểm tra độ dài. Đổi 225 byte (0,2 KB mỗi ván) lấy khả năng phát hiện hỏng hóc là đổi chác rõ ràng có lợi.

> Dung lượng: 675 ký tự/ván × 5.000 ván/tuần ≈ 3,4 MB/tuần thay vì 2,8 MB. Không đáng kể so với 37 MB/tháng đã tính.

### Vì sao 1-BASED, không phải 0-based

Toạ độ engine là 0-based (`{row: 0, col: 0}` = góc trên-trái). Nhưng log dùng 1-based vì:
- PRD NFR-A6 viết *"đối thủ vừa đi **H8**"* — người chơi đọc H8, không đọc H7.
- Khi debug bằng `SELECT move_log FROM games`, `H08` đọc được ngay; `H07` phải tự nhẩm "+1".
- Bàn cờ caro truyền thống đánh số từ 1.

**Quy ước chuyển đổi nằm DUY NHẤT ở `notation.ts`.** Không chỗ nào khác được cộng/trừ 1. Off-by-one ở đây sẽ làm mọi ván lệch một ô — và test round-trip sẽ bắt được.

### Vì sao log KHÔNG chứa thông tin "ai đi"

`Move` có trường `player`, nhưng log thì không. Người đi được suy ra từ thứ tự: nước 0 là Đen, nước 1 là Trắng, … (hoặc `state.turn` khi replay).

Đây là **tính chất bảo mật miễn phí**: log **không thể** mã hoá một thứ tự lượt sai. Kẻ tấn công muốn ghi "Trắng đi 2 nước liên tiếp" thì không có cú pháp nào để diễn đạt điều đó — `replay` luôn gán `player = state.turn`, và `applyMove` từ chối nếu lệch. Định dạng dữ liệu tự nó loại bỏ cả một lớp tấn công.

---

## Acceptance Criteria

### AC1 — `applyMove` từ chối khi ván đã kết thúc

**Given** `state.status = 'black_win'`
**When** `applyMove(state, { row: 7, col: 7, player: 'white' }, 'vn')`
**Then** trả `{ ok: false, reason: 'game_over' }`, **không** trả state mới.

### AC2 — `applyMove` từ chối sai lượt

**Given** `state.turn = 'black'`
**When** đi nước của `'white'`
**Then** `{ ok: false, reason: 'not_your_turn' }`.

### AC3 — `applyMove` từ chối ô đã có quân

**Given** ô `(7,7)` đã có quân
**When** đi vào `(7,7)` đúng lượt
**Then** `{ ok: false, reason: 'occupied' }`.

### AC4 — `applyMove` từ chối toạ độ ngoài bàn, kể cả toạ độ không nguyên

**Given** bàn 15×15
**When** đi vào `(-1, 0)`, `(0, -1)`, `(15, 0)`, `(0, 15)`, `(7.5, 7)`, `(NaN, 0)`
**Then** tất cả trả `{ ok: false, reason: 'out_of_bounds' }` — **không throw**, không truy cập mảng ngoài biên.

### AC5 — Nước hợp lệ trả state MỚI, state cũ không bị sửa

**Given** một `GameState` đã `Object.freeze` sâu (bàn, từng hàng, mảng moves)
**When** `applyMove` thành công
**Then**:
- `ok: true`
- `state` mới có quân tại ô vừa đi
- `moves` dài thêm 1, phần tử cuối đúng nước vừa đi
- `turn` đổi sang đối phương
- **state cũ giữ nguyên từng byte** (không throw khi ghi, deep-equal với bản chụp trước đó)
- các **hàng không liên quan dùng chung reference** (structural sharing) — chứng minh bằng `toBe`

### AC6 — `status` và `outcome` ánh xạ đúng

**Given** nước đi tạo ra kết quả
**Then**:

| `detectOutcome` trả | `state.status` | `outcome` |
|---|---|---|
| `win: black` | `'black_win'` | `'win'` |
| `win: white` | `'white_win'` | `'win'` |
| `draw` | `'draw'` | `'draw'` |
| `continue` | `'playing'` | `'continue'` |

**Và** ván đã kết thúc thì `turn` **không** đổi (không có lượt tiếp theo).

### AC7 — `replay` tái tạo CHÍNH XÁC state tuần tự

**Given** một chuỗi nước đi hợp lệ
**When** `replay(log, ruleset, boardSize)` so với việc gọi `applyMove` tuần tự từ `initialState`
**Then** hai state **bằng nhau hoàn toàn** — bàn, `moves`, `turn`, `status`.

**Và** với ván 19×19 dài **225 nước** (bàn đầy, kết thúc `draw` hoặc `win`), round-trip vẫn đúng.

### AC8 — Mã hoá / giải mã round-trip + phát hiện log hỏng

**Given** `encodeMove` / `decodeMove`
**Then**:
- `decodeMove(encodeMove(pos, 15), 15) === pos` cho **mọi** ô của bàn 15×15 (225 ô)
- như nhau cho bàn 19×19 (361 ô)
- `A01` ↔ `{row:0, col:0}`, `O15` ↔ `{row:14, col:14}` (bàn 15), `S19` ↔ `{row:18, col:18}` (bàn 19)

**Và** `replay` **throw** `MoveLogCorruptError` (không trả state sai lặng lẽ) khi:
- độ dài log không chia hết cho 3
- cột ngoài phạm vi bàn (bàn 15 mà gặp `P`, `S`)
- hàng ngoài phạm vi (`00`, `16` trên bàn 15)
- nước đi bị `applyMove` từ chối (ô đã có quân, sai lượt, ván đã kết thúc)

Lỗi phải nêu **vị trí** nước hỏng và **lý do**, để debug được từ log production.

---

## Tasks/Subtasks

> Tổng 1 ngày. Task 1 là định dạng (quyết định một chiều ⇒ làm và test trước), 2–3 là engine, 4–5 là test, 6 là verify.

### Task 1 — `core/rules/notation.ts`: định dạng move_log (0,3d) → AC8

- [ ] `encodeMove(pos, boardSize): string` — 3 ký tự, 1-based
- [ ] `decodeMove(chunk, boardSize): Position` — throw nếu hỏng
- [ ] `parseMoveLog(log, boardSize): Position[]` — kiểm tra `length % 3` trước khi tách
- [ ] `MoveLogCorruptError` — có `index` và `detail`
- [ ] Hằng số `MOVE_CHUNK_LENGTH = 3`, `COLUMN_LETTERS`
- [ ] Ghi rõ trong comment: quy ước 1-based nằm **duy nhất** ở đây

### Task 2 — `core/rules/engine.ts`: `initialState` + `applyMove` (0,3d) → AC1–AC6

- [ ] `initialState(boardSize): GameState` — bàn trống, `turn: 'black'`, `status: 'playing'`, `moves: []`
- [ ] Thứ tự kiểm tra: `game_over` → `out_of_bounds` → `not_your_turn` → `occupied`
- [ ] Kiểm tra `Number.isInteger` cho cả `row` và `col` (bắt `7.5`, `NaN`)
- [ ] Đặt quân bằng **copy hàng bị ảnh hưởng**, chia sẻ các hàng khác
- [ ] Gọi `detectOutcome` **sau** khi đặt quân
- [ ] Ánh xạ `DetectedOutcome` → `GameStatus` + `Outcome`; kết thúc thì **không** đổi `turn`
- [ ] `applyMoveForSpec` (tầng thấp, không guard) + `applyMove` (guard `ImplementedRulesetId`)

### Task 3 — `core/rules/engine.ts`: `replay` (0,15d) → AC7

- [ ] `replay(moveLog, ruleset, boardSize): GameState`
- [ ] `parseMoveLog` → `reduce` qua `applyMoveForSpec`
- [ ] Nước bị từ chối ⇒ throw `MoveLogCorruptError` kèm index + lý do
- [ ] `player` gán từ `state.turn`, **không** đọc từ log

### Task 4 — Test `notation` (0,1d) → AC8

- [ ] Round-trip toàn bộ 225 ô (bàn 15) và 361 ô (bàn 19)
- [ ] Mốc biên: `A01`, `O15`, `S19`, `A15`, `O01`
- [ ] 5 kiểu log hỏng ⇒ `MoveLogCorruptError` với thông báo đúng

### Task 5 — Test `engine` (0,15d) → AC1–AC7

- [ ] 4 lý do từ chối, mỗi lý do ≥ 2 case
- [ ] Deep-freeze state cũ ⇒ chứng minh bất biến
- [ ] `toBe` trên hàng không đổi ⇒ chứng minh structural sharing
- [ ] Bảng ánh xạ status × 4 kết quả
- [ ] `replay` == `applyMove` tuần tự cho 3 ruleset
- [ ] Ván 19×19 225 nước round-trip

### Task 6 — Verify + đóng AQ4 (0,1d) → AC1–AC8

- [ ] `pnpm verify` exit 0
- [ ] Đo thời gian replay 225 nước (AQ4 chưa có câu trả lời)
- [ ] Sửa code mẫu P3 trong `architecture-decision.md` (regex hỏng + `ruleset.boardSize`)
- [ ] Ghi bảng bằng chứng từng AC

---

## Dev Notes

### Thứ tự kiểm tra trong `applyMove` — và vì sao

```
1. game_over       ← ván đã xong, mọi thứ khác vô nghĩa
2. out_of_bounds   ← toạ độ vô lý; PHẢI trước khi chạm mảng
3. not_your_turn   ← ai được đi
4. occupied        ← ô trống hay không
```

**`out_of_bounds` phải đứng trước `occupied`** vì lý do an toàn: `board[20][0]` là `undefined`, `.map` trên đó sẽ throw. Kiểm tra biên trước là bắt buộc về mặt kỹ thuật, không phải thẩm mỹ.

**`not_your_turn` trước `occupied`**: khi client lệch state, nó cần biết "phải resync" hơn là "ô này có quân". Cả hai đều dẫn tới resync, nhưng `not_your_turn` nói đúng bản chất vấn đề.

### Structural sharing — vì sao chỉ copy một hàng

`Board` là `ReadonlyArray<ReadonlyArray<Cell>>`. Đặt một quân chỉ đổi **một** hàng:

```ts
const board = state.board.map((row, r) =>
  r === move.row ? [...row.slice(0, move.col), move.player, ...row.slice(move.col + 1)] : row,
)
```

Hàng không đổi giữ **nguyên reference**. Với client React, điều này cho phép `React.memo` trên từng hàng bỏ qua 14/15 hàng khi render — không phải tối ưu sớm, mà là hệ quả tự nhiên của bất biến. Test AC5 dùng `toBe` để khẳng định điều này, nếu ai đó đổi sang deep-clone toàn bàn thì test đỏ.

### `detectOutcome` gọi SAU khi đặt quân

`detectOutcome` giả định bàn **đã có** quân của `move` (xem docstring story 1-5). Nếu gọi trước khi đặt, nó sẽ đếm thiếu một quân ⇒ mọi ván đều `continue` và không bao giờ có người thắng. Đây là lỗi dễ mắc nhất khi viết `applyMove` — đã ghi rõ trong `project-state.yaml` từ story 1-5.

### Ván kết thúc thì `turn` không đổi

`turn` nghĩa là "ai đi tiếp". Ván đã xong thì không có "tiếp". Giữ `turn` là bên vừa đi sẽ khiến UI hiện "đến lượt bạn" trên màn hình kết quả.

### Vì sao `replay` THROW thay vì trả `Result`

`applyMove` trả `Result` vì nước đi sai là **luồng bình thường** (người chơi chạm nhầm). `replay` thì khác: log đã ghi xuống DB, append-only, có trigger bảo vệ. Nếu replay gặp nước không hợp lệ, nghĩa là **dữ liệu hỏng** — bug ở tầng ghi, migration sai, hoặc can thiệp trực tiếp vào DB. Đó là lỗi hệ thống, không phải lỗi người dùng, và phải nổi lên ầm ĩ chứ không được nuốt.

Nuốt lỗi ở đây sẽ tạo ra đúng loại bug tệ nhất: người chơi mở lại ván cũ và thấy **bàn cờ khác** với ván họ đã chơi, không có thông báo gì.

### `replay` nhận `boardSize` riêng

`RulesetSpec` **không có** `boardSize` — story 1-4 tách board size thành trục độc lập (`BOARD_SIZES = [15, 19]`). Code mẫu trong architecture doc giả định `ruleset.boardSize` tồn tại; đó là tàn dư của kiểu `Ruleset` phẳng cũ. Chữ ký đúng là:

```ts
replay(moveLog: string, ruleset: ImplementedRulesetId, boardSize: BoardSize): GameState
```

### Ảnh hưởng tới story sau

- **Story 1-7** (test suite R1–R8): dùng `applyMove` để dựng thế cờ thay vì đặt quân tay.
- **Story 4-3** (WS handler): mọi nước đi từ client đi qua `applyMove`; `reason` serialize thẳng ra WS.
- **Story 7-4** (replay viewer): `replay` cho state tại từng bước bằng cách replay tiền tố `log.slice(0, i * 3)`.

---

## Dev Agent Record

**Implementation Plan:**

1. **Viết story trước khi code** — hai quyết định phải chốt trước vì chúng là một chiều: định dạng `move_log` (3 ký tự cố định, 1-based) và thứ tự kiểm tra trong `applyMove`.
2. `notation.ts` — định dạng + `MoveLogCorruptError`, làm trước và test exhaustive (round-trip toàn bộ 225 + 361 ô).
3. `engine.ts` — `initialState` → `rejectionFor` → `applyMoveForSpec` → `applyMove` → `replayForSpec` → `replay`.
4. Test `notation` (29 test), test `engine` (46 test).
5. Verify + chạy trên `dist/` thật.
6. Sửa code mẫu hỏng trong `architecture-decision.md` (P1 `applyMove`, P3 `replay`).

**Debug Log:**

1. **Phát hiện code mẫu `replay` trong architecture HỎNG thật, không phải lỗi đánh máy.**
   Chạy `"H8J8H9O15".match(/.{2,3}/g)` → `["H8J","8H9","O15"]`. Regex tham lam cắt sai hoàn toàn. Không có regex nào tách đúng chuỗi có độ dài biến đổi mà không có phân cách. Ngoài ra `ruleset.boardSize` không tồn tại trong `RulesetSpec`. Đã thay bằng đặc tả đầy đủ trong P3.

2. **`applyMove` mẫu trong P1 có 4 lỗi.** Thiếu tham số `player` cho `detectOutcome`; `status: outcome` sai kiểu (`DetectedOutcome` ≠ `GameStatus`); không kiểm `out_of_bounds`; đổi `turn` cả khi ván kết thúc. Đã sửa.

3. **Test 225 nước của tôi sai: thứ tự row-major tạo đường chéo thắng.**
   Điền bàn theo thứ tự hàng, Đen nhận các ô chỉ số chẵn ⇒ đường chéo `(0,4),(1,3),(2,2),(3,1),(4,0)` toàn chẵn ⇒ Đen thắng ở nước 76, nước 78 bị `game_over`. Engine đúng, test sai.
   ⇒ Viết `safeGameOrder` dùng mẫu `((row + 2*col) % 4) < 2`, kiểm cả 4 hướng: ngang đổi màu mỗi ô (tối đa 1 liền), dọc/chéo tối đa 2 liền. Không hướng nào đạt 5.

4. **Phát hiện về LUẬT, không phải về code: `OXXXXXO` chỉ đạt được bằng cách ĐIỀN VÀO GIỮA.**
   Nếu Đen đi 5 quân liền từ một phía, ở nước thứ 5 vị trí đã là `OXXXXX_` — VN tuyên bố **thắng ngay** (R2), Trắng không kịp chặn đầu thứ hai. Test đầu tiên của tôi đi theo cách đó và bị `game_over` — engine đúng.
   Đây là lý do thực tế "chặn hai đầu" hiếm gặp, và cũng là lý do luật VN cần `scan: 'five-subsegment'`. Đã viết thành 2 test đối chứng: `OXXXXXO` (VN tiếp tục) và `OXXXXX_` (VN thắng ngay).

5. **Test `OXXXXXO` phải dựng qua thế trung gian `OXX_XXO`.** Đặt 4 quân Đen với lỗ ở giữa, Trắng chặn hai đầu, rồi Đen điền lỗ. Không có cách nào khác để đạt thế cờ này trong luật VN.

**Completion Notes:**

Toàn bộ AC đạt. `pnpm verify` exit 0 với **246 test pass** (tăng từ 171 → 246; story này thêm 75 test).

| AC | Kết quả | Bằng chứng |
|---|---|---|
| **AC1** | ✅ PASS | `game_over` cho ván đã thắng. Test khẳng định nó **thắng mọi lý do khác** (ngoài bàn, sai lượt, ô có quân đều trả `game_over` khi ván xong). |
| **AC2** | ✅ PASS | `not_your_turn` cho cả 2 chiều (Trắng đi trước, Đen đi 2 lần liên tiếp). Test khẳng định `not_your_turn` **đứng trước** `occupied`. |
| **AC3** | ✅ PASS | `occupied` cho ô có quân mình và quân địch. Ô trống kế bên vẫn đi được. |
| **AC4** | ✅ PASS | 6 nhóm case: âm, bằng/vượt kích thước, **không nguyên** (`7.5`, `0.1`), `NaN`, `Infinity`, `-0`. Test riêng: bàn 19 nhận `(18,18)` mà bàn 15 từ chối. Không throw với input rác. |
| **AC5** | ✅ PASS | State cũ **deep-freeze** (mọi mảng/object) ⇒ `applyMove` không throw ⇒ chứng minh không ghi. `structuredClone` so sánh sau 3 nước. **Structural sharing bằng `toBe`**: 14/15 hàng giữ nguyên reference, hàng bị ảnh hưởng là mảng mới nhưng nội dung các ô khác giữ nguyên. `moves` là mảng mới. |
| **AC6** | ✅ PASS | Bảng ánh xạ đủ 4 trường hợp: `black_win`+`win`, `white_win`+`win`, `playing`+`continue`, `draw`+`draw`. **Ván kết thúc ⇒ `turn` không đổi** (test riêng). Differentiator kiểm ở tầng status: `OXXXXXO` ⇒ VN `playing`, Standard/Free-style `black_win`; `OXXXXX_` ⇒ VN `black_win`. |
| **AC7** | ✅ PASS | `replay == applyMove tuần tự` cho **cả 3 ruleset**, so `toEqual` toàn state. Log rỗng ⇒ `initialState`. Ván đã thắng ⇒ status tái tạo. **361 nước (bàn đầy) ⇒ `draw`**. Log hỏng ⇒ `MoveLogCorruptError` kèm **chỉ số nước** (test nước 2 trùng ô). `player` lấy từ `state.turn`, không đọc log. |
| **AC8** | ✅ PASS | Round-trip **toàn bộ 225 ô** bàn 15 và **toàn bộ 361 ô** bàn 19; mọi mã 3 ký tự; số mã duy nhất = số ô. Mốc biên `A01`/`O15`/`S19`/`H08`(→`(7,7)`). Log cụt bị chặn **trước** khi parse. 8 kiểu dữ liệu hỏng ⇒ lỗi có tên + chỉ số. |

**Đo thật — AQ4 đã có câu trả lời:**

```
[perf] replay 225 nước bàn 19×19: 0.73–1.13ms, log 675 ký tự
[perf] replay 361 nước bàn 19×19: 0.97–1.92ms, log 1083 ký tự
```

Ván 19×19 **đầy hoàn toàn** replay dưới **2ms**. Không cần nén, không cần đổi định dạng. Giới hạn `move_count BETWEEN 0 AND 361` của DB là dư.

**Chạy trên `dist/` thật (không phải chỉ trong test):**

```
log        : H08I09I08J09J08K09K08L09L08 (27 ký tự)
status     : black_win
replay     : status=black_win, moves=9
bàn khớp   : true
moves khớp : true

bắt lỗi : H08I0     → độ dài 5 không chia hết cho 3 — log bị cắt cụt
bắt lỗi : H08H08    → nước (7,7) bị từ chối: occupied
bắt lỗi : P05A01    → cột "P" ngoài bàn 15×15 (hợp lệ: A..O)
```

**Chưa verify / giới hạn đã biết:**
- Renju: `applyMove` chỉ nhận `ImplementedRulesetId` nên `'renju'` không truyền vào được. `applyMoveForSpec`/`replayForSpec` xử lý được spec bất kỳ, nhưng nước cấm 3-3/4-4 chưa có logic (story 1-8).
- Swap2: `initialState` luôn cho Đen đi trước. Giao thức Swap2 cần `initialState` riêng (story 1-9).
- `move_log` chưa có test với dữ liệu thật từ PostgreSQL — `move_count` và `move_log` phải khớp nhau, nhưng chưa có trigger/CHECK cưỡng chế điều đó. Cân nhắc ở story 4-x khi viết `repo/games.ts`.
- Hiệu năng đo trên máy dev (Node v26.13.1, Windows). Trên CX22 (2 vCPU) có thể chậm 2–3×, vẫn dư rộng.

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/core/rules/notation.ts` | Mới | `encodeMove`, `decodeMove`, `parseMoveLog`, `moveLogLength`, `MoveLogCorruptError`, `validColumns` |
| `src/core/rules/engine.ts` | Mới | `initialState`, `applyMove`, `applyMoveForSpec`, `replay`, `replayForSpec`, `moveLogLength` |
| `tests/unit/notation.test.ts` | Mới | AC8 (29 test) — round-trip toàn bộ 225 + 361 ô |
| `tests/unit/engine.test.ts` | Mới | AC1–AC7 (46 test) — deep-freeze, `toBe` structural sharing, replay 361 nước |
| `_vibekitvn-output/planning-artifacts/architecture-decision.md` | Sửa | Sửa code mẫu P1 `applyMove` + P3 `replay` (cả hai đều hỏng); AQ4 → đã trả lời |

---

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt định dạng `move_log` 3 ký tự cố định, 1-based. Ước lượng 0,5d → 1d vì code mẫu `replay` trong architecture hỏng và định dạng chưa được đặc tả. |
| 2026-11-28 | **Implement xong**, status → `review`. 75 test mới (246 tổng). AC1-AC8 PASS. AQ4 đã trả lời: replay 361 nước < 2ms. Phát hiện `OXXXXXO` chỉ đạt được bằng cách điền vào giữa. |
| 2026-11-28 | **Đính chính (story 1-7):** con số "246 tổng" ở trên **sai 23** — thực tế sau story này là **223**. Nguyên nhân: story 1-2 ghi "29 test" nhưng `tests/integration/eslint-boundaries.test.mjs` chỉ có 6 `it()`; 29 là số assertion bên trong. 75 test mới của story này vẫn đúng (46 engine + 29 notation). |
