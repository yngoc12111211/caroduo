---
story_key: '6-1'
epic_key: 'E6'
title: 'core/ai/evaluate.ts — heuristic chấm điểm thế cờ (F-12)'
status: review
created: '2026-11-29'
priority: 'P0'
sprint: 'S4'
depends_on: ['1-6']
blocks: ['6-2']
ac_verified: '6/6'
test_count: 20
---

# Story: AI evaluate heuristic

**Status:** review

## Yêu cầu

- Story table: "Chấm được thế cờ mở/đóng; ưu tiên nước tạo 4, chặn 4".
- Epic AC: AI phản hồi < 1s (NFR-P5); chặn ≥ 90% nước thắng ngay (F-12 AC3);
  tận dụng ≥ 90% cơ hội thắng (F-12 AC4).
- I2: `core/ai` chỉ import `core/rules` + `shared` — không React/DB/HTTP.

## Vấn đề hiện tại

`src/core/ai/choose-move.ts` (4-5) có `shapeScore` private: `(length-1)^2*10 +
openEnds*5` + center bias. Chạy tốt nhưng:
1. Không phân loại được threat (open four / four / open three…), nên 6-2
   minimax không có hợp đồng để chấm node lá.
2. Không có khái niệm "thế cờ mở/đóng" tường minh cho luật VN — 5 hàng mà
   CẢ HAI đầu bị chặn thì KHÔNG thắng (differentiator #1, D2).
3. Chưa tách bạch tấn công/phòng thủ — muốn chặn 4 của đối thủ phải tự nhân
   trọng số ở場所 khác nhau.

## Quyết định

### D1 — Module thuần `src/core/ai/evaluate.ts`

Không import `choose-move` (tránh cycle). `choose-move` sẽ NHẬP lại hàm từ
`evaluate` để chỉ còn MỘT nguồn heuristic (tránh drift giữa 4-5 và 6-2).
I2 giữ nguyên: chỉ `../../shared/types`.

### D2 — `classifyThreat(length, openEnds)` + bảng điểm

`ThreatKind = five | blocked_five | open_four | four | open_three | three |
open_two | none`. Điểm: five `1_000_000`, open_four `100_000`, four `10_000`,
open_three `3_000`, three `300`, open_two `100`, blocked_five `50` (VN: 5 mà
cả 2 đầu bị chặn ⇒ KHÔNG thắng), none `0`.

Phân loại theo `length` + số đầu còn trống (ô trong bàn VÀ chưa có quân):
- `length >= 5` ⇒ `five` trừ khi `openEnds === 0` ⇒ `blocked_five`.
- `length = 4/3` ⇒ open nếu 2 đầu trống, simple nếu 1, else `none`.
- `length = 2` ⇒ `open_two` khi 2 đầu trống.

### D3 — `evaluateMove(board, move, player, size)`: tổng 4 hướng + center bias

Điặt quân vào ô trống, đếm chuỗi liên tục qua ô đó theo 4 hướng
(ngang/dọc/2 chéo), cộng điểm threat của từng hướng + center bias
`4 - |row-center| - |col-center|` (heuristic kinh điển, giữ từ 4-5).
Ô đã có quân / ngoài bàn ⇒ `Number.NEGATIVE_INFINITY` (caller không được chọn).
`threatAt(...)` trả threat CAO NHẤT của 4 hướng — tiện cho test/6-2.

### D4 — `movePriority` (tấn công + chặn) & `evaluateBoard` (node lá)

`movePriority(board, move, me, size) = evaluateMove(me) + 0.9 *
evaluateMove(opponent)`. Hệ số 0.9: nếu tôi có five (1M) vẫn ưu tiên thắng
hơn chặn five đối thủ (900k); nhưng open_four của đối thủ (90k) > open_three
của tôi (3k) ⇒ chặn 4 đúng (F-12 AC3).

`evaluateBoard(board, me, size)` = tổng trên mọi ô trống của
`evaluateMove(me) - 0.9 * evaluateMove(opponent)` — dùng cho node lá minimax
ở 6-2. Không gọi engine (evaluate là heuristic, không phải nguồn sự thật:
kết thúc ván vẫn do `applyMoveForSpec` quyết như 4-2).

### D5 — Giữ nguyên hợp đồng `chooseMove`

`chooseMove` vẫn ưu tiên (1) thắng ngay qua engine, (2) chặn qua engine, (3)
xếp hạng bằng `evaluateMove`. Chỉ thay `shapeScore` private bằng hàm public —
không đổi dòng nào của logic 1&2 để không đụng AC đã xanh của 4-5.

## Acceptance Criteria

- AC1: unit — `classifyThreat` phân loại đúng open/simple/blocked ở mọi length
  0..6, kể cả `blocked_five` (five cả 2 đầu bị chặn).
- AC2: unit — `evaluateMove` chấm điểm thế MỞ cao hơn thế ĐÓNG (cùng 3 quân,
  khác số đầu bị chặn); open_four > four > open_three > open_two.
- AC3: unit — `movePriority` chọn ô chặn open_four của đối thủ thay vì
  open_three của mình; nhưng vẫn chọn five của mình thay vì chặn five đối thủ.
- AC4: unit — `threatAt` trả đúng threat cao nhất; `evaluateMove` ô đã chiếm ⇒
  `-Infinity`, không mutate board (I2/freeze).
- AC5: unit — `evaluateBoard` thuần, deterministic, 15×15 < 100ms; tích hợp
  `chooseMove` vẫn pass 100% test 4-5 + latency < 100ms.
- AC6: verify + build exit 0.

## Tasks

- [x] Task 1 — `core/ai/evaluate.ts` (D1–D4) + unit test AC1–AC4.
- [x] Task 2 — refactor `choose-move.ts` dùng `evaluateMove` (D5) + test AC5.
- [x] Task 3 — verify + build + artifact.

## Dev Agent Record

**Ngày:** 2026-11-29

### Kết quả

- **AC1 — PASS.** `classifyThreat(length, openEnds)` trả 8 loại
  (`five`/`blocked_five`/`open_four`/`four`/`open_three`/`three`/`open_two`/
  `none`). 5 mà CẢ HAI đầu bị chặn ⇒ `blocked_five` (50 điểm), thấp hơn cả
  `open_four` — tôn trọng luật VN (D2, differentiator #1). 6 unit test.
- **AC2 — PASS.** `evaluateMove(board, move, player, size)` cộng điểm threat
  của 4 hướng + center bias; thế mở điểm cao hơn thế bị chặn; thứ tự
  `open_four > four > open_three > open_two` đúng. Ô đã chiếm/ngoài bàn ⇒
  `-Infinity`. 4 unit test.
- **AC3 — PASS.** `movePriority` (`mine + 0.9 × opponent`) chọn ô chặn
  open_four đối thủ thay vì phát triển open_three mình; nhưng five của mình
  vẫn cao hơn chặn five đối thủ. 3 unit test.
- **AC4 — PASS.** `threatAt` trả threat cao nhất qua nước đi (đã kiểm chéo
  `\` và `/`); `evaluateBoard`/`evaluateMove`/`movePriority`/`threatAt` đều
  KHÔNG mutate board (so sánh JSON trước/sau). 4 unit test.
- **AC5 — PASS.** `evaluateBoard` thuần, deterministic; phản đối xứng tuyệt
  đối khi `opponentWeight=1`, hệ số 0.9 tạo chênh có chủ đích; 15×15 chấm
  < 100ms. 3 unit test. 8 test `choose-move` của 4-5 vẫn xanh sau refactor
  (thay `shapeScore` private bằng `evaluateMove` public, logic thắng/chặng
  bằng engine GIỮ NGUYÊN).
- **AC6 — PASS.** `pnpm verify`: **64 file / 901 test**, coverage
  `100/100/100/100`. `pnpm build`: exit 0.

### Ghi chú

- `emptyCells` trong `choose-move` đổi lấy `state.boardSize` thay vì
  `board.length` — đúng khi bàn 19×19 (R8) và tránh lệch nếu mảng có padding.
- Không import engine trong `evaluate.ts`: đây là ƯỚC LƯỢNG cho minimax (6-2),
  nguồn sự thật kết thúc ván vẫn là `applyMoveForSpec` (I2/NFR-S1).
- `blocked_five` là khác biệt thiết kế so với Gomoku thường: ở luật VN 5 mà
  cả 2 đầu bị chặn KHÔNG thắng ⇒ AI không được "tưởng nhầm" rồi bỏ lỡ nước
  thật. Engine vẫn quyết cuối cùng.")

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/core/ai/evaluate.ts` | Mới | threat classification + scoring thuần (I2) |
| `src/core/ai/choose-move.ts` | Sửa | dùng evaluateMove thay shapeScore private; emptyCells theo boardSize |
| `tests/unit/ai-evaluate.test.ts` | Mới | AC1–AC5 — 20 test |
| `tests/unit/choose-move.test.ts` | Không sửa | 8 test 4-5 vẫn xanh (regression D5) |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-29 | Story tạo. Chốt D1–D5: module thuần, bảng điểm threat, movePriority 0.9, evaluateBoard cho minimax, giữ hợp đồng chooseMove. |
| 2026-11-29 | Triển khai xong. 20 test mới (901 tổng). Verify 64 file/901 test, coverage 100/100/100/100, build exit 0. Chuyển `review`. |
