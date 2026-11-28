---
story_key: '1-5'
epic_key: 'E1'
title: 'detect-outcome — R1–R8 cho VN + Free-style + Standard'
status: review
created: '2026-11-28'
created_by: 'bạn'
project_name: 'CaroDuo'
estimate: '4d'
priority: 'P0'
sprint: 'S1'
depends_on: ['1-4']
blocks: ['1-6', '1-7', '7-3']
ac_verified: '8/8'
test_count: 44
---

# Story: detect-outcome — R1–R8 cho VN + Free-style + Standard

**Status:** review
**Epic:** E1 — Nền tảng & Engine luật
**Story Key:** 1-5
**Estimate:** 4 ngày

---

## Story (User Story Format)

**Là** người chơi CaroDuo,
**Tôi muốn** engine nói đúng "thắng / hòa / đi tiếp" theo đúng luật của ruleset tôi chọn,
**Để** tôi không bao giờ thấy cảnh "năm quân liền mà game không kết thúc", hoặc tệ hơn — thắng mà bị báo là thua.

---

## Bối cảnh — vì sao story này là 4 ngày

Đây là **differentiator #1 của sản phẩm** (D2). Mọi thứ khác có thể sai và sửa; engine luật sai thì sản phẩm mất lý do tồn tại. Ba khó khăn cụ thể:

**1. Cùng một thế cờ cho ba kết quả khác nhau tuỳ ruleset.** `_XXXXXX_` (6 quân, hai đầu trống):
- VN → **THẮNG** (quét đoạn con 5 → chứa đoạn chặn-1-đầu → R2)
- Standard → **KHÔNG** (chuỗi dài nhất = 6 → overline)
- Free-style → **THẮNG** (overline thắng)

Nếu chỉ có một hàm `hasFiveInARow()` thì không thể đúng cả ba.

**2. "Chặn hai đầu" là phép thử trên ĐOẠN, không phải trên CHUỖI.** Với `five-subsegment`, phải duyệt từng đoạn 5 và đánh giá hai đầu **của đoạn đó** — đầu có thể là quân mình (phần còn lại của chuỗi dài hơn), và điều đó vẫn tính là bị chặn.

**3. Thứ tự ưu tiên khi nhiều hướng cùng thắng/thua.** Một nước đi tạo chuỗi ở 2 hướng (R6 double threat). Với Renju, một hướng có thể là "thua ngay" trong khi hướng khác là "thắng". Phải xét hết rồi mới quyết, không được dừng ở kết quả đầu tiên.

---

## Acceptance Criteria

### AC1 — R1: hai đầu trống thì thắng (cả 3 ruleset)

**Given** bàn trống, quân Đen đặt 5 quân liền ngang ở giữa bàn, hai đầu trống
**When** `detectOutcome` với `vn`, `standard`, `freestyle`
**Then** cả ba trả `{ kind: 'win', winner: 'black' }`.

### AC2 — R2: một đầu bị chặn vẫn thắng (cả 3 ruleset)

**Given** `OXXXXX_` và `_XXXXXO` (một đầu là quân Trắng, một đầu trống)
**When** `detectOutcome` với cả 3 ruleset
**Then** cả ba trả `win` cho bên đặt quân.

### AC3 — R3: chặn hai đầu — VN khác Standard/Free-style

**Given** `OXXXXXO` (hai đầu đều là quân Trắng)
**When** `detectOutcome` với `vn`
**Then** `{ kind: 'continue' }` — đây là **luật chặn hai đầu**, differentiator của sản phẩm.

**And When** với `standard` và `freestyle`
**Then** `{ kind: 'win', winner: 'black' }` — hai ruleset này chặn hai đầu vẫn thắng.

### AC4 — R4: overline — ba kết quả khác nhau

**Given** `_XXXXXX_` (6 quân, hai đầu trống)
**When** `vn` → **win**; `standard` → **continue**; `freestyle` → **win**

**And Given** `OXXXXXXO` (6 quân, hai đầu bị chặn)
**When** `vn` → **continue**; `standard` → **continue**; `freestyle` → **win**

**And Given** `OXXXXXX_` (6 quân, chặn một đầu)
**When** `vn` → **win**; `standard` → **continue**

> Đây là bộ test phân biệt ba ruleset. Nếu chỉ một dòng sai, AC4 fail.

### AC5 — R5: bàn đầy không ai thắng thì hòa

**Given** bàn đã đầy hoàn toàn và nước đi cuối không tạo chuỗi 5 hợp lệ
**When** `detectOutcome`
**Then** `{ kind: 'draw' }`.

**Và** nước đi cuối **tạo được** 5 hợp lệ trên bàn đầy → `win`, không phải `draw`.

### AC6 — R6 + hình học: 4 hướng, double threat, biên bàn

**Given** chuỗi 5 theo **hàng ngang**, **cột dọc**, **chéo xuống-phải**, **chéo xuống-trái**
**When** `detectOutcome`
**Then** cả 4 hướng đều trả `win`.

**And Given** nước đi tạo đồng thời hai chuỗi 5 (hai hướng khác nhau)
**Then** `win` (R6 — double threat).

**And Given** chuỗi 5 nằm sát biên bàn (một đầu ra ngoài bàn)
**Then** `win` — biên bàn tính là "bị chặn", và một đầu bị chặn vẫn thắng (R2).

**And Given** 4 quân liền (chưa đủ 5)
**Then** `continue`.

### AC7 — NFR-P4: < 5ms trên bàn 19×19

**Given** bàn 19×19 với 200 quân ngẫu nhiên
**When** gọi `detectOutcome` 1.000 lần
**Then** p95 < 5ms mỗi lần (đo bằng `performance.now()`, assert p95 chứ không phải trung bình — trung bình che giấu outlier).

### AC8 — Guard `implemented` chặn ruleset chưa ship

**Given** `detectOutcome` nhận `ImplementedRulesetId`
**When** truyền `'renju'`
**Then** **compile fail** (`@ts-expect-error`).

**Và** tầng thấp `detectOutcomeForSpec` vẫn xử lý được spec bất kỳ — nhờ đó story 1-8 chỉ cần bật `implemented: true`, không sửa engine.

---

## Tasks/Subtasks

> Tổng 4 ngày. Task 1 là thuật toán, 2–4 là ba trục luật, 5 là hình học, 6 là hiệu năng, 7 là verify.

### Task 1 — `core/rules/detect-outcome.ts`: khung + quét một đường (1d) → AC1, AC2

- [ ] `cellAt(board, row, col): Cell | undefined` — `undefined` = ngoài bàn, `null` = trống
- [ ] `DIRECTIONS` — 4 hướng, mỗi hướng là `[dRow, dCol]`
- [ ] `countRun(board, pos, dir, player)` — đếm quân liền mạch theo một hướng
- [ ] `endsOf(board, start, end, dir)` — trạng thái hai đầu của một đoạn (dùng chung cho cả chuỗi và đoạn con)
- [ ] `verdictForEnds(ends, rule)` — ánh xạ `EndCondition` → win / no-win

### Task 2 — `evaluateRun`: ba trục `length` / `overline` / `scan` (1d) → AC3, AC4

- [ ] `runLen < length` → no-win
- [ ] `runLen === length` → `verdictForEnds`
- [ ] `runLen > length` + `overline: 'wins'` → win
- [ ] `runLen > length` + `overline: 'loss'` → **loss** (dùng ở story 1-8)
- [ ] `runLen > length` + `overline: 'no-win'` + `scan: 'whole-run'` → no-win
- [ ] `runLen > length` + `overline: 'no-win'` + `scan: 'five-subsegment'` → duyệt mọi đoạn con dài `length`

### Task 3 — `detectOutcomeForSpec`: gộp 4 hướng + ưu tiên (0,5d) → AC6, AC8

- [ ] Xét **cả 4 hướng**, không dừng ở kết quả đầu tiên
- [ ] Ưu tiên: **loss > win > no-win** (RIF: nước cấm thua kể cả khi đồng thời tạo 5)
- [ ] `loss` → `{ kind: 'win', winner: otherPlayer(player) }`
- [ ] Không thắng → kiểm bàn đầy → `draw` / `continue`

### Task 4 — `detectOutcome`: wrapper có guard (0,3d) → AC8

- [ ] `detectOutcome(board, move, ruleset: ImplementedRulesetId)` → tra `RULESETS[ruleset]`
- [ ] `detectOutcomeForSpec` export riêng, ghi rõ "tầng thấp, dùng cho test + story 1-8"

### Task 5 — Test hình học + double threat + biên (1d) → AC6

- [ ] 4 hướng × 3 ruleset
- [ ] Double threat (chữ L, chữ thập)
- [ ] Sát biên (4 cạnh + 4 góc)
- [ ] Chuỗi 4 → `continue`
- [ ] Nước đi ở giữa chuỗi (không phải đầu/cuối) vẫn phát hiện đúng

### Task 6 — Test hiệu năng (0,5d) → AC7

- [ ] Bàn 19×19, 200 quân, 1.000 lần đo
- [ ] Assert **p95** < 5ms, không phải trung bình

### Task 7 — Verify + bằng chứng (0,2d) → AC1–AC8

- [ ] `pnpm verify` exit 0
- [ ] Ghi bảng bằng chứng từng AC
- [ ] Ghi rõ cái gì CHƯA verify (Renju/Swap2)

---

## Dev Notes

### Bảng quyết định — đọc từ trên xuống, dòng đầu khớp là kết quả

| # | Điều kiện | Kết quả |
|---|---|---|
| 1 | `runLen < length` | no-win |
| 2 | `runLen === length` | theo `ends` (R1/R2/R3) |
| 3 | `runLen > length` ∧ `overline = 'wins'` | **win** |
| 4 | `runLen > length` ∧ `overline = 'loss'` | **loss** |
| 5 | `runLen > length` ∧ `overline = 'no-win'` ∧ `scan = 'whole-run'` | no-win |
| 6 | `runLen > length` ∧ `overline = 'no-win'` ∧ `scan = 'five-subsegment'` | duyệt đoạn con |

### Vì sao phải xét **cả 4 hướng** rồi mới quyết

Dừng ở kết quả đầu tiên là sai với Renju: nước đi có thể vừa tạo 5 ở hàng ngang (thắng) vừa tạo 6 ở cột dọc (Đen → **thua ngay**). RIF nói nước cấm thua. Nếu dừng ở hướng ngang, engine báo thắng — sai.

Ở v1 (`loss` chỉ có ở Renju chưa implement) điều này chưa quan trọng, nhưng code đúng ngay từ đầu rẻ hơn sửa sau.

### `five-subsegment` — "đầu bị chặn" gồm cả **quân mình**

Đây là điểm tinh tế nhất. Với `_XXXXXX_`, chuỗi dài 6. Đoạn con `[0..4]`:
- đầu trái = ô trống → **không bị chặn**
- đầu phải = quân thứ 6, **cùng màu** → **bị chặn**

⇒ chặn 1 đầu ⇒ R2 ⇒ **thắng**.

Nếu coi "quân mình không tính là chặn" thì đoạn này thành 2 đầu trống → vẫn thắng (R1). Kết quả trùng ở case này, **nhưng khác** ở `OXXXXXX_`: đoạn `[1..5]` có đầu trái = quân mình (bị chặn) và đầu phải = trống → 1 chặn → thắng. Còn đoạn `[0..4]` có đầu trái = quân Trắng, đầu phải = quân mình → 2 chặn → không thắng. Nếu "quân mình không chặn" thì đoạn `[0..4]` thành 1 chặn (trái) → cũng thắng. Kết quả vẫn trùng.

Case phân biệt thật: `OXXXXXXO` — mọi đoạn con đều có đầu là quân mình hoặc quân địch ⇒ 2 chặn ⇒ **không thắng**. Nếu "quân mình không chặn" thì mọi đoạn thành 1 chặn ⇒ **thắng** — **SAI**. Vậy quy tắc "quân mình cũng là chặn" là bắt buộc để AC4 đúng.

### Biên bàn tính là **bị chặn**

`XXXXX|` (5 quân sát biên phải): đầu phải ra ngoài bàn ⇒ bị chặn ⇒ R2 ⇒ thắng. Đúng với mọi biến thể gomoku. Nếu coi biên là "trống" thì `XXXXX|` thành 2 đầu trống — cũng thắng, nhưng `|XXXXX|` trên bàn hẹp sẽ thành 2 đầu trống ⇒ thắng, trong khi thực tế phải là 2 chặn ⇒ VN không thắng.

### Hiệu năng — vì sao O(1) chứ không O(n²)

Chỉ cần xét các đường **đi qua nước đi vừa rồi**. Một nước đi chỉ có thể tạo chuỗi mới trên 4 đường đó. Tối đa 4 hướng × 9 ô = 36 lần đọc ô. Không phụ thuộc kích thước bàn.

Ngoại lệ duy nhất: kiểm bàn đầy là O(n²) = 361 ô. Dùng `.every()` để thoát sớm ở ô trống đầu tiên — thực tế gần như luôn thoát sau vài ô. Đo lại ở Task 6.

### `cellAt` trả `undefined` cho ngoài bàn, không phải `null`

Phải phân biệt ba trạng thái:
- `undefined` — ngoài bàn ⇒ **bị chặn**
- `null` — ô trống ⇒ **không bị chặn**
- `'black' | 'white'` — có quân ⇒ **bị chặn**

Nếu gộp `undefined` vào `null` thì biên bàn thành "trống" và AC6 (sát biên) sai.

### Vì sao export cả `detectOutcomeForSpec`

`detectOutcome` nhận `ImplementedRulesetId` để guard chặn `'renju'` ở mức compile. Nhưng nếu chỉ có hàm đó thì nhánh `overline: 'loss'` **không thể test** (Renju chưa implement) — thành code chết không ai kiểm.

`detectOutcomeForSpec` nhận `RulesetSpec` bất kỳ, nên test dựng được spec giả có `overline: 'loss'` và chứng minh nhánh đó chạy đúng. Story 1-8 khi bật Renju sẽ dùng lại đúng nhánh này.

### Ràng buộc bất biến

| # | Ràng buộc | Story này |
|---|---|---|
| I1 | `client/` không import `core/rules` | Không đổi — AC8 vẫn kiểm |
| **I2** | `core/` chỉ import `shared/types` | ✅ Trọng tâm — `detect-outcome.ts` chỉ import `../../shared/types` + `./types` + `./rulesets` |
| I3 | Chỉ `server/repo/*` chạy SQL | Không đổi — không chạm DB |
| I4 | Validate nước đi ở server | Một phần — hàm này là lõi của validation (4-2 gọi) |
| I5 | `app/(marketing)/*` không import `client/board/*` | Chưa |
| I6 | `move_log` chỉ append | Đã có (1-3) |

### Điều KHÔNG làm trong story này

| Không làm | Vì sao | Story nào |
|---|---|---|
| `applyMove` / `replay` | Cần `detectOutcome` xong trước | 1-6 |
| Phát hiện nước cấm 3-3 / 4-4 | Đệ quy, 4,5–5,5 ngày | 1-8 (v1.1) |
| State machine Swap2 | Không liên quan điều kiện thắng | 1-9 (v1.1) |
| Test suite đầy đủ 100% coverage | Story riêng | 1-7 |
| Kiểm tra `move.player` có đúng lượt | Đó là việc của `applyMove` | 1-6 |

### Bài học từ story 1-4

| Bài học | Áp dụng vào 1-5 |
|---|---|
| `scan` là trục riêng, không suy ra từ `overline` | `evaluateRun` xử lý 3 trục độc lập |
| Bảng kỳ vọng chép từ PRD, không chép từ code | Test AC4 dựng thế cờ bằng tay, không đọc từ `RULESETS` |
| Guard phải là type predicate | AC8 dùng `@ts-expect-error` |
| Verify bằng thực nghiệm, không tin lý thuyết | AC7 đo p95 thật, không ước lượng |
| Ghi rõ cái gì CHƯA verify | Nhánh `loss` chỉ test qua spec giả |

---

## Dev Agent Record

**Implementation Plan:**

1. **Viết story trước khi code** — ba quyết định thiết kế phải chốt trước vì chúng định hình toàn bộ thuật toán: (a) `cellAt` phải phân biệt `undefined`/`null`/quân, (b) "quân mình cũng là chặn", (c) xét hết 4 hướng rồi mới quyết vì `loss > win`.
2. `tests/helpers/board.ts` — helper vẽ thế cờ bằng ký tự, để test **đọc như hình**.
3. `src/core/rules/detect-outcome.ts` — `cellAt` → `runThrough` → `endsOf` → `verdictForEnds` → `evaluateRun` → `scanSubsegments` → `verdictOfMove` → `detectOutcomeForSpec` → `detectOutcome`.
4. Test AC1–AC6, AC8 (40 test).
5. Test AC7 hiệu năng (4 test) — đo theo **lô**, không từng lần gọi.
6. Verify + chứng minh AC8 hai chiều.
7. Chạy trên `dist/` thật để kiểm tra bảng phân biệt 3 ruleset.

**Debug Log:**

1. **Helper ép bàn phải vuông — sai với cách viết test.**
   Test tự nhiên viết 3 hàng × 9 cột (chỉ vẽ phần liên quan). Helper ném `Hàng 0 dài 9, cần 3`. Sửa: chỉ yêu cầu **các hàng bằng nhau**, không yêu cầu vuông. Ghi chú rõ trong code: bàn thật luôn vuông, nhưng engine không giả định — nó chỉ đọc toạ độ, và test ngắn hơn thì dễ đọc hơn.

2. **Marker "nước đi vừa rồi" bằng chữ thường — dễ viết sai.**
   Ban đầu tôi viết `'.oooooo..'` cho 6 quân Trắng ⇒ helper báo "nhiều hơn một nước đi". Chữ `o` thường vừa là "quân Trắng" vừa là "nước đi cuối" — không phân biệt được khi có 6 cái.
   ⇒ Sửa test: dùng `placeRun` + `place` cho các case nhiều quân, chỉ dùng ký tự cho thế cờ ngắn. Đây là đánh đổi có ý thức: ký tự đọc dễ hơn, nhưng phải có đúng một chữ thường.

3. **Bốn test của tôi sai, engine đúng.** Quan trọng nhất:
   - `XXXXxO` — tôi tưởng "một đầu chặn", thực ra **cả hai** (biên trái + quân Trắng). Cần `.XXXXxO`.
   - `XXXXXxX` (7 quân) — tôi tưởng chặn 2 đầu, nhưng đoạn con có đầu phải **trống** ⇒ VN thắng. Engine đúng.

4. **Phát hiện hệ quả toán học của luật VN: trên bàn ĐẦY, VN KHÔNG BAO GIỜ THẮNG.**
   Vì mọi ô đều có quân ⇒ hai đầu của mọi đoạn 5 đều bị chặn ⇒ R3 luôn đúng. Standard/Free-style thì thắng bình thường.
   Đây **không phải bug** — là hệ quả trực tiếp của "chặn hai đầu". Đã viết thành 2 test riêng để không ai "sửa" nó thành bug sau này. Thực tế gần như không xảy ra (bàn 15×15 = 225 nước).

5. **`performance.now()` không đủ chính xác để đo từng lần gọi.**
   Lần chạy đầu ra `p50=0.000ms`, `p95=0.001ms` — trông rất tốt nhưng **vô nghĩa**: hàm chạy ~1–2μs, còn `performance.now()` có overhead ~50–100ns và kết quả bị làm tròn. Test "xanh" mà không chứng minh gì.
   ⇒ Đo theo **lô** (`BATCH = 200` lần trong một lần bấm giờ, chia ra). Overhead bị chia cho 200 nên không đáng kể. Số thật sau khi sửa: worst case (chuỗi 19 quân) p95 = **0.004ms**.

6. **Test hiệu năng cần RNG có seed.**
   `Math.random()` làm test flaky — một lần chạy chậm bất thường sẽ đỏ ngẫu nhiên, không tái hiện được. Dùng mulberry32 (5 dòng) với seed cố định.

7. **`import` đặt giữa file — sai convention.**
   Khi thêm AC8 vào `ac3-type-proof.ts`, tôi chèn `import` ngay chỗ dùng (giữa file). Chuyển lên đầu file.

8. **Kiểm chứng AC8 hai chiều, không tin "typecheck xanh".**
   Đổi `ruleset: ImplementedRulesetId` → `ruleset: RulesetId` ⇒ `tsc` báo `TS2578 Unused '@ts-expect-error' directive` ⇒ test thật sự bắt được. Khôi phục ⇒ exit 0.

**Completion Notes:**

Toàn bộ AC đạt. `pnpm verify` exit 0 với **171 test pass** (tăng từ 127 → 171; story này thêm 44 test).

| AC | Kết quả | Bằng chứng |
|---|---|---|
| **AC1** | ✅ PASS | R1: 5 quân hai đầu trống ⇒ `win` cho cả 3 ruleset. Test cả 4 hướng (ngang, dọc, chéo ↘, chéo ↙) + quân Trắng. |
| **AC2** | ✅ PASS | R2: `OXXXXx_` và `_XXXXxO` ⇒ `win` cả 3 ruleset. Có test riêng khẳng định "đây là khác biệt cốt lõi" — nếu engine hiểu sai R2 thì đỏ. |
| **AC3** | ✅ PASS | R3: `OXXXXxO` ⇒ VN `continue`, Standard/Free-style `win`. Đây là differentiator. Thêm test `OXXXXXxXO` (7 quân) chứng minh "quân mình cũng là chặn". |
| **AC4** | ✅ PASS | Bảng 3 ruleset phân biệt được kiểm bằng **5 thế cờ × 3 ruleset**: `_XXXXXX_`, `OXXXXXXO`, `OXXXXXX_`, `_XXXXXXO`, `_XXXXXXX_`. Mỗi thế có test riêng cho từng ruleset. |
| **AC5** | ✅ PASS | Bàn 15×15 đầy không có 5 ⇒ `draw` cả 3 ruleset. Bàn đầy + 5 quân chặn 2 đầu ⇒ **VN `draw`**, Standard/Free-style `win` (hệ quả toán học, xem Debug Log #4). Bàn chưa đầy ⇒ `continue`. |
| **AC6** | ✅ PASS | 4 hướng × 3 ruleset; double threat (ngang+dọc, hai chéo); nước đi ở **giữa** chuỗi; sát biên 4 phía + góc; chuỗi 4 ⇒ `continue`; quân địch không bị đếm. Test then chốt: 5 quân chạm **cả hai** biên ⇒ VN `continue` (biên = chặn), Standard `win`. |
| **AC7** | ✅ PASS | Đo theo lô 200 lần × 20 batch. **Worst case (chuỗi 19 quân): p95 = 0.0040ms** — dưới ngưỡng 5ms **1250×**. Bàn 15→35 (5.4× diện tích): p95 0.0009 → 0.0015ms (1.67×) ⇒ **không quét toàn bàn**, đúng thiết kế. Bàn đầy: p95 = 0.0016ms. |
| **AC8** | ✅ PASS (2 chiều) | `@ts-expect-error` trên `detectOutcome(..., 'renju')`. Chiều 1: typecheck exit 0 ⇒ directive "được dùng" ⇒ guard hoạt động. Chiều 2: nới `ImplementedRulesetId` → `RulesetId` ⇒ `TS2578` ⇒ test bắt được. Tầng thấp `detectOutcomeForSpec` test được nhánh `overline: 'loss'` bằng spec giả (4 test). |

**Bảng phân biệt 3 ruleset — chạy trên `dist/` thật:**

```
thế cờ                     VN          Standard    Free-style
_XXXXXX_ 6q, 2 đầu trống   win:black   continue    win:black
OXXXXXXO 6q, 2 đầu chặn    continue    continue    win:black
OXXXXX_  5q, 1 đầu chặn    win:black   win:black   win:black
OXXXXXO  5q, 2 đầu chặn    continue    win:black   win:black
_XXXXX_  5q, 2 đầu trống   win:black   win:black   win:black
```

Đọc theo hàng thấy ngay: VN khác Standard ở **đúng 2 chỗ** (hàng 1 và 4) — chính là R4 `scan: five-subsegment` và R3 `bothBlocked: false`.

**Chưa verify / giới hạn đã biết:**
- Renju chưa implement. Nhánh `overline: 'loss'` chỉ test qua spec giả (4 test). Khi story 1-8 bật `implemented: true`, cần test lại với `RULESETS.renju` thật.
- Nước cấm 3-3 / 4-4 chưa có logic (story 1-8).
- Test hiệu năng đo trên máy dev (Node v26.13.1, Windows). Trên VPS CX22 (2 vCPU) số có thể cao hơn 2–3×, vẫn dư ngưỡng 5ms.
- `detectOutcome` giả định bàn đã có quân của `move` — `applyMove` (story 1-6) chịu trách nhiệm đặt quân trước khi gọi.

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/core/rules/detect-outcome.ts` | Mới | `detectOutcome`, `detectOutcomeForSpec`, `cellAt`, `runThrough`, `endsOf`, `evaluateRun`, `scanSubsegments` |
| `tests/helpers/board.ts` | Mới | `parseBoard` (vẽ thế cờ bằng ký tự), `emptyBoard`, `place`, `placeRun` |
| `tests/unit/detect-outcome.test.ts` | Mới | AC1–AC6, AC8 (40 test) |
| `tests/unit/detect-outcome-perf.test.ts` | Mới | AC7 (4 test), đo theo lô |
| `tests/unit/ac3-type-proof.ts` | Sửa | Thêm chiều 5 — `detectOutcome` từ chối `'renju'` |

---

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Ba trục `length`/`overline`/`scan`, ưu tiên loss > win, biên bàn = bị chặn. |
| 2026-11-28 | **Implement xong**, status → `review`. 44 test mới (171 tổng). AC1–AC8 PASS. Phát hiện: trên bàn đầy VN không bao giờ thắng (hệ quả của R3). |
