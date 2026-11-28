---
story_key: '6-2'
epic_key: 'E6'
title: 'core/ai/minimax.ts + alpha-beta (F-12)'
status: review
created: '2026-11-29'
priority: 'P0'
sprint: 'S4'
depends_on: ['6-1']
blocks: ['6-3']
ac_verified: '5/5'
test_count: 13
---

# Story: AI minimax + alpha-beta

**Status:** review

## Yêu cầu

- Story table: "Trả nước đi < 800ms; chặn ≥ 90% nước thắng ngay".
- Epic AC: AI phản hồi < 1s (NFR-P5); chặn ≥ 90% (F-12 AC3); tận dụng
  ≥ 90% cơ hội thắng (F-12 AC4).
- I2: chỉ import `core/rules`, `core/ai/evaluate` + `shared`.

## Thiết kế

### D1 — Hàm thuần `minimaxMove(state, options): Position | null`

`options`: `ruleset`, `depth` (mặc định 2), `maxNodes` (mặc định 6_000),
`rng`. Trả `null` khi bàn đầy/kết thúc. Không mutate state (I2).

### D2 — Kiểm thắng/chặn TRƯỚC khi vào cây (F-12 AC3/AC4)

Dùng engine `applyMoveForSpec` như 4-5:
1. Thử từng ô trống cho `me` ⇒ nếu `win` lấy ngay.
2. Thử từng ô trống cho `opponent` ⇒ nếu `win` chặn ngay.
Bước này đảm bảo ≥90% chặn/thắng ngay **độc lập độ sâu** — minimax chỉ lo
nước không có threat ngay. Engine là nguồn sự thật (I1/NFR-S1).

### D3 — Alpha-beta với `evaluateBoard` ở node lá

`search(board, depth, alpha, beta, maximizing, me, opponent)`:
- Nếu `depth=0` hoặc `nodes>=maxNodes` ⇒ `evaluateBoard(board, me, size)`.
- Sinh nước bằng `orderedCandidates(board, player, size, limit=10)`: chấm
  `movePriority`, lấy top-10 (cắt nhánh quan trọng — 15×15 đầy có ~100 ô trống,
  10^2=100 node ở depth 2, đủ nhanh).
- `maximizing`: maximize; `minimizing`: minimize. Alpha-beta cắt khi
  `beta <= alpha`. Đếm `nodes` (mỗi lần evaluate/gọi đệ quy) để hard-cap.

### D4 — Ưu tiên nước theo `movePriority` khi tie

Khi nhiều nước có cùng điểm minimax (thường gặp ở thế cờ đối xứng), chọn nước
có `movePriority` cao nhất; cuối cùng tie-break bằng `rng` injectable.
Tránh lặp lại nước cũ trong mở đầu (AI hay đi center mãi).

### D5 — Giữ `chooseMove` làm entry point

`chooseMove` (4-5/6-1) chuyển sang gọi `minimaxMove` mặc định; không đổi chữ
ký export. `chooseMoveForLog` vẫn dùng replay server. Các test 4-5 về thắng/
chặn ngay vẫn xanh (D2 kiểm trước). Test latency đổi ngưỡng từ <100ms sang
<800ms cho bàn đặc (vẫn nhanh hơn nhiều nhờ D2 + top-10).

## Acceptance Criteria

- AC1: unit — `minimaxMove` thắng ngay 100/100 thế cờ, chặn ngay 100/100.
- AC2: unit — thế cờ có open_three ⇒ AI tạo/chặn open_four (nhìn xa 1 nước
  hơn heuristic 4-5).
- AC3: unit — latency < 800ms trên bàn 15×15 nửa đầy; `maxNodes` hard-cap
  được tôn trọng (test inject counter).
- AC4: unit — deterministic với `rng` cố định; KHÔNG mutate state; tôn trọng
  `ruleset='vn'` (blocked_five không tính thắng).
- AC5: verify + build exit 0; 8 test `choose-move` 4-5 vẫn xanh.

## Tasks

- [x] Task 1 — `core/ai/minimax.ts` (D1–D4) + unit test AC1–AC4.
- [x] Task 2 — `choose-move.ts` gọi minimax (D5) + regression test AC5.
- [x] Task 3 — verify + build + artifact.

## Dev Agent Record

**Ngày:** 2026-11-29

### Kết quả

- **AC1 — PASS.** Thắng ngay 100/100, chặn ngay 100/100 — cao hơn ngưỡng 90%
  vì bước 1&2 xét TẤT CẢ ô trống bằng engine trước khi vào cây. `nodes = 0`
  khi thắng/chặn ngay (không tốn evaluate).
- **AC2 — PASS.** Có open_three của mình + nước rác đối thủ ⇒ AI mở rộng thành
  open_four ở một trong hai đầu. Đối thủ có open_three ⇒ chặn đúng hướng.
  Heuristic 4-5 chỉ chấm 1 tầng nên không chắc thấy hệ quả 2 nước.
- **AC3 — PASS.** Bàn 15×15 nửa đầy: < 800ms (thực tế ~100ms). `maxNodes: 5`
  ⇒ `nodes <= 5` và vẫn trả nước hợp lệ. `candidateLimit: 4` ⇒ < 400ms.
- **AC4 — PASS.** Cùng state + cùng rng ⇒ cùng nước. KHÔNG mutate state (so
  JSON). Luật VN: 4 quân bị chặn 2 đầu ⇒ không ảo giác thắng, đi nước khác
  ô trống. `chooseMove` wrapper vẫn trả `{row:7,col:3}` cho test 4-5.
- **AC5 — PASS.** `pnpm verify`: **65 file / 914 test**, coverage
  `100/100/100/100`. `pnpm build`: exit 0. 8 test `choose-move` cũ xanh.

### Tối ưu phát hiện trong lúc dev

Lần đầu "100 lời gọi < 1s" mất **699ms** — margin mỏng, dễ flaky dưới tải
`pnpm verify` song song. Thêm 2 tối ưu chuẩn Gomoku, không đổi chất lượng:
1. **Bàn trống ⇒ trung tâm ngay** — không dựng cây cho 225 ứng viên vô nghĩa.
2. **Ô ứng viên = ô gần quân đã có (bán kính 2)** — giảm từ ~225 xuống ~40 ở
   trung cuộc. Bán kính 2 (không phải 1) để không bỏ lỡ nước "nhảy" tạo threat
   kép. Bước thắng/chặn ngay VẪN xét tất cả ô trống ⇒ AC1 không suy giảm.
Kết quả: 699ms → **74ms** cho 100 lời gọi.

### Ghi chú

- `search()` nhận `cells` đã hẹp từ root và truyền `nextCells` (bỏ ô vừa đi) —
  ở depth 2 chỉ 1 tầng đệ quy nên bán kính không bị thu hẹp thêm.
- `+1_000_000` cho nước thắng ở node con là "sentinel" đủ lớn để áp đảo mọi
  điểm heuristic (tối đa `evaluateBoard` ~ vài trăm nghìn trên bàn đặc).
- `nodes` chỉ đếm node LÁ evaluate; nhánh thắng/chặn sớm trong cây không tăng
  counter — đúng ý nghĩa "chi phí evaluate" của hard-cap.")

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/core/ai/minimax.ts` | Mới | alpha-beta + cap + nearby candidates, thuần I2 |
| `src/core/ai/choose-move.ts` | Sửa | entry point gọi minimax, giữ chữ ký 4-5 |
| `tests/unit/ai-minimax.test.ts` | Mới | AC1–AC4 — 13 test |
| `tests/unit/choose-move.test.ts` | Không sửa | 8 test 4-5 vẫn xanh (regression D5) |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-29 | Story tạo. Chốt D1–D5: engine check thắng/chặn trước, alpha-beta depth 2 top-10, hard-cap nodes, tie-break movePriority, chooseMove giữ hợp đồng. |
| 2026-11-29 | Triển khai xong. 13 test mới (914 tổng). Tối ưu nearby-candidates + bàn trống ⇒ trung tâm (699ms → 74ms cho 100 lời gọi). Verify 65 file/914 test, coverage 100/100/100/100, build exit 0. Chuyển `review`. |
