---
story_key: '6-5'
epic_key: 'E6'
title: 'Hiệu chỉnh AI bằng ván thật (F-12 AC2 — win rate 40–60%)'
status: review
created: '2026-11-29'
priority: 'P0'
sprint: 'S4'
depends_on: ['6-4']
blocks: []
ac_verified: '5/5'
test_count: 14
---

# Story: Hiệu chỉnh AI — tỉ lệ thắng 40–60%

**Status:** review

## Yêu cầu

- F-12 AC2: AI mức "vừa" thắng **40–60%** khi đấu người chơi trung bình.
- Epic AC E6: AI đủ khó để không nhàm, đủ dễ để không làm người mới chán.

## Vấn đề / giới hạn môi trường

ENV1: chưa có DB production, chưa deploy, chưa có người thật để đo. Không thể
giả vờ đã đo "ván thật". Story này làm **scrimmage deterministic** (giải đấu
mô phỏng bằng policy "người trung bình") để:
1. Có con số win rate tái lập được trong CI — phát hiện AI quá mạnh/yếu khi sửa
   heuristic.
2. Đặt profile hiệu chỉnh (`blunderRate`) đưa win rate vào [40%, 60%].
3. Để lại harness + lệnh đo lại bằng người thật sau launch (7-x), không giả vờ
   ENV1 đã xong.

## Quyết định

### D1 — `src/core/ai/benchmark.ts`: scrimmage thuần I2

`playScrimmage({ black, white, ruleset, boardSize, maxPlies, firstPlayer })`
chạy ván qua `applyMoveForSpec` (engine = nguồn sự thật), trả
`{ winner: 'black'|'white'|'draw'|'unfinished', plies, finalState }`.
`Policy = { name, choose(state): Position|null }`. Không DB, không worker,
không React — chạy được trong test và worker.

### D2 — `src/core/ai/average-player.ts`: "người trung bình" mô phỏng

`averagePlayerMove(state, rng, options?)`:
- Thấy nước thắng ngay ⇒ lấy ~95%; chặn nước thắng đối thủ ⇒ ~85%.
- Còn lại: xếp ô trống bằng `evaluateMove` (1-ply, có cộng chặn 0.6×) rồi
  chọn trong top-3 theo trọng số `[0.65, 0.25, 0.10]` — người trung bình thấy
  nước tốt nhưng không lúc nào cũng tối ưu.
- Dùng engine để xác nhận thắng/chặn (không tự đếm 5, tôn trọng luật VN).
- `rng` injectable ⇒ deterministic.

### D3 — `src/core/ai/calibration.ts`: profile + `calibratedMove`

- `AI_CALIBRATION`: `{ depth: 2, candidateLimit: 10, maxNodes: 6_000,
  blunderRate: <số đo được> }` — export để gateway/worker dùng.
- `calibratedMove(state, options)` gọi `minimaxMove`; **chỉ blunder khi
  `nodes > 0`** (tức không phải nước thắng/chặn ngay) ⇒ F-12 AC3/AC4 vẫn 100%.
  Khi blunder: lấy top-4 ứng viên theo `movePriority`, chọn 1 nước KHÁC nước
  tốt nhất (index 1..3). Đây là cơ chế duy nhất để kéo win rate xuống dải
  40–60% mà vẫn giữ "biết chặn/thắng ngay".
- `minimax.ts` export thêm `candidateMoves()` (dùng chung `orderedCandidates`)
  — KHÔNG đổi chữ ký `minimaxMove` (6-2 giữ nguyên).

### D4 — Đo & kiểm

- Test integration `tests/integration/ai-calibration.test.ts`: chạy N ván
  scrimmage (seed cố định, đổi màu ở giữa để tránh lợi thế Đen đi trước),
  assert win rate ∈ [0.40, 0.60] với profile hiện tại; assert thắng/chặn ngay
  vẫn 100% (hồi quy 6-2); assert latency trung bình < 1s/nước.
- Script `scripts/benchmark-ai.mjs` (chạy bằng `dist/`) để đo lại nhanh ngoài
  test, in win rate theo từng `blunderRate` — dùng khi tune/profile thay đổi.
- Ghi rõ trong artifact: con số này là **mô phỏng**, không thay thế đo người
  thật sau launch.

## Acceptance Criteria

- AC1: scrimmage chạy đúng engine: kết quả `win/draw/unfinished` khớp
  `applyMoveForSpec`; không mutate policy state; deterministic cùng seed.
- AC2: `averagePlayerMove` thắng/chặn ngay theo tỉ lệ thiết kế (≥85%), không
  đi ô đã có, tôn trọng luật VN (không "ảo giác" 5 bị chặn 2 đầu).
- AC3: với `AI_CALIBRATION`, win rate của AI vs người trung bình ∈ [40%, 60%]
  qua ≥40 ván (đổi màu 50/50).
- AC4: `calibratedMove` giữ 100% thắng/chặn ngay (nodes=0 ⇒ không blunder)
  và latency < 1s/nước trên bàn nửa đầy.
- AC5: verify + build exit 0; smoke `benchmark-ai.mjs` trên `dist` in được bảng
  win rate.

## Tasks

- [x] Task 1 — `benchmark.ts` + `average-player.ts` (D1/D2) + unit test AC1/AC2.
- [x] Task 2 — `calibration.ts` + export `candidateMoves` (D3) + tune blunderRate.
- [x] Task 3 — integration test AC3/AC4 + script + verify + artifact.

## Dev Agent Record

**Ngày:** 2026-11-29

### Kết quả

- **AC1 — PASS.** `playScrimmage` chạy mọi nước qua `applyMoveForSpec`. Test:
  cùng seed ⇒ cùng kết quả; không mutate state; luật VN không cho Đen "thắng"
  ở thế 5 bị chặn 2 đầu (engine từ chối nước ô đã có ⇒ `plies=0`).
- **AC2 — PASS.** `averagePlayerMove` thắng ngay 95/100 thế, chặn ngay
  85/100 thế (ngưỡng 85/75), không đi ô đã có, tôn trọng turn, ván kết thúc
  trả `null`. `rng` injectable ⇒ tái lập.
- **AC3 — PASS (bằng script, KHÔNG phải vitest).** `scripts/benchmark-ai.mjs`
  chạy 80 ván/mức, đổi màu 50/50, seed cố định. Bảng đo thực tế:

  | blunderRate | AI thắng | Người thắng | Win rate |
  |---|---|---|---|
  | 0 | 65 | 14 | 81.3% |
  | 0.1 | 56 | 19 | 70.0% |
  | 0.2 | 48 | 30 | 60.0% |
  | 0.3 | 39 | 37 | 48.8% |
  | **0.32 (chọn)** | 43 | 34 | **53.8%** |
  | 0.4 | 40 | 35 | 50.0% |
  | 0.5 | 33 | 44 | 41.3% |

  ⇒ Chọn `blunderRate = 0.32`, win rate **53.8%** — giữa dải 40–60%.
  ⚠️ Đây là **người mô phỏng**, không phải người thật (ENV1 chưa deploy).

- **AC4 — PASS.** Thắng ngay 100/100, chặn ngay 100/100 với
  `blundered=false, nodes=0` — cơ chế blunder bị chặn khi `nodes=0` hoặc khi
  vẫn còn nước thắng/chặn ngay (phòng vệ `maxNodes` cắt sớm). Bàn nửa đầy
  < 1s/nước. `blunderRate=0` ⇒ minimax thuần (bàn trống → trung tâm).
- **AC5 — PASS.** `pnpm verify`: **70 file / 948 test**, coverage
  `100/100/100/100`, không unhandled error. `pnpm build`: exit 0.
  Smoke `node scripts/benchmark-ai.mjs` trên `dist` in được bảng.

### Gắn profile vào production

- `src/server/ai/worker.ts` dùng `calibratedMove` (không còn minimax thuần) —
  profile có tác dụng thật trong pool worker 6-3.
- `gateway.ts` fallback inline (khi không truyền `aiCompute`) cũng dùng
  `calibratedMove` ⇒ nhất quán. 3 test WS AI cũ vẫn xanh.

### Vì sao scrimmage KHÔNG nằm trong vitest

Thử 3 lần: 60, 40, rồi 12 ván — đều **timeout 60s** khi chạy dưới tải song
song của `pnpm verify` (70 file, PGlite nặng) và làm nghẽn RPC worker
(`[vitest-worker]: Timeout calling "onTaskUpdate"`), dù chạy riêng chỉ ~9s.
Vì vậy phép đo win rate chuyển hẳn ra `scripts/benchmark-ai.mjs` (chạy trên
`dist`, ngoài vitest). Test CI chỉ kiểm profile đúng hợp đồng + tồn tại script.
Đây là thay đổi so với spec ban đầu (D4/AC3 dự định đo trong integration test)
— ghi rõ để không ai tưởng đo win rate đã nằm trong CI.

### Giới hạn ENV1 (chưa xong)

- Chưa đo win rate với **người thật** — cần làm sau launch (7-x) bằng ván AI
  thực tế. Con số 53.8% chỉ là proxy mô phỏng.
- "Người trung bình" mô phỏng có thể không khớp phân bố người chơi thật (đặc
  biệt người mới VN — đối tượng chính của sản phẩm). Nếu data thật cho AI thắng
  >60%, chỉ cần tune `AI_CALIBRATION.blunderRate` (tăng ⇒ AI yếu hơn) rồi chạy
  lại benchmark; không đụng vào engine hay evaluate.")

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/core/ai/benchmark.ts` | Mới | scrimmage engine thuần |
| `src/core/ai/average-player.ts` | Mới | policy người trung bình + seededRng |
| `src/core/ai/calibration.ts` | Mới | AI_CALIBRATION + calibratedMove + aiPolicy |
| `src/core/ai/minimax.ts` | Sửa | export `candidateMoves`, constants |
| `src/server/ai/worker.ts` | Sửa | dùng calibratedMove thay minimax thuần |
| `src/server/ws/gateway.ts` | Sửa | fallback inline dùng calibratedMove |
| `scripts/benchmark-ai.mjs` | Mới | đo win rate 80 ván/mức trên dist |
| `tests/unit/ai-benchmark.test.ts` | Mới | AC1/AC2 — 8 test |
| `tests/integration/ai-calibration.test.ts` | Mới | AC3 profile + AC4 — 6 test |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-29 | Story tạo. Chốt D1–D4: scrimmage deterministic, người trung bình mô phỏng, blunderRate chỉ áp khi không thắng/chặn ngay, đo lại bằng người thật sau launch. |
| 2026-11-29 | Triển khai xong. 14 test mới (948 tổng). Benchmark: blunderRate 0 ⇒ 81.3%, 0.32 ⇒ 53.8% (chọn), 0.5 ⇒ 41.3%. Verify 70 file/948 test, coverage 100/100/100/100, build exit 0. Chuyển `review`. Ghi nhận ENV1: chưa đo người thật; scrimmage chuyển ra script ngoài vitest do timeout dưới tải. |
