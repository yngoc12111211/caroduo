---
story_key: '1-7'
epic_key: 'E1'
title: 'Test suite luật — bảng chân lý R1–R8 + cưỡng chế coverage'
status: review
created: '2026-11-28'
created_by: 'bạn'
project_name: 'CaroDuo'
estimate: '1d'
priority: 'P0'
sprint: 'S1'
depends_on: ['1-6']
blocks: ['2-1']
ac_verified: '7/7'
test_count: 35
---

# Story: Test suite luật — bảng chân lý R1–R8 + cưỡng chế coverage

**Status:** review
**Epic:** E1 — Nền tảng & Engine luật
**Story Key:** 1-7
**Estimate:** 1 ngày (**ước lượng gốc 3d — xem "Vì sao giảm còn 1d"**)

---

## Story (User Story Format)

**Là** người duy nhất bảo trì CaroDuo,
**Tôi muốn** có một bảng chân lý duy nhất mà mỗi dòng là một điều luật trong PRD, và một cổng CI không cho phép coverage tụt,
**Để** khi tôi sửa engine ở tháng thứ 6 (thêm Renju, tối ưu, refactor), tôi biết ngay mình vừa làm hỏng luật nào — chứ không phải phát hiện qua review trên App Store.

---

## Bối cảnh — AC gốc đã đạt TRƯỚC khi story này bắt đầu

Story này được ước lượng 3 ngày với hai AC:

> 100% coverage trên `detect-outcome.ts`; ≥ 32 test case

Đo thật sau story 1-5:

```
-------------------|---------|----------|---------|---------|
File               | % Stmts | % Branch | % Funcs | % Lines |
-------------------|---------|----------|---------|---------|
detect-outcome.ts  |     100 |      100 |     100 |     100 |
-------------------|---------|----------|---------|---------|
```

**44 test, 100% ở cả bốn chiều.** AC đã đạt — nhưng đạt **một cách tình cờ**: không có `vitest.config`, không có ngưỡng coverage, không có gì cưỡng chế. Ngày mai thêm một nhánh `if` mà quên test, con số tụt xuống và **không ai biết**.

Vậy 3 ngày kia nên dùng vào đâu? Đo tiếp toàn bộ `src/core/`:

```
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered
-------------------|---------|----------|---------|---------|----------
detect-outcome.ts  |     100 |      100 |     100 |     100 |
engine.ts          |     100 |      100 |     100 |     100 |
notation.ts        |   97.72 |    97.14 |     100 |   97.72 | 207-208
rulesets.ts        |     100 |      100 |     100 |     100 |
```

Ba lỗ hổng thật, và đó là nội dung của story này:

**1. Coverage không được cưỡng chế.** Không có `vitest.config.ts`, không có `thresholds`. AC "100%" hiện là **ảnh chụp một thời điểm**, không phải một cổng.

**2. Có một nhánh chết trong `notation.ts` (dòng 207-208).** `decodeMove` chỉ ném `MoveLogCorruptError`, nên `throw error` không bao giờ chạy. Đây là code chết — và `pnpm lint` **không bắt được** vì dự án không cấu hình `no-unused-vars`.

**3. R7 và R8 không có test.** `detect-outcome.ts` không biết R7 (Đen đi trước) hay R8 (bàn 19 cùng luật) — hai điều này nằm ở `engine.ts` và ở cách gọi. Tôi vừa kiểm R8 bằng script nháp và nó đúng, nhưng **không có gì trong suite** bảo vệ nó. Ai đó thêm `if (boardSize === 15)` vào engine là mất R8 mà CI vẫn xanh.

---

## Vì sao giảm 3d → 1d

| Việc | Ước lượng gốc | Thực tế |
|---|---|---|
| Viết test R1–R8 × 3 ruleset | 2d | **Đã có** ở story 1-5 (44 test) |
| Viết test edge case (overline, chặn 1/2 đầu, bàn đầy, double threat) | 1d | **Đã có** ở story 1-5 (AC4, AC5, AC6) |
| Cưỡng chế coverage | — | **Chưa có** ← story này |
| Bảng chân lý table-driven | — | **Chưa có** ← story này |
| R7/R8 là test hạng nhất | — | **Chưa có** ← story này |
| Dọn nhánh chết | — | **Chưa có** ← story này |

Story 1-5 làm nhiều hơn dự kiến vì phải chứng minh từng AC bằng bằng chứng cụ thể. Kết quả là 3 ngày test của 1-7 đã được trả trước. Giữ nguyên 3d sẽ là **làm lại việc đã làm** — và test trùng lặp có hại: chúng làm bộ test chậm, khó đọc, và tạo cảm giác an toàn giả.

Phần còn thiếu thì thật, và đáng 1 ngày.

---

## Giá trị thật của story này

Sau story này, `tests/unit/rules-truth-table.test.ts` là **tài liệu sống của luật CaroDuo**:

```ts
const TABLE = [
  { rule: 'R1', board: [...'.XXXXX...'], vn: 'win', standard: 'win', freestyle: 'win' },
  { rule: 'R3', board: [...'OXXXXXO..'], vn: 'continue', standard: 'win', freestyle: 'win' },
  // ...
]
```

Mỗi dòng đọc như một dòng trong PRD §8.0. Người mới vào dự án đọc file này hiểu luật trong 2 phút, không cần đọc engine. Và khi ai đó sửa `detect-outcome.ts`, dòng nào đỏ là **biết ngay luật nào vừa hỏng** — không phải đọc hơn 250 test để đoán.

Đây là khác biệt giữa "có nhiều test" và "có test nói được điều gì".

---

## Acceptance Criteria

### AC1 — Bảng chân lý R1–R8, mỗi dòng là một điều luật PRD

**Given** `tests/unit/rules-truth-table.test.ts`
**Then** có bảng dữ liệu mà **mỗi dòng** ghi rõ `rule: 'R1'…'R8'`, thế cờ vẽ bằng ký tự, và kỳ vọng cho **cả 3 ruleset**.

**Và** mọi dòng của PRD §8.0 đều có ít nhất một dòng trong bảng:

| Luật | Phải có dòng kiểm |
|---|---|
| R1 | hai đầu trống |
| R2 | chặn một đầu (cả hai phía) |
| R3 | chặn hai đầu |
| R4 | overline `_XXXXXX_`, `OXXXXXXO`, `OXXXXXX_`, `_XXXXXXO` |
| R5 | bàn đầy |
| R6 | double threat (ngang+dọc, hai chéo) |
| R7 | Đen đi trước |
| R8 | bàn 19×19 cùng luật R1–R6 |

**Và** test khẳng định **không thiếu luật nào** — đọc danh sách `R1..R8` và kiểm bảng có phủ đủ, để thêm luật R9 vào PRD mà quên test thì CI đỏ.

### AC2 — Coverage được cưỡng chế bởi config, không phải ảnh chụp

**Given** `vitest.config.ts`
**Then** có `coverage.thresholds` cho `src/core/rules/**`:
- statements 100, branches 100, functions 100, lines 100

**Và** `pnpm verify` chạy coverage ⇒ nếu ai thêm nhánh chưa test, **exit ≠ 0**.

**Và** `src/core/rules/types.ts` được loại khỏi coverage (file chỉ có `type`/`interface`, không có code chạy được — 0% ở đây không có nghĩa).

### AC3 — Không còn nhánh chết trong `notation.ts`

**Given** `parseMoveLog` hiện có `throw error` ở dòng 207-208 mà không bao giờ chạy
**Then** nhánh đó bị xoá, và coverage `notation.ts` lên **100%** ở cả bốn chiều.

### AC4 — R7 là test hạng nhất: Đen luôn đi trước

**Given** `initialState(size)` với cả `15` và `19`
**Then** `turn === 'black'`, `moves` rỗng, `status === 'playing'`, bàn toàn `null`.

**Và** nước đầu tiên của Trắng bị từ chối `not_your_turn`.

### AC5 — R8 là test hạng nhất: bàn 19 áp cùng luật R1–R6

**Given** cùng một thế cờ tương đối (cùng khoảng cách tới biên) dựng trên bàn 15 và bàn 19
**Then** `detectOutcome` trả **cùng kết quả** cho cả 3 ruleset, với **mọi** luật R1–R4, R6.

**Và** test khẳng định không có nhánh nào phụ thuộc `boardSize` — bằng cách chạy cả 5 thế cờ then chốt trên bàn 15, 19 **và** một bàn lạ (ví dụ 25) để chắc chắn engine không hardcode.

### AC6 — Bảng chân lý chạy được trên CẢ đường `applyMove`

**Given** mỗi dòng của bảng chân lý
**Then** dựng lại được bằng `applyMove` tuần tự (không chỉ `detectOutcome`), và cho **cùng kết quả**.

Lý do: `detectOutcome` là tầng thấp. Người chơi đi qua `applyMove`. Nếu hai tầng lệch nhau, test `detectOutcome` xanh mà sản phẩm sai.

### AC7 — Test chạy nhanh, không làm chậm CI

**Given** toàn bộ suite
**Then** `tests/unit/rules-truth-table.test.ts` chạy **< 200ms**.

---

## Tasks/Subtasks

### Task 1 — `vitest.config.ts` + cưỡng chế coverage (0,25d) → AC2

- [x] Tạo `vitest.config.ts` với `coverage.provider = 'v8'`
- [x] `coverage.include = ['src/core/rules/**/*.ts']`
- [x] `coverage.exclude` loại `types.ts` (chỉ có kiểu, không có code chạy)
- [x] `thresholds`: 100/100/100/100
- [x] Thêm script `test:coverage`, sửa `verify` dùng nó
- [x] Kiểm chứng **hai chiều**: thêm một nhánh chưa test ⇒ `verify` đỏ; xoá ⇒ xanh

### Task 2 — Dọn nhánh chết `notation.ts` (0,05d) → AC3

- [x] Xoá `if (error instanceof MoveLogCorruptError)` + `throw error` — `decodeMove` chỉ ném đúng loại đó
- [x] Chạy coverage xác nhận `notation.ts` 100%

### Task 3 — `rules-truth-table.test.ts`: bảng + R1–R6 (0,4d) → AC1, AC6

- [x] Kiểu `TruthRow { rule, board, expect: Record<ImplementedRulesetId, string> }`
- [x] Bảng đủ R1–R6, mỗi luật ≥ 2 dòng (trừ R5)
- [x] Chạy mỗi dòng qua `detectOutcome` cho 3 ruleset
- [x] Chạy mỗi dòng qua `applyMove` tuần tự, so cùng kết quả
- [x] Test khẳng định bảng phủ đủ `R1..R8` (không thiếu luật)

### Task 4 — R7 + R8 hạng nhất (0,2d) → AC4, AC5

- [x] `initialState` cho 15 và 19: `turn`, `moves`, `status`, bàn trống
- [x] Trắng đi trước ⇒ `not_your_turn`
- [x] 5 thế cờ then chốt × 3 kích thước (15, 19, 25) × 3 ruleset ⇒ cùng kết quả
- [x] Test khẳng định **không** có `boardSize` trong `detect-outcome.ts` (grep source)

### Task 5 — Verify (0,1d) → AC1–AC7

- [x] `pnpm verify` exit 0 với coverage
- [x] Đo thời gian chạy bảng chân lý
- [x] Ghi bảng bằng chứng từng AC

---

## Dev Notes

### Vì sao 100% branch cho `core/rules` là hợp lý, không phải giáo điều

100% coverage nói chung là mục tiêu xấu: nó khuyến khích viết test cho dòng `default:` không bao giờ chạy, và đo "dòng nào được thực thi" chứ không đo "hành vi có đúng không".

Nhưng `core/rules` là ngoại lệ, vì ba lý do cụ thể:

1. **Đây là differentiator #1 của sản phẩm (D2).** Luật sai thì sản phẩm mất lý do tồn tại — không có "sửa sau".
2. **Code là logic thuần, không I/O, không async, không thời gian.** Mọi nhánh đều có thể test bằng cách dựng một thế cờ. Không có nhánh nào "không test được vì phụ thuộc môi trường".
3. **Bề mặt nhỏ.** 4 file, ~900 dòng. 100% ở đây không đòi hỏi nỗ lực phi lý.

Ở `server/`, `client/` thì **không** đặt ngưỡng này — sẽ phản tác dụng.

### `types.ts` phải loại khỏi coverage

`src/core/rules/types.ts` chỉ chứa `type`/`interface` — sau khi compile không còn code. v8 báo 0% vì không có gì để đếm, không phải vì thiếu test. Đưa vào ngưỡng sẽ làm CI đỏ vĩnh viễn.

### Bảng chân lý phải chạy qua CẢ `applyMove`

`detectOutcome` nhận bàn đã có quân. `applyMove` đặt quân rồi gọi `detectOutcome`. Hai đường có thể lệch nhau nếu `applyMove` đặt sai ô, hoặc gọi `detectOutcome` trước khi đặt. AC6 bắt được điều đó.

Cách dựng: từ thế cờ đích, suy ra thứ tự nước đi (Đen/Trắng xen kẽ), rồi đi tuần tự qua `applyMove` và kiểm `status` cuối cùng.

### R8: kiểm bằng "bàn lạ" 25×25

`BOARD_SIZES` chỉ có `[15, 19]`, nhưng `detectOutcome` nhận `Board` bất kỳ. Nếu ai đó viết `if (board.length === 15)` thì test trên 15 và 19 vẫn xanh — vì cả hai đều là kích thước "hợp lệ". Thêm bàn 25 (ngoài `BOARD_SIZES`, chỉ dùng trong test) để chắc chắn engine không phụ thuộc kích thước.

`detectOutcome` nhận `Board` chứ không nhận `BoardSize`, nên bàn 25 truyền vào được mà không phải ép kiểu. Đây là lợi ích của việc tách `Board` khỏi `BoardSize` ở story 1-4.

### Thế cờ "tương đối" giữa các kích thước

Không thể dùng cùng toạ độ tuyệt đối cho bàn 15 và 19 — biên ở chỗ khác. Dựng thế cờ **giữa bàn** (cách biên ≥ 2 ô) thì mọi kích thước cho cùng kết quả:

```ts
function centredBoard(size: number, runLength: number, blockedLeft: boolean, blockedRight: boolean)
```

Đặt chuỗi ở giữa, hai đầu trống hoặc chặn tuỳ tham số. Với `runLength = 5` và chặn hai đầu, kết quả phải giống nhau trên 15/19/25.

---

## Dev Agent Record

### Implementation Plan

1. `vitest.config.ts` + `test:coverage` + `verify` — biến "100%" từ ảnh chụp thành cổng.
2. Dọn nhánh chết `notation.ts` **bằng cách đổi API**, không bằng cách xoá dòng.
3. `tests/unit/rules-truth-table.test.ts` — bảng dữ liệu R1–R6, mỗi dòng chạy **hai đường** (`applyMove` + `detectOutcome`).
4. R5/R7/R8 thành `describe` riêng (không phải "thế cờ" nên không nằm trong bảng).
5. Đo thời gian, chứng minh cổng coverage chặn **hai chiều**.

### Debug Log

**1. `notation.ts` — nhánh chết không thể xoá bằng cách xoá dòng.**

Code cũ:

```ts
try {
  return decodeMove(chunk, boardSize)
} catch (error) {
  if (error instanceof MoveLogCorruptError) throw error   // ← không bao giờ chạy
  throw error                                              // ← không bao giờ chạy
}
```

Vì `decodeMove` chỉ ném đúng `MoveLogCorruptError`, cả hai dòng là code chết. Xoá `try/catch` thì mất `moveIndex` — `parseMoveLog` cần biết nước thứ mấy hỏng để báo lỗi có nghĩa.

Cách sửa: **đưa `moveIndex` vào tham số `decodeMove`**.

```ts
export function decodeMove(chunk: string, boardSize: number, moveIndex = -1): Position
```

`parseMoveLog` gọi `decodeMove(chunk, boardSize, index)` và **không còn `try/catch` nào**. Nhánh chết biến mất vì không còn chỗ cho nó, không phải vì bị xoá. `notation.ts` lên 100% ở cả bốn chiều.

**2. Bảng chân lý tự bắt được hai lỗi của chính tôi — đúng như thiết kế.**

Assertion "ảnh chụp `pattern` phải khớp bàn thật" không phải hình thức. Nó bắt hai lỗi khi tôi viết bảng:

```
→ [vn] hình vẽ không khớp bàn thật:
  expected '........\n..OOOOO.\n........'
  to be    '........\n.XXXXXo.\n........'
```

Dòng "Trắng thắng" — tôi gán `X` (Đen) cho chuỗi của Trắng. Sửa màu → lộ lỗi thứ hai:

```
→ expected '........\n..OOOOO.\n........'
  to be    '........\n.XOOOOO.\n........'
```

Thiếu quân chặn của Đen ở `(7,3)`. Không có assertion này, cả hai lỗi nằm im: test vẫn xanh (vì `expect` đúng ruleset), nhưng **hình vẽ trong bảng nói dối** — và hình vẽ là thứ con người đọc.

**3. Chứng minh cổng coverage chặn — hai lần thử mới đúng.**

Lần 1: thêm `if (player === 'black' && spec.id === 'renju' && spec.black.overline === 'loss') return spec.white`. Cổng đỏ — nhưng vì **test hành vi** bắt (`expected overline: 'wins' to be 'loss'`), không phải coverage. Chưa chứng minh được gì.

Lần 2: đổi nhánh trả **cùng giá trị** như đường bên dưới. Test xanh, coverage vẫn 100% — vì nhánh đó thật ra **được chạm tới** (có test Renju).

Lần 3: điều kiện **không bao giờ đúng** — `if (spec.id === 'vn' && spec.black.length === 6)`. `length` luôn là `5`, nên hành vi không đổi:

```
Tests 214 passed (214)
All files     | 99.55 | 99.37 | 100 | 99.55 |
 rulesets.ts  | 98.27 | 93.33 | 100 | 98.27 | 300-301
ERROR: Coverage for lines (99.55%) does not meet global threshold (100%)
ERROR: Coverage for statements (99.55%) does not meet global threshold (100%)
ERROR: Coverage for branches (99.37%) does not meet global threshold (100%)
GATE=1
```

Đây mới là bằng chứng: **214 test xanh, không test nào đỏ, cổng vẫn chặn.** Đó chính là kịch bản thật — người ta thêm nhánh mà quên test. Xoá nhánh → `100 | 100 | 100 | 100`, `GATE=0`.

### Completion Notes

**AC1 — PASS.** `TABLE` có 14 dòng: R1 ×4 (ngang, dọc, chéo ↘, chéo ↙), R2 ×3 (chặn trái, chặn phải, Trắng thắng đối xứng), R3 ×1, R4 ×4 (`_XXXXXX_`, `OXXXXXXO`, `OXXXXXX_`, `_XXXXXXO`), R6 ×2 (ngang+dọc, hai chéo). R5/R7/R8 ở `describe` riêng vì không phải thế cờ. Test `PRD_RULES` kiểm `new Set([...TABLE.map(r => r.rule), ...SEPARATE_RULES])` phủ đủ `R1..R8` — thêm R9 vào PRD mà quên test thì đỏ.

**AC2 — PASS.** `vitest.config.ts`: `provider: 'v8'`, `include: ['src/core/rules/**/*.ts']`, `exclude: ['src/core/rules/types.ts']`, `thresholds` 100/100/100/100. `verify = lint && typecheck && test:coverage`. Chứng minh hai chiều: nhánh chết → `exit 1` (99.55/99.37/100/99.55, chỉ đúng `rulesets.ts:300-301`); xoá → `exit 0` (100/100/100/100). Chi tiết ở Debug Log #3.

**AC3 — PASS.** `notation.ts` 100% cả bốn chiều. Nhánh chết biến mất bằng cách đổi API `decodeMove(chunk, boardSize, moveIndex = -1)`, không bằng cách xoá dòng — xem Debug Log #1.

**AC4 — PASS.** `describe('R7 — Đen đi trước')` chạy cho cả `BOARD_SIZES` (15, 19): `turn === 'black'`, `moves` rỗng, `status === 'playing'`, mọi ô `null`; Trắng đi trước → `not_your_turn`; Đen đi trước → nhận, `turn` chuyển `white`. 6 test.

**AC5 — PASS.** 5 thế cờ then chốt (5 quân 2 đầu trống / chặn trái / chặn 2 đầu; 6 quân 2 đầu trống / chặn 2 đầu) × 3 kích thước (**15, 19, 25**) × 3 ruleset ⇒ cùng kết quả. Bàn 25 **không có trong `BOARD_SIZES`** — nếu ai hard-code `=== 15` hay `=== 19` thì test đỏ. Thêm: hình chữ thập R6 trên cả 3 kích thước. Thêm: grep source khẳng định `detect-outcome.ts` không chứa `boardSize`, `BOARD_SIZES`, `=== 15`, `=== 19`.

**AC6 — PASS.** Mỗi dòng chạy **hai đường** và so cùng kết quả:
- Đường 1: `applyMove` tuần tự trên bàn 15×15 → `status`.
- Đường 2: `detectOutcome` trên bàn nhỏ dựng từ `pattern` → `kind`.

Thêm assertion thứ ba: **ảnh chụp `pattern` phải khớp bàn thật** (`renderView(state.board, row.view, ...)`). Đây là thứ bắt hai lỗi ở Debug Log #2 — nó khiến `moves` và `pattern` không thể lệch nhau mà không ai biết.

**AC7 — PASS.** `[perf] bảng chân lý: 14 dòng × 3 ruleset = 1.31ms` (dao động 1.31–1.70ms). Ngưỡng 200ms ⇒ biên **~120×**.

**Toàn bộ:** `pnpm verify` exit 0 — 10 file, **258 test**, coverage `100 | 100 | 100 | 100` trên cả 4 file `src/core/rules/`. `pnpm build` exit 0, `pnpm build:ws` exit 0.

**Một điều đáng ghi lại:** R5 (bàn đầy ⇒ hòa) chỉ đúng **cấu trúc**, không đúng **luật VN**. Trên bàn đầy, mọi đầu đều bị chặn, nên R3 luôn đúng ⇒ VN không bao giờ thắng. Test `R5 — bàn đầy ⇒ draw` chạy 225 nước trên bàn 15 và 361 nước trên bàn 19 cho cả 3 ruleset — với VN nó pass **vì** R3, không phải vì bàn đầy. Phát hiện này đã được khoá ở story 1-5; story này giữ nguyên hành vi và thêm test để nó không bị "sửa" nhầm.

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `vitest.config.ts` | Mới | Coverage v8, thresholds 100/100/100/100 cho `src/core/rules/**`, loại `types.ts` |
| `tests/unit/rules-truth-table.test.ts` | Mới | 35 test — bảng chân lý R1–R6 (14 dòng × 3 ruleset × 2 đường) + R5/R7/R8 riêng + grep source |
| `src/core/rules/notation.ts` | Sửa | `decodeMove(chunk, boardSize, moveIndex = -1)`; `parseMoveLog` không còn `try/catch`; 97.72% → 100% |
| `package.json` | Sửa | `@vitest/coverage-v8@3.2.7`; `test:coverage`; `verify` dùng `test:coverage` |
| `tests/helpers/board.ts` | Sửa | `safeGameOrder(size)` chuyển từ `engine.test.ts` (một implementation duy nhất) |
| `tests/unit/engine.test.ts` | Sửa | Import `safeGameOrder` từ helper |
| `tsconfig.json` | Sửa | Thêm `vitest.config.ts` vào `include` (trước đó config không được typecheck) |

---

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Ước lượng 3d → 1d: AC gốc (100% coverage + ≥32 test) đã đạt từ story 1-5. Phần còn thiếu: cưỡng chế coverage, bảng chân lý, R7/R8, dọn nhánh chết. |
| 2026-11-28 | Triển khai xong. 7/7 AC PASS, 35 test mới (258 tổng), `verify` exit 0. Cổng coverage chứng minh chặn hai chiều. Bảng chân lý tự bắt 2 lỗi khi viết. `notation.ts` 100% nhờ đổi API `decodeMove`. `vitest.config.ts` thêm vào `tsconfig.include` (trước đó không được typecheck). |
| 2026-11-28 | **Đính chính số test.** Con số luỹ kế cũ "246" là **sai 23**. Story 1-2 ghi "29 test" nhưng `tests/integration/eslint-boundaries.test.mjs` chỉ có **6 `it()`** (29 là số assertion bên trong). Đếm lại bằng `vitest --reporter=json`: trước story này **223**, sau **258**. Số 258 là số `assertionResults` thật, không phải ước lượng. |
