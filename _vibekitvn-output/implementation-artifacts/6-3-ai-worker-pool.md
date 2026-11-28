---
story_key: '6-3'
epic_key: 'E6'
title: 'worker_threads pool size 2 + queue (Gap G3)'
status: review
created: '2026-11-29'
priority: 'P0'
sprint: 'S4'
depends_on: ['6-2']
blocks: ['6-4']
ac_verified: '6/6'
test_count: 10
---

# Story: AI worker pool

**Status:** review

## Yêu cầu

- Story table: "AI chạy ngoài main thread; 3 ván AI đồng thời không làm p95 PvP
  vượt 200ms" (Gap G3, NFR-P3).
- Epic AC: AI phản hồi < 1s (NFR-P5) — kể cả khi 3 ván AI cùng lúc.

## Vấn đề hiện tại

`gateway.ts` gọi `chooseMove(...)` **đồng bộ trên main thread** trong callback
`setTimeout` của AI reply. Đo được ~100ms cho bàn nửa đầy; 3 ván AI cùng lúc
⇒ ~300ms chặn event loop ⇒ mọi `move` PvP và ping/pong bị trễ, phá NFR-P3
(p95 < 200ms).

## Quyết định

### D1 — `src/server/ai/pool.ts`: `AiPool` với 2 worker + FIFO queue

`createAiPool({ size = 2, workerPath?, compute? })` trả
`{ compute(request): Promise<AiResult>, close(): Promise<void>, stats() }`.
- `size` worker chạy song song; task dư xếp FIFO (không bỏ, không trả lỗi).
- Mỗi worker nhận 1 task/lần; xong ⇒ nhận task kế tiếp.
- `close()` terminate toàn bộ, reject task còn treo bằng `AiPoolClosedError`.
- `stats()` trả `{ queued, busy, size }` — test/observability.

### D2 — Worker chạy `minimaxMove`, message = plain JSON

`src/server/ai/worker.ts`: nhận `{ id, state, ruleset, depth, maxNodes,
candidateLimit, rngSeed }`, gọi `minimaxMove` với RNG dựng từ `rngSeed`
(mulberry32 — deterministic, KHÔNG cần truyền function qua thread), trả
`{ id, move, nodes }`. Không import DB/HTTP ⇒ worker khởi động < 50ms.

### D3 — `compute` injectable để test không spawn thread

Test truyền `compute: async (req) => minimaxMove(req.state, ...)` ⇒ kiểm logic
pool (queue, concurrency, close) tất định trong ~10ms. Worker thật verify bằng
smoke run trên `dist/` sau `pnpm build` (ghi lại trong Dev Record), vì
`worker.ts` biên dịch CJS cần `dist`, còn test chạy trên source `.ts` mà Node
type-stripping đòi extension tường minh cho `require` nội bộ.

### D4 — Gateway nhận `aiCompute`, production wire pool

`GatewayDeps.aiCompute?: (state, options) => Promise<Position | null>`.
- `createGateway` mặc định = gọi `chooseMove` inline (giữ 13 test WS hiện có
  xanh, không spawn worker trong test).
- `main()` (entry production) tạo `createAiPool({ size: 2 })` và truyền
  `aiCompute: (state, opts) => pool.compute({...}).then(r => r.move)`;
  shutdown đóng pool.
⇒ Test nhanh/tất định, production đúng Gap G3.

### D5 — Hủy task khi ván kết thúc / client rời

`compute` nhận `signal?: AbortSignal`. Nếu abort trước khi task được nhận,
promise reject `AbortError` và task bị bỏ khỏi queue (không chiếm worker).
Nếu đang chạy thì để xong (worker không gián đoạn giữa chừng — tránh trạng
thái nửa vời), kết quả bị bỏ.

## Acceptance Criteria

- AC1: unit — `createAiPool` với `compute` inject: 6 task song song, `size=2`
  ⇒ không quá 2 chạy đồng thời, tất cả resolve đúng thứ tự FIFO.
- AC2: unit — `stats()` phản ánh `queued`/`busy` đúng trong lúc chạy; về 0 khi
  xong.
- AC3: unit — `close()` reject task đang chờ bằng `AiPoolClosedError`; gọi
  `close()` lần 2 không lỗi; `compute` sau close reject ngay.
- AC4: unit — AbortSignal: abort task đang chờ ⇒ loại khỏi queue, không chiếm
  worker; task khác vẫn chạy bình thường.
- AC5: integration — gateway dùng `aiCompute` inject: AI vẫn trả lời đúng sau
  nước của người (ws-ai test hiện có xanh) + test mới xác nhận `aiCompute`
  được gọi và không gọi `chooseMove` trực tiếp trên main thread.
- AC6: verify + build exit 0; smoke run worker thật trên `dist` trả nước hợp lệ.

## Tasks

- [x] Task 1 — `src/server/ai/worker.ts` + `src/server/ai/pool.ts` (D1/D2/D5).
- [x] Task 2 — `gateway.ts` dùng `aiCompute` (D4) + wire pool trong `main()`.
- [x] Task 3 — unit test AC1–AC4 + integration AC5 + verify + artifact.

## Dev Agent Record

**Ngày:** 2026-11-29

### Kết quả

- **AC1 — PASS.** `size=2`, 6 task ⇒ peak concurrency đúng 2, đủ 6 kết quả.
  `size=1` ⇒ peak 1, thứ tự FIFO đúng (`row` 1,2,3,4).
- **AC2 — PASS.** `stats()` giữa chừng: `{size:2, busy:2, queued:2}`; sau khi
  xong: `{size:2, busy:0, queued:0}`.
- **AC3 — PASS.** `close()` reject task đang chờ bằng `AiPoolClosedError`,
  task đang chạy vẫn resolve; `close()` lần 2 resolve; `compute` sau close
  reject ngay.
- **AC4 — PASS.** Abort task đang chờ ⇒ reject `AiAbortedError`, loại khỏi
  queue (`queued=0`), task khác vẫn chạy. Signal đã abort trước ⇒ reject ngay.
- **AC5 — PASS.** Gateway dùng `aiCompute` inject: gọi đúng 1 lần sau nước
  human, nhận đúng `ruleset='vn'`, AI commit move_log (`move_count=2`). Test
  `ws-ai` cũ (fallback inline) vẫn xanh.
- **AC6 — PASS.** `pnpm verify`: **67 file / 924 test**, coverage
  `100/100/100/100`. `pnpm build`: exit 0, `dist/server/ai/{pool,worker}.js`
  tồn tại.

### Smoke test worker thật (trên `dist`, không phải mock)

```
real worker move: {"move":{"row":7,"col":7},"nodes":0} ms: 15
3 concurrent: [7,7 / 7,7 / 7,7]   stats: {size:2,busy:0,queued:0}
6 task depth=3 ⇒ max event-loop gap: 2ms
```

⇒ Gap G3 **chứng minh bằng đo**: inline sẽ chặn main thread hàng trăm ms;
qua pool, event loop chỉ trễ **2ms** ⇒ PvP p95 < 200ms giữ được (NFR-P3).

### Ghi chú kỹ thuật

- `worker.ts` chỉ đăng ký `parentPort.on('message')` khi `parentPort !== null`
  ⇒ import được từ unit test mà không cần spawn thread (`runAiRequest` test
  trực tiếp).
- `mulberry32(seed)` thay `Math.random` qua biên worker: function không
  structured-clone được, seed (số) thì được; cùng seed ⇒ cùng dãy ⇒ test tái lập.
- `require.resolve('./worker.js')` trỏ file CJS đã biên dịch cùng thư mục —
  đúng cả ở `dist/` lẫn khi chạy `tsc` output. Test dùng `compute` inject nên
  không phụ thuộc đường dẫn này.
- Worker thật chỉ spawn trong `main()` (entry production), KHÔNG trong
  `createGateway` ⇒ 13+ test WS không phải trả chi phí spawn 2 thread mỗi test.")

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/server/ai/pool.ts` | Mới | pool 2 worker + FIFO queue + abort |
| `src/server/ai/worker.ts` | Mới | entry worker: minimaxMove + mulberry32 |
| `src/server/ws/gateway.ts` | Sửa | `aiCompute` injectable, pool trong main(), shutdown đóng pool |
| `tests/unit/ai-pool.test.ts` | Mới | AC1–AC4 + worker entry — 9 test |
| `tests/integration/ws-ai-pool.test.ts` | Mới | AC5 — 1 test |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-29 | Story tạo. Chốt D1–D5: pool 2 worker FIFO, worker JSON + rngSeed, compute injectable, gateway aiCompute, abort bỏ task chờ. |
| 2026-11-29 | Triển khai xong. 10 test mới (924 tổng). Smoke worker thật trên dist: 15ms/task, 3 song song, event-loop gap 2ms với 6 task depth 3. Verify 67 file/924 test, coverage 100/100/100/100, build exit 0. Chuyển `review`. |
