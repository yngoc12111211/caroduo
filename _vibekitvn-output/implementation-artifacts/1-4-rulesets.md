---
story_key: '1-4'
epic_key: 'E1'
title: 'Mô hình 2 trục — types + rulesets (4 ruleset × 2 opening)'
status: review
created: '2026-11-28'
created_by: 'bạn'
project_name: 'CaroDuo'
estimate: '2.5d'
priority: 'P0'
sprint: 'S1'
depends_on: ['1-3']
blocks: ['1-5', '1-8', '1-9']
ac_verified: '6/6'
test_count: 61
---

# Story: Mô hình 2 trục — types + rulesets (4 ruleset × 2 opening)

**Status:** review
**Epic:** E1 — Nền tảng & Engine luật
**Story Key:** 1-4
**Estimate:** 2,5 ngày

---

## Story (User Story Format)

**Là** solo developer của CaroDuo,
**Tôi muốn** khai báo luật chơi thành **dữ liệu** (không phải `if/else` rải rác), với hai trục độc lập `ruleset × opening`,
**Để** engine ở story 1-5 chỉ cần đọc bảng khai báo, và v1.1 thêm Renju/Swap2 chỉ là thêm dữ liệu — không phải sửa type, schema, hay chỗ dùng.

---

## Bối cảnh — vì sao phải là dữ liệu, không phải `switch`

Cách làm hiển nhiên là viết `detectOutcome()` với `switch (ruleset)` và 4 nhánh. Cách đó sai vì ba lý do cụ thể:

**1. Số tổ hợp tăng theo cấp số nhân.** Với 1 trục (4 ruleset) là 4 nhánh. Nhưng sản phẩm có **2 trục** — `ruleset × opening` = 4 × 2 = **8 tổ hợp**. Nhân với số điều kiện thắng (R1, R2, R3, overline, cấm 3-3, cấm 4-4) thì `switch` lồng nhau 3 tầng là không đọc được, và mỗi lần thêm biến thể là sửa ở nhiều nơi.

**2. Bảng luật trong PRD §8.0.1 chính là một bảng dữ liệu.** Nó có 4 cột (ruleset) × 7 hàng (thuộc tính). Chép bảng đó thành `if/else` là **làm mất cấu trúc** — rồi không ai đối chiếu được code với PRD nữa. Khai báo thành object thì code **chính là** bảng đó.

**3. Renju bất đối xứng phá vỡ giả định "một luật cho cả hai bên".** Mọi thiết kế có `winCondition` ở cấp ruleset sẽ sai với Renju (Đen đúng 5 + bị cấm, Trắng 5 trở lên + không cấm). Phải tách `black` và `white` **ngay từ kiểu dữ liệu** — nếu để sau mới sửa, mọi chỗ gọi đều phải đổi.

Đây là lý do story này là 2,5 ngày cho một file "chỉ khai báo": **cái được thiết kế ở đây là hợp đồng mà 1-5, 1-6, 1-7, 2-1, 7-3 đều phụ thuộc.**

---

## Acceptance Criteria

### AC1 — 4 ruleset khai báo đúng bảng luật PRD §8.0.1

**Given** module `rulesets`
**When** đọc `RULESETS`
**Then** có đúng 4 khoá `vn`, `freestyle`, `standard`, `renju`, và mỗi khoá có giá trị khớp **chính xác** bảng dưới:

| | VN | Free-style | Standard | Renju |
|---|---|---|---|---|
| Đen `overline` | `no-win` | `wins` | `no-win` | `loss` |
| Trắng `overline` | `no-win` | `wins` | `no-win` | `wins` |
| `scan` (cách quét chuỗi) | `five-subsegment` | `whole-run` | `whole-run` | `whole-run` |
| `ends.bothBlocked` (cả 2 bên) | `false` | `true` | `true` | `true` |
| `ends.oneBlocked` (cả 2 bên) | `true` | `true` | `true` | `true` |
| `ends.open` (cả 2 bên) | `true` | `true` | `true` | `true` |
| `forbidden.black` 3-3 / 4-4 | `false`/`false` | `false`/`false` | `false`/`false` | `true`/`true` |
| `forbidden.white` 3-3 / 4-4 | `false`/`false` | `false`/`false` | `false`/`false` | `false`/`false` |
| `implemented` | `true` | `true` | `true` | `false` |

> `scan: 'five-subsegment'` chỉ có ở VN. Nó là **trục thứ ba**, độc lập với `overline`: `overline: 'no-win'` nói "chuỗi 6 không tự thắng", `scan` nói "có xét đoạn con 5 bên trong hay không". Standard cũng `no-win` nhưng `scan: 'whole-run'` ⇒ `_XXXXXX_` không thắng. VN `scan: 'five-subsegment'` ⇒ `_XXXXXX_` thắng.

### AC2 — 2 opening khai báo, Swap2 chưa implement

**Given** module `rulesets`
**When** đọc `OPENING_RULES`
**Then** có đúng 2 khoá `none` và `swap2`; `none.implemented === true`; `swap2.implemented === false`.

**Và** `isImplementedOpening('swap2')` trả `false`, `isImplementedOpening('none')` trả `true`.

### AC3 — Guard `implemented` là type predicate, không phải boolean trần

**Given** `isImplementedRuleset(id)`
**When** `id === 'renju'`
**Then** trả `false`.

**Và** khi `id === 'vn'`, trả `true` **và** TypeScript thu hẹp kiểu thành union chỉ chứa ruleset đã implement — nghĩa là gọi hàm với `'renju'` sau khi đã qua guard sẽ **không compile được**.

**Và** danh sách đã implement được **suy ra từ** cờ `implemented`, không khai báo lại lần hai (không có hai nguồn sự thật).

### AC4 — Tính đối xứng được suy ra, không khai báo

**Given** `isSymmetric(spec)`
**When** gọi với `RULESETS.vn`, `.freestyle`, `.standard`
**Then** trả `true`.

**And When** gọi với `RULESETS.renju`
**Then** trả `false`.

> Không có trường `symmetric: boolean` trong spec. Nếu có, nó có thể **mâu thuẫn** với `black`/`white` — đúng loại lỗi đã gặp ở story 1-3 với cột `winner`.

### AC5 — Kiểu dữ liệu không lệch với schema DB

**Given** `db/migrations/001_init.sql` (story 1-3)
**When** đọc danh sách giá trị trong các `CHECK (... IN (...))`
**Then** `RULESET_IDS` khớp đúng tập `rule_set`, `OPENING_IDS` khớp đúng tập `opening_rule`, `GAME_STATUSES` khớp đúng tập `games.status`, `BOARD_SIZES` khớp đúng tập `board_size`.

> Test này bắt được drift giữa engine và DB — loại lỗi mà nếu không test sẽ chỉ lộ ra lúc chạy production ("engine trả `black_win`, DB CHECK không nhận").

### AC6 — `core/` vẫn sạch ranh giới (I2)

**Given** `pnpm lint`
**When** lint `src/core/rules/**`
**Then** 0 lỗi — `core/rules` chỉ import `shared/` và file cùng thư mục `core/rules/`.

**Và** `pnpm typecheck` 0 lỗi; `pnpm verify` exit 0.

---

## Tasks/Subtasks

> Tổng 2,5 ngày. Task 1–2 là kiểu dữ liệu, task 3–4 là khai báo, task 5–6 là test, task 7 là verify.

### Task 1 — `shared/types.ts`: từ vựng dùng chung (0,4d) → AC5, AC6

- [ ] Khai báo `PLAYERS`, `GAME_STATUSES`, `BOARD_SIZES` dưới dạng `as const` tuple, rồi suy ra type từ đó (một nguồn sự thật, không viết union tay hai lần)
- [ ] `Player`, `Cell`, `BoardSize`, `Board`, `Position`, `Move`, `GameStatus`, `Outcome`, `GameState`
- [ ] `Board` dùng `ReadonlyArray<ReadonlyArray<Cell>>` — chặn mutation tại chỗ, vì engine là hàm thuần
- [ ] `otherPlayer(player)` — helper thuần, client và core đều cần
- [ ] **Xoá** placeholder `export type GameState = { id: string }` (không còn dùng)

> ⚠️ `GameStatus` phải khớp **chính xác** CHECK của `games.status` ở story 1-3: `playing | black_win | white_win | draw | abandoned`. Không thêm `waiting` (đó là status của `rooms`, không phải `games`).

### Task 2 — `core/rules/types.ts`: kiểu riêng của engine (0,3d) → AC1, AC3

- [ ] `RulesetId`, `OpeningRuleId`
- [ ] `OverlineBehaviour = 'wins' | 'no-win' | 'loss'` — **ba** trạng thái, không phải boolean. VN "không thắng" khác Renju-Đen "thua ngay"
- [ ] `EndCondition { open; oneBlocked; bothBlocked }` — ánh xạ 1-1 với R1/R2/R3
- [ ] `LineWinRule { length; overline; scan; ends }` — `scan: 'whole-run' | 'five-subsegment'`
- [ ] `ForbiddenPatterns { doubleThree; doubleFour }`
- [ ] `RulesetSpec`, `OpeningRuleSpec`
- [ ] `MoveRejection`, `MoveResult` (theo `architecture-decision.md` §Error handling — trả `Result`, không throw)
- [ ] Chỉ import `type` từ `../../shared/types`

### Task 3 — `core/rules/rulesets.ts`: khai báo 4 ruleset (0,5d) → AC1, AC4

- [ ] `RULESETS` với `as const satisfies Record<RulesetId, RulesetSpec>`
- [ ] VN / Free-style / Standard: dùng **cùng một object** cho `black` và `white` (chia sẻ reference ⇒ không thể lệch)
- [ ] Renju: `black` và `white` là **hai object khác nhau** — bất đối xứng
- [ ] `OPENING_RULES`: `none` (implemented), `swap2` (chưa)
- [ ] `RULESET_IDS`, `OPENING_IDS` suy ra từ `Object.keys`
- [ ] `winRuleFor(spec, player)`
- [ ] `isSymmetric(spec)` — **suy ra** bằng so sánh, không lưu trường

### Task 4 — Guard `implemented` ở mức kiểu (0,3d) → AC3

- [ ] Suy ra `ImplementedRulesetId` / `ImplementedOpeningId` từ cờ `implemented` bằng mapped type có điều kiện
- [ ] `isImplementedRuleset(id): id is ImplementedRulesetId`
- [ ] `isImplementedOpening(id): id is ImplementedOpeningId`
- [ ] **Không** viết tay danh sách `['vn','freestyle','standard']` ở bất kỳ đâu

### Task 5 — Test khai báo + đối xứng (0,5d) → AC1, AC2, AC3, AC4

- [ ] `tests/unit/rulesets.test.ts`
- [ ] Bảng kỳ vọng **chép từ PRD §8.0.1** (không chép từ code) — so từng trường
- [ ] Assert `RULESETS.vn.black.scan === 'five-subsegment'`, 3 ruleset còn lại `'whole-run'`
- [ ] Assert `RULESETS.vn.black.overline === RULESETS.standard.black.overline` **nhưng** `scan` khác — chứng minh `scan` không suy ra được từ `overline`
- [ ] Assert `RULESETS.vn.black === RULESETS.vn.white` (cùng reference) cho 3 ruleset đối xứng
- [ ] Assert `RULESETS.renju.black !== RULESETS.renju.white`
- [ ] Assert `isSymmetric` cho cả 4
- [ ] Assert guard trả đúng cho cả 6 id

### Task 6 — Test drift kiểu ↔ DB (0,3d) → AC5

- [ ] `tests/unit/rulesets-db-parity.test.ts`
- [ ] Đọc `db/migrations/001_init.sql` bằng `readFileSync`
- [ ] Cắt riêng block `CREATE TABLE games (...)` để không lẫn `rooms.status`
- [ ] So `rule_set`, `opening_rule`, `status`, `board_size` với hằng số trong code

### Task 7 — Verify + ghi bằng chứng (0,2d) → AC6

- [ ] `pnpm typecheck` → 0 lỗi
- [ ] `pnpm lint` → 0 lỗi
- [ ] `pnpm test` → tất cả pass
- [ ] `pnpm verify` → exit 0
- [ ] **Chứng minh AC3 thật**: tạo file tạm gọi hàm nhận `ImplementedRulesetId` với `'renju'` → phải **compile fail**; xoá file
- [ ] Ghi kết quả từng AC vào Dev Agent Record

---

## Dev Notes

### Bảng luật — nguồn sự thật (PRD §8.0.1)

```
| | VN | Free-style | Standard | Renju |
| Đen thắng bằng | đúng 5, không bị chặn 2 đầu | 5+ | đúng 5 | đúng 5 |
| Trắng thắng bằng | như Đen | 5+ | đúng 5 | 5+ |
| Overline (6+) | không thắng | thắng | không thắng | Đen THUA / Trắng thắng |
| Cách quét chuỗi | mọi đoạn con dài 5 | chuỗi dài nhất | chuỗi dài nhất | chuỗi dài nhất |
| 5 bị chặn 2 đầu | KHÔNG thắng | thắng | thắng | thắng |
| 5 bị chặn 1 đầu | thắng | thắng | thắng | thắng |
| Cấm 3-3 / 4-4 | — | — | — | chỉ Đen, thua ngay |
| Đối xứng | có | có | có | KHÔNG |
```

### Ba giá trị của `overline` — vì sao không phải boolean

Đây là chỗ dễ implement sai nhất, và là lý do phải có **ba** trạng thái:

| Ruleset | Chuỗi 6 quân | Hệ quả |
|---|---|---|
| VN, Standard | không thắng | ván **tiếp tục**, người chơi đi tiếp |
| Free-style, Trắng Renju | **thắng** | ván kết thúc, người đó thắng |
| **Đen Renju** | **thua ngay** | ván kết thúc, người đó **thua** |

Nếu dùng `overlineWins: boolean` thì không diễn đạt được "thua ngay" — và người chơi Renju sẽ thắng oan khi đi 6 quân. Đây chính là lỗi mà mọi clone caro nghiệp dư mắc phải.

### `ends` — ánh xạ 1-1 với R1/R2/R3

```ts
ends: { open: true, oneBlocked: true, bothBlocked: false }  // VN
ends: { open: true, oneBlocked: true, bothBlocked: true }   // 3 ruleset còn lại
```

Giữ `open: true` dù cả 4 ruleset đều `true`: nó làm dòng khai báo **đọc được như bảng luật** (R1/R2/R3 hiện ra thành 3 dòng). Nếu bỏ, người đọc phải suy luận "chắc R1 luôn thắng" — và lúc thêm biến thể lạ (ví dụ "chỉ thắng khi cả hai đầu trống") sẽ không có chỗ để sửa.

> **Chú ý ngữ nghĩa:** `bothBlocked` được đánh giá trên **chuỗi liền mạch dài nhất**. Xem mục "Câu hỏi mở" bên dưới — đây là điểm PRD chưa nói rõ.

### Vì sao `black` và `white` phải chia sẻ reference khi đối xứng

```ts
const VN_LINE = { length: 5, overline: 'no-win', ends: { ... } } as const

vn: { black: VN_LINE, white: VN_LINE, ... }   // ✅ cùng object
vn: { black: { ... }, white: { ... } }        // ❌ hai object, có thể lệch khi sửa một bên
```

Với 3 ruleset đối xứng, dùng chung reference nghĩa là **không thể** sửa một bên mà quên bên kia. Test AC4 assert `black === white` (so reference) để cưỡng chế điều này.

### Vì sao `symmetric` không phải một trường

Cùng bài học với cột `winner` ở story 1-3: dữ liệu **suy ra được** mà lưu riêng thì sẽ có ngày **mâu thuẫn** với nguồn gốc. `symmetric` suy ra từ `black`/`white` bằng `isSymmetric()`. Không lưu.

### Vì sao `as const satisfies` chứ không chỉ `: Record<...>`

```ts
export const RULESETS = { ... } as const satisfies Record<RulesetId, RulesetSpec>
```

- `satisfies` ⇒ kiểm tra **đủ 4 khoá, không thừa khoá nào**, và mỗi giá trị đúng hình dạng `RulesetSpec`.
- `as const` ⇒ `implemented: true/false` giữ nguyên kiểu **literal**, nhờ đó suy ra được `ImplementedRulesetId` ở mức type.

Thiếu `as const` thì `implemented` thành `boolean`, và guard mất khả năng thu hẹp kiểu — AC3 fail.

### Vì sao import tương đối, không dùng alias `@/`

`core/` dùng `../../shared/types`. Lý do: **vitest không đọc `paths` trong `tsconfig.json`** (không có `vitest.config.ts` trong repo). Nếu `src/` dùng `@/`, test sẽ fail `Cannot find module '@/shared/types'` — và cách sửa là thêm config vitest, tức thêm một mắt xích có thể lệch với Next.js.

Đường dẫn tương đối chạy được ở **cả ba** nơi: `tsc`, Next.js, vitest — không cần cấu hình gì. Với `core/` và `shared/` là hai thư mục lá, đường dẫn chỉ có `../../shared/types` nên không khó đọc.

> ESLint `inv/boundaries` xử lý được cả hai dạng (đã verify ở story 1-2 với cả `@/` và `../`).

### Ranh giới I2 — cái gì được import

`src/core/rules/*` được import:
- `../../shared/types` ✅
- `./types`, `./rulesets` (cùng thư mục `core/rules/`) ✅
- `react`, `pg`, `node:*`, `../../server/*`, `../../client/*` ❌

### `MoveResult` — trả `Result`, không throw

Theo `architecture-decision.md` §Error handling. Nước đi không hợp lệ là **luồng bình thường** (chạm nhầm ô), không phải lỗi hệ thống. Dùng exception sẽ làm log đầy false alarm và khiến WS handler phải `try/catch` cho mọi nước đi.

```ts
export type MoveResult =
  | { readonly ok: true; readonly state: GameState; readonly outcome: Outcome }
  | { readonly ok: false; readonly reason: MoveRejection }
```

Story này **chỉ khai báo kiểu**. `applyMove` implement ở story 1-6.

### Câu hỏi R4 — ĐÃ CHỐT ngày 2026-11-28

PRD §8.0 R4 ban đầu tự mâu thuẫn ở thế cờ `_XXXXXX_`. Chủ sản phẩm đã chốt: **quét mọi đoạn con dài 5**.

| Thế cờ | VN (`scan: 'five-subsegment'`) | Standard (`scan: 'whole-run'`) |
|---|---|---|
| `_XXXXXX_` (6 quân, 2 đầu trống) | **THẮNG** — đoạn 5 đầu tiên có đầu trái trống | **KHÔNG** — chuỗi dài nhất = 6 → overline |
| `OXXXXXXO` (6 quân, 2 đầu bị chặn) | **KHÔNG** — mọi đoạn 5 bị chặn 2 đầu | **KHÔNG** — overline |
| `OXXXXXX_` (6 quân, chặn 1 đầu) | **THẮNG** — đoạn 5 cuối có đầu phải trống | **KHÔNG** — overline |

Lý do chọn: giữ đúng tinh thần **"chặn 2 đầu"** — chỉ thua khi **cả hai** đầu bị chặn. Người chơi VN nhìn `_XXXXXX_` sẽ nói "sáu quân liền, thắng rồi" — nếu engine nói "không thắng" thì đó là bug trong mắt người dùng, dù luật Standard nói vậy.

⇒ Đã thêm trường `scan: 'whole-run' | 'five-subsegment'` vào `LineWinRule`. Story 1-5 implement hai nhánh quét theo trường này.

### Vì sao `scan` là trường riêng, không gộp vào `overline`

Cám dỗ là dùng `overline: 'wins' | 'no-win' | 'loss'` rồi suy ra cách quét. Không được — hai trục trực giao:

| | `scan: whole-run` | `scan: five-subsegment` |
|---|---|---|
| `overline: no-win` | Standard: `_XXXXXX_` ❌ | **VN: `_XXXXXX_` ✅** |
| `overline: wins` | Free-style: `_XXXXXX_` ✅ | (không ruleset nào dùng) |

Standard và VN có **cùng** `overline: 'no-win'` nhưng **khác** kết quả. Không suy ra được ⇒ phải là trường riêng.

### Ràng buộc bất biến

| # | Ràng buộc | Story này |
|---|---|---|
| **I1** | `client/` không import `core/rules` | Không đổi — đã có (1-2) |
| **I2** | `core/` chỉ import `shared/types` | ✅ **Trọng tâm story này** — AC6 |
| I3 | Chỉ `server/repo/*` chạy SQL | Không đổi — `core/` không chạm DB |
| I4 | Validate nước đi ở server | Chưa — 4-2 |
| I5 | `app/(marketing)/*` không import `client/board/*` | Chưa — 7-3 |
| I6 | `move_log` chỉ append | Đã có (1-3) |

### Điều KHÔNG làm trong story này

| Không làm | Vì sao | Story nào |
|---|---|---|
| `detectOutcome()` | Story riêng, 4 ngày, cần test 3 ruleset × R1–R8 | 1-5 |
| `applyMove` / `replay` | Cần `detectOutcome` trước | 1-6 |
| Implement Renju (cấm 3-3, 4-4 đệ quy) | 4,5–5,5 ngày, cần RIF rules chính xác | 1-8 (v1.1) |
| Implement Swap2 state machine | Cần state khai cuộc riêng | 1-9 (v1.1) |
| Nhãn tiếng Việt / i18n | `label` ở đây là **tên luật** (danh từ riêng), không phải UI text | 2-1 / 7-3 |
| Validate `board_size` với `length` | Bàn 15 hay 19 đều dùng luật 5 quân (R8) | — |

### Bài học từ story 1-3

| Bài học | Áp dụng vào 1-4 |
|---|---|
| Đừng lưu dữ liệu suy ra được (cột `winner`) | `symmetric` là hàm, không phải trường |
| Kiểu dữ liệu phải khớp CHECK của DB | Test drift AC5 đọc thẳng file SQL |
| Verify bằng thực nghiệm, không tin lý thuyết | AC3 phải chứng minh bằng cách **cố tình gây lỗi compile** |
| `pnpm typecheck` không kiểm `tests/` (đã sửa ở 1-3) | Test mới vẫn được typecheck — nhưng vẫn phải tự kiểm |
| Ghi rõ cái gì CHƯA verify | Renju/Swap2 chỉ **khai báo**, chưa có logic |

---

## Dev Agent Record

**Implementation Plan:**

Thứ tự thực hiện (và lý do):

1. **Chốt luật R4 trước khi viết bất kỳ dòng code nào.** PRD §8.0 R4 tự mâu thuẫn ở `_XXXXXX_`; nếu code trước thì `LineWinRule` sẽ thiếu trường `scan`, và story 1-5 phải sửa hợp đồng. Hỏi chủ sản phẩm → chốt "quét mọi đoạn con dài 5". Sửa PRD §8.0 + §8.0.1 ngay.
2. `src/shared/types.ts` — từ vựng dùng chung, xoá placeholder `GameState`.
3. `src/core/rules/types.ts` — kiểu engine, chỉ import `type` từ `shared`.
4. `src/core/rules/rulesets.ts` — dữ liệu + guard type predicate.
5. Test AC1–AC4 (`rulesets.test.ts`, 51 test).
6. Test AC5 (`rulesets-db-parity.test.ts`, 10 test) — đọc thẳng file SQL.
7. Verify + chứng minh AC3 bằng `@ts-expect-error` (2 chiều).
8. Verify ranh giới I2 bằng file vi phạm cố ý.
9. Build thật: `pnpm build` (Next + server) + smoke test trên `dist/`.

**Debug Log:**

1. **Import sai chỗ — `ImplementedRulesetId` không nằm ở `types.ts`.**
   Ban đầu tôi viết `rulesets.ts` import `ImplementedRulesetId`/`ImplementedOpeningId` từ `./types`. Sai: hai type này **suy ra từ** `RULESETS`/`OPENING_RULES`, nên phải khai báo **trong** `rulesets.ts`. Nếu đặt ở `types.ts` thì `types.ts` phải import `rulesets.ts`, và `rulesets.ts` lại import `types.ts` → import vòng, và tệ hơn: `types.ts` sẽ không còn là file "chỉ khai báo" nữa.
   → Sửa: khai báo trong `rulesets.ts`, `types.ts` chỉ giữ `RulesetId`/`OpeningRuleId` (union literal tay). Đây là **ngoại lệ có chủ ý** với nguyên tắc "một nguồn sự thật": union tay ở `types.ts` là *tập đầy đủ* (4 ruleset), còn `ImplementedRulesetId` là *tập con đã ship*. Test AC5 đối chiếu `RULESET_IDS` với DB nên nếu ai thêm ruleset mà quên sửa union tay, `satisfies Record<RulesetId, RulesetSpec>` sẽ báo thiếu khoá.

2. **`ImplementedKeys` — `never` tự biến mất trong union.**
   Định nghĩa ban đầu tôi viết là `[K in keyof T]: T[K]['implemented'] extends true ? K : never` rồi `.filter`. Vấn đề: `T[K]['implemented']` trên object `as const` là literal `true`/`false`, nhưng nếu viết `extends true` mà không có `readonly`, TypeScript vẫn so được — tuy nhiên dạng `T[K] extends { readonly implemented: true }` an toàn hơn vì nó kiểm tra **hình dạng** chứ không phụ thuộc cách truy cập. Giữ dạng hình dạng.
   Kiểm chứng: `ImplementedRulesetId` ra đúng `'vn' | 'freestyle' | 'standard'` (thấy qua thông báo lỗi TS2345 khi truyền `'renju'`).

3. **`Object.keys` trả `string[]` — cần ép kiểu có kiểm soát.**
   `IMPLEMENTED_RULESET_IDS` lọc từ `Object.keys(RULESETS)`. Nếu chỉ `filter` mà không có type predicate, kiểu kết quả là `string[]`, không phải `ImplementedRulesetId[]`. Dùng `(id): id is ImplementedRulesetId => RULESETS[id].implemented` để vừa lọc vừa thu hẹp.

4. **Test AC4 "so reference" và "so giá trị" — hai thứ khác nhau, cần cả hai.**
   `isSymmetric` phải so **giá trị** (để ruleset viết bằng hai object riêng vẫn nhận đúng là đối xứng), nhưng test AC1 phải assert `black === white` **theo reference** (để cưỡng chế dùng chung object). Hai assertion này không thay nhau được. Đã thêm test "isSymmetric không tin reference" với một object clone để chứng minh hàm so giá trị thật.

5. **`sameLineRule` so từng trường, không `JSON.stringify`.**
   `JSON.stringify` phụ thuộc thứ tự khoá. Hai object tương đương ngữ nghĩa nhưng khai báo khoá khác thứ tự sẽ ra chuỗi khác → `isSymmetric` trả `false` sai. So từng trường rẻ hơn và tất định.

6. **`@ts-expect-error` là bằng chứng hai chiều — tốt hơn file tạm.**
   Cách làm hiển nhiên là tạo file tạm gọi `playWith('renju')`, xem `tsc` đỏ, rồi xoá file. Nhưng như vậy **không có gì bảo vệ về sau**: lần refactor sau làm hỏng guard thì không ai biết.
   → Dùng `@ts-expect-error`: nếu guard còn tác dụng, dòng đó lỗi → comment "được dùng" → typecheck xanh. Nếu guard hỏng, dòng đó compile được → comment "unused" → typecheck **đỏ**.
   Đã kiểm chứng **cả hai chiều thật**: (a) đổi `isImplementedRuleset` bỏ `id is` → `tsc` báo 2 lỗi TS2345/TS2322; (b) khôi phục → exit 0.

7. **`__ac3-proof.ts` đặt sai thư mục — `src/` là production code.**
   Ban đầu đặt `src/core/rules/__ac3-proof.ts`. Vấn đề: `tsconfig.server.json` include `src/core/**/*.ts` nên file test này bị compile vào `dist/core/rules/__ac3-proof.js` — rác trong production image. Chuyển sang `tests/unit/ac3-type-proof.ts`; `tsconfig.json` đã include `tests/**/*.ts` (sửa ở story 1-3) nên vẫn được typecheck.

8. **`src/core` phải thêm vào `tsconfig.server.json` — không tự động.**
   `tsconfig.server.json` trước đó chỉ include `src/server` + `src/shared`. Story 1-4 tạo `src/core`, và story 4-x sẽ để `server/` import `core/`. Nếu không thêm, `pnpm build:ws` sẽ **không emit** `dist/core/rules/*.js` → `node dist/server/ws/gateway.js` chết lúc runtime với `Cannot find module`. Đã verify: `dist/core/rules/rulesets.js` có mặt và `require()` chạy đúng.

9. **Kiểm chứng I2 bằng file vi phạm cố ý, không tin lint im lặng.**
   `pnpm lint` exit 0 có thể vì rule không chạy, chứ không phải vì code sạch. Tạo `src/core/rules/__i2-violation.ts` với `import { useState } from 'react'` + `import { Pool } from 'pg'` → ESLint báo **đúng 2 lỗi** `inv/boundaries`, chỉ đúng tên package (`react`, `pg`). Xoá file, lint về 0.

**Completion Notes:**

Toàn bộ AC đạt. `pnpm verify` exit 0 với **127 test pass** (tăng từ 66 → 127; story này thêm 61 test).

| AC | Kết quả | Bằng chứng |
|---|---|---|
| **AC1** | ✅ PASS | 51 test trong `tests/unit/rulesets.test.ts`, bảng kỳ vọng **chép từ PRD §8.0.1** (không chép từ code). Assert từng trường × 4 ruleset. Thêm 4 test "duy nhất": VN là ruleset duy nhất `bothBlocked: false`, duy nhất `scan: 'five-subsegment'`, Renju duy nhất `overline: 'loss'`, chỉ Renju cấm Đen. |
| **AC2** | ✅ PASS | `OPENING_IDS === ['none','swap2']`; `none.implemented === true`, `swap2.implemented === false`; `isImplementedOpening('swap2') === false`, `('none') === true`. |
| **AC3** | ✅ PASS (2 chiều) | `tests/unit/ac3-type-proof.ts` dùng 2 × `@ts-expect-error`. Chiều 1: `tsc` exit 0 ⇒ cả hai directive "được dùng" ⇒ guard thu hẹp đúng. Chiều 2: bỏ `id is` khỏi `isImplementedRuleset` → `tsc` báo TS2345 + TS2322 ⇒ test thật sự bắt được. `IMPLEMENTED_RULESET_IDS` suy ra từ cờ; có test đối chiếu chéo với bảng kỳ vọng. |
| **AC4** | ✅ PASS | `isSymmetric` = true cho vn/freestyle/standard, false cho renju. `black === white` (reference) cho 3 ruleset đối xứng, `black !== white` cho renju. Test khẳng định **không có** trường `symmetric` trong spec. Test bổ sung: clone object → vẫn `true` ⇒ so giá trị, không so reference. |
| **AC5** | ✅ PASS | 10 test đọc thẳng `db/migrations/001_init.sql` bằng `readFileSync`, cắt block `CREATE TABLE games (...)` (không lẫn `rooms.status`), parse `CHECK (col IN (...))`. `RULESET_IDS`, `OPENING_IDS`, `GAME_STATUSES`, `BOARD_SIZES` khớp **chính xác** cả thứ tự. Thêm: `rooms` vs `games` nhất quán 3 cột; `GAME_STATUSES` không chứa `'waiting'`; `games` không có cột `winner`. |
| **AC6** | ✅ PASS | `pnpm lint` 0 lỗi; `pnpm typecheck` 0 lỗi; `pnpm verify` exit 0. **I2 kiểm chứng thực nghiệm**: file vi phạm cố ý (`react` + `pg` trong `core/rules`) → ESLint báo đúng 2 lỗi, xoá → 0. |

**Ngoài AC — kiểm chứng thêm:**
- `pnpm build` (Next.js 15 + `build:ws`) exit 0. `dist/core/rules/rulesets.js` tồn tại.
- Smoke test trên build thật: `require('./dist/core/rules/rulesets.js')` → `implemented: vn,freestyle,standard`, `vn scan: five-subsegment`, `std scan: whole-run`, `renju sym: false`.
- `pnpm build:ws` emit đủ 7 file JS, gồm `dist/core/rules/*` (cần cho story 4-x).

**Đã thay đổi so với spec ban đầu (có lý do):**
- **Thêm `LineWinRule.scan`** — không có trong spec gốc. Phát hiện khi chốt R4: VN và Standard cùng `overline: 'no-win'` nhưng cho kết quả khác nhau ở `_XXXXXX_`. Không suy ra được ⇒ phải là trường riêng. Đã sửa PRD §8.0 + §8.0.1 cùng lúc.
- **`__ac3-proof.ts` → `tests/unit/ac3-type-proof.ts`** — tránh rác trong `dist/`.

**Chưa verify / giới hạn đã biết:**
- Renju và Swap2 chỉ **khai báo**, `implemented: false`, chưa có logic. `detect-outcome` (1-5) sẽ chỉ chấp nhận `ImplementedRulesetId` nên không thể vô tình chạy Renju.
- Chưa có `vitest.config.ts` — test dùng đường dẫn tương đối, đúng như Dev Notes đã ghi.
- Không có Git ⇒ không có snapshot để rollback (ENV2 vẫn mở).

---

## File List

_Mọi file mới/sửa/xóa do story này tạo ra (đường dẫn tương đối repo root)._

| File | Loại | Ghi chú |
|---|---|---|
| `src/shared/types.ts` | Sửa | Từ vựng dùng chung (`PLAYERS`, `BOARD_SIZES`, `GAME_STATUSES`, `Player`, `Board`, `Move`, `GameState`); xoá placeholder `GameState` cũ |
| `src/core/rules/types.ts` | Mới | `OverlineBehaviour`, `RunScan`, `EndCondition`, `LineWinRule`, `RulesetSpec`, `OpeningRuleSpec`, `MoveResult`, `DetectedOutcome` |
| `src/core/rules/rulesets.ts` | Mới | `RULESETS`, `OPENING_RULES`, `IMPLEMENTED_*_IDS`, `isImplementedRuleset/Opening`, `isSymmetric`, `winRuleFor` |
| `tests/unit/rulesets.test.ts` | Mới | AC1–AC4 (51 test) |
| `tests/unit/rulesets-db-parity.test.ts` | Mới | AC5 (10 test) — đọc thẳng `001_init.sql` |
| `tests/unit/ac3-type-proof.ts` | Mới | AC3 — 2 × `@ts-expect-error`, kiểm ở mức compile |
| `tsconfig.server.json` | Sửa | Thêm `src/core/**/*.ts` vào `include` (cần cho `dist/core` khi server import) |

---

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Mô hình 2 trục, `overline` 3 trạng thái, Renju bất đối xứng, guard `implemented` ở mức kiểu. |
| 2026-11-28 | **Chốt R4**: VN quét mọi đoạn con dài 5 ⇒ thêm trường `LineWinRule.scan`. Sửa PRD §8.0 + §8.0.1. |
| 2026-11-28 | **Implement xong**, status → `review`. 61 test mới (127 tổng). AC1–AC6 PASS với bằng chứng thực nghiệm. |

---

## Senior Developer Review (AI)

_Phần này được thêm khi review xong (xem `vibekit-danh-gia-ma-nguon`)._
