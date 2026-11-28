---
type: epics-and-stories
project_name: 'CaroDuo'
created: '2026-11-28'
created_by: 'bạn'
epic_count: 7
story_count: 43
stories_in_v1: 39
deferred_stories: 4
total_dev_days_v1: 56
estimated_weeks: '14-15'
path: 'B — Cân bằng (E1–E6 + E7 một phần)'
last_updated: '2026-11-28'
revision: 'SC-2026-11-28-01 — mô hình 2 trục biến thể luật; Renju + Swap2 đẩy v1.1. Sửa 2026-11-28: 1-7 3d→1d (AC gốc đã đạt từ 1-5), tổng 58→56.'
---

# Epics & Stories – CaroDuo

_Backlog cấu trúc – decompose từ PRD. Chi tiết story (Dev Notes / Tasks) được tạo riêng qua `vibekit-tao-story`._

> **Đường đã chọn: B — Cân bằng.** Bao gồm E1–E6 và E7 (trừ story đẩy sang v1.1). Correspondence (E5) nằm trong v1 vì đây là điều kiện để nhóm khách hàng trả tiền dùng được sản phẩm.
>
> **Sửa đổi 2026-11-28 (`SC-2026-11-28-01`):** biến thể luật mô hình hoá thành **2 trục** (ruleset × opening). v1 ship VN + Free-style + Standard; **Renju + Swap2 → v1.1** (1-8, 1-9) vì cần logic đệ quy phát hiện nước cấm. Tổng công v1: 52 → **58 dev-days**, 12–13 → **14–15 tuần**.
>
> **Sửa đổi 2026-11-28 (triển khai story 1-7):** 1-7 giảm **3d → 1d** vì AC gốc đã đạt từ story 1-5. Tổng công v1: 58 → **56 dev-days**; lịch **14–15 tuần giữ nguyên** (sprint cố định 2 tuần, 2 ngày dư nằm ở S2).

---

## Tổng Quan

| Hạng mục | Giá trị |
|---|---|
| Số epic | 7 |
| Số story | 43 (39 trong v1, 4 đẩy sang v1.1) |
| Tổng công v1 | **56 dev-days** |
| Thời gian ước tính | **14–15 tuần** (7 sprint @ 2 tuần, S1 3 tuần; 2 ngày dư ở S2) |
| Sprint giả định | 2 tuần, 10 ngày công thực tế |
| Feature coverage | 22/24 feature trong v1, 2 feature đẩy v1.1 |

### Đối chiếu với PRD

| Nguồn | Cam kết | Thực tế backlog |
|---|---|---|
| PRD assumption A7 | 8–10 tuần | **14–15 tuần** |
| Chênh lệch | — | **+5 tuần** |

> **Ghi chú minh bạch:** PRD ước lượng 8–10 tuần trước khi có cấu trúc module. Khi đếm thật (engine luật + WebSocket + AI + UI + correspondence), con số là 52 ngày công. Sau khi thêm biến thể luật (`SC-2026-11-28-01`) và trừ 2 ngày của 1-7 (AC đã đạt từ 1-5), thành **56 ngày công / 14–15 tuần**. Lịch không ngắn lại vì sprint cố định 2 tuần — 2 ngày dư nằm ở S2, dùng làm buffer. Đây là ước lượng có cơ sở, không phải bi quan. **Cần cập nhật PRD assumption A7 thành 14–15 tuần.**

---

## Coverage Matrix

| PRD requirement | Story cover | Status |
|---|---|---|
| **F-00** Engine luật R1–R8 × 3 ruleset | 1-4, 1-5, 1-6, 1-7 | ✅ v1 |
| **F-01** Render bàn cờ | 2-1 | ✅ v1 |
| **F-02** Đặt quân double-tap | 2-2 | ✅ v1 |
| **F-03** Tạo phòng + mã 6 số | 3-2 | ✅ v1 |
| **F-04** Vào phòng bằng link/mã | 3-3 | ✅ v1 |
| **F-05** OG preview | 3-5 (tĩnh) | ✅ v1 (động → v1.1) |
| **F-06** PvP realtime | 4-1, 4-2 | ✅ v1 |
| **F-07** Reconnect + resync | 5-1 | ✅ v1 |
| **F-08** Đối thủ mất kết nối | 5-2, 5-3 | ✅ v1 |
| **F-09** Correspondence | 5-4, 5-5, 5-6 | ✅ v1 |
| **F-10** Ghép trận | 4-4 | ✅ v1 |
| **F-11** AI fallback | 4-5, 6-4 | ✅ v1 |
| **F-12** AI mức "vừa" | 6-1, 6-2, 6-3 | ✅ v1 |
| **F-13** Anonymous ID | 3-1 | ✅ v1 |
| **F-14** Leaderboard tuần | 7-1 | ✅ v1 |
| **F-15** Xem lại ván | 7-4 | ⏭️ **v1.1** |
| **F-16** Rewarded ads | 7-5 | ⏭️ **v1.1** |
| **F-17** Trang luật chơi SEO | 7-3 | ✅ v1 |
| **F-18** Kết quả + đấu lại | 2-4 | ✅ v1 |
| **F-19** Toggle luật (2 trục: ruleset × opening) | 3-2 | ✅ v1 |
| **F-20** Chống gian lận | 3-6, 4-6 | ✅ v1 |
| **F-21** Responsive | 2-1 | ✅ v1 |
| **F-22** Trang chủ ván dở | 3-4 | ✅ v1 |
| **F-23** Chọn kích thước bàn | 3-2 | ✅ v1 |

**Kết quả: 22/24 feature trong v1 (92%).**

### NFR coverage

| NFR | Story cover |
|---|---|
| NFR-P1, P2, P6 (FCP/TTI/bundle) | 1-1, 2-1, 7-6 |
| NFR-P3, P5 (latency PvP, AI) | 4-2, 6-3 |
| NFR-P4 (engine < 5ms) | 1-5, 1-7 |
| NFR-P7 (reconnect < 3s) | 5-1 |
| NFR-S1 (server-authority) | 1-2 (ESLint), 4-2 |
| NFR-S2 (không PII) | 3-1 |
| NFR-S3 (rate limit) | 3-6, 4-6 |
| NFR-S4, S5 (HTTPS, secret) | 1-1, 7-6 |
| NFR-S6 (xóa dữ liệu) | 3-1 |
| NFR-A1..A6 (accessibility) | 2-3 |
| NFR-O1..O5 (observability) | 7-2, 7-6 |
| NFR-C1..C5 (compliance) | 7-3, 7-6 |

---

## Dependency Graph

```
E1 (Nền tảng + Engine luật)
 ├─→ E2 (Bàn cờ) ──→ E4 (PvP)
 ├─→ E3 (Phòng) ───→ E4
 │                    ├─→ E5 (Disconnect + Correspondence)
 │                    └─→ E6 (AI)
 └────────────────────→ E7 (Meta)

Chi tiết story-level:

1-1 Scaffold
 └→ 1-2 CI + ESLint invariant
     └→ 1-3 DB schema (rule_set + opening_rule)
         └→ 1-4 rulesets (2 trục: 4 ruleset × 2 opening)
             └→ 1-5 detect-outcome (R1–R8 × 3 ruleset)
                 └→ 1-6 engine applyMove/replay
                     └→ 1-7 test 3 ruleset × R1–R8

[v1.1] 1-4 ─→ 1-8 Renju (nước cấm đệ quy)
        1-4 ─→ 1-9 Swap2 opening protocol

1-3 ─→ 3-1 Anonymous ID
       └→ 3-2 Tạo phòng
           ├→ 3-3 Vào phòng
           │   └→ 3-5 OG meta
           └→ 3-6 Rate limit phòng

1-7 ─→ 2-1 Board render ─→ 2-2 Double-tap ─→ 2-4 Result dialog
                          └→ 2-3 Accessibility
                          └→ 2-5 Readonly sync

2-2 + 3-2 ─→ 4-1 WS gateway
              └→ 4-2 Move handler
                  ├→ 4-3 Optimistic UI
                  ├→ 4-4 Matchmaking
                  ├→ 4-5 AI fallback
                  ├→ 4-6 Rate limit move
                  └→ 5-1 Reconnect
                      └→ 5-2 Disconnect 60s
                          └→ 5-3 Persist disconnected_at

1-6 + 3-2 ─→ 5-4 Correspondence mode
              └→ 5-5 Polling hook
                  └→ 5-6 Timezone display

1-6 ─→ 6-1 Evaluate heuristic
       └→ 6-2 Minimax
           └→ 6-3 Worker pool
               └→ 6-4 AI game flow

1-3 + 2-4 ─→ 7-1 Leaderboard
1-3 ────────→ 7-2 WCM counter
1-5 ────────→ 7-3 Trang luật SEO
1-1 ────────→ 7-6 Deploy production
```

**Không có circular dependency.** Chuỗi phụ thuộc dài nhất: `1-1 → 1-2 → 1-3 → 1-4 → 1-5 → 1-6 → 1-7 → 2-1 → 2-2 → 4-1 → 4-2 → 5-1 → 5-2 → 5-3` (14 story).

---

## Epics

### E1 · Nền tảng & Engine luật

**Mục đích:** Dựng repo chạy được, DB sẵn sàng, và quan trọng nhất — engine luật R1–R8 chính xác 100%. Đây là gốc của mọi thứ; nếu luật sai thì toàn bộ sản phẩm sai.

**Priority:** P0 · **Sprint:** 1 · **Dependency:** —

**Epic-level AC:**
- `docker compose up` chạy được app + ws + db + caddy trên máy local trong < 5 phút
- Test case R1–R8 pass 100% cho **cả 3 ruleset** (VN, Free-style, Standard) — ≥ 32 case
- `detectOutcome()` chạy < 5ms trên bàn 19×19 (NFR-P4)
- ESLint chặn được `client/` import `core/rules` (invariant I1)
- Type khai báo đủ **4 ruleset + 2 opening**; Renju/Swap2 có `implemented: false`

| Story | Nội dung | AC summary | Est | Dep |
|---|---|---|---|---|
| **1-1** | Scaffold repo: Next.js 15 standalone, TypeScript strict, Docker Compose (app/ws/db/caddy), Caddyfile | `docker compose up` chạy được cả 4 service; HTTPS local hoạt động | 2d | — |
| **1-2** | CI + ESLint invariant: cấm `client/`→`core/rules`, `core/`→ngoài `shared/types`; Vitest setup | ESLint fail khi vi phạm I1/I2; `pnpm test` chạy được | 1d | 1-1 |
| **1-3** | DB schema 6 bảng + 6 index + migration runner | Migration chạy idempotent; 6 bảng + 6 index tồn tại | 1.5d | 1-2 |
| **1-4** | `core/rules/types.ts` + `rulesets.ts` — mô hình **2 trục** (ruleset × opening), khai báo đủ 4 ruleset + 2 opening | 4 ruleset + 2 opening khai báo được; type không import gì ngoài `shared/types`; Renju/Swap2 khai báo nhưng `implemented: false` | 2.5d | 1-3 |
| **1-5** | `core/rules/detect-outcome.ts` — R1–R8 cho **VN + Free-style + Standard** (3 ruleset đối xứng) | Trả về `win/draw/continue` đúng cho mọi case × 3 ruleset; < 5ms @ 19×19 | 4d | 1-4 |
| **1-6** | `core/rules/engine.ts` — `applyMove` + `replay` | `applyMove` trả `Result`, không throw; `replay(moveLog)` tái tạo đúng state | 0.5d | 1-5 |
| **1-7** | Test suite: bảng chân lý R1–R8 × 3 ruleset + cưỡng chế coverage 100% | 100% coverage trên `core/rules/**` **do config cưỡng chế**; bảng chân lý chạy trên cả `applyMove` và `detectOutcome` | 1d | 1-6 |

**Tổng:** 7 story · **12.5 dev-days**

> **Thay đổi so với bản gốc** (quyết định `SC-2026-11-28-01`, Option B): 1-4 +1d, 1-5 +2d, 1-7 +1.5d. Lý do: mô hình 2 trục + 3 ruleset thay vì 1.
>
> **Sửa 2026-11-28 (story 1-7 triển khai):** 1-7 giảm **3d → 1d**. AC gốc ("100% coverage `detect-outcome.ts`; ≥ 32 test") đã đạt **trước khi** story bắt đầu, nhờ story 1-5 viết 44 test để chứng minh từng AC. Phần thật sự còn thiếu chỉ là: cưỡng chế coverage bằng config, bảng chân lý table-driven, R7/R8 thành test hạng nhất, dọn nhánh chết `notation.ts`. Giữ 3d sẽ là **làm lại việc đã làm** — test trùng lặp làm bộ test chậm và tạo cảm giác an toàn giả. Tổng v1: **56 dev-days**.
>
> **Renju + Swap2 → v1.1.** Renju cần logic phát hiện nước cấm **đệ quy** (3-3 detection phải mô phỏng nước tiếp theo và kiểm tra tính hợp lệ của chúng) — 4.5–5.5 dev-days riêng. Làm ẩu sẽ báo sai nước cấm, tệ hơn là không có.

---

### E2 · Bàn cờ & Tương tác

**Mục đích:** Người chơi nhìn thấy và chạm được vào bàn cờ. Bao gồm render responsive, chống chạm nhầm trên mobile, và accessibility.

**Priority:** P0 · **Sprint:** 2 · **Dependency:** E1

**Epic-level AC:**
- Bàn cờ vuông, vừa khung ở 320px → 2560px, không cuộn ngang
- Render lần đầu < 500ms trên 4G
- Điều hướng được bằng bàn phím, screen reader đọc được ô
- Không đặt nhầm quân trên mobile (double-tap confirm)

| Story | Nội dung | AC summary | Est | Dep |
|---|---|---|---|---|
| **2-1** | Board render bằng Canvas, tự scale theo viewport (F-01, F-21) | Vuông ở 320px–2560px; không cuộn ngang; render < 500ms | 1.5d | 1-7 |
| **2-2** | Double-tap placement với preview quân mờ (F-02) | Chạm 1 → preview; chạm 2 trong 1,5s → đặt; chạm ô khác → chuyển preview; có chuột thì click 1 lần | 1d | 2-1 |
| **2-3** | Accessibility: keyboard nav, `role="grid"`, aria-label, prefers-reduced-motion (NFR-A1..A6) | Tab vào bàn; mũi tên di chuyển; Enter đặt quân; contrast ≥ 4,5:1 | 1.5d | 2-1 |
| **2-4** | Dialog kết quả + đấu lại (F-18) | Hiện thắng/thua/hòa + lý do; nút "Đấu lại" đổi bên đi trước | 1.5d | 2-2 |
| **2-5** | Render readonly từ state server (cho spectator + correspondence) | Không cho đặt quân; vẫn hiển thị đúng | 1d | 2-1 |

**Tổng:** 5 story · **6,5 dev-days**

> ⚠️ **Thiếu UX reference:** chưa có design system. Story 2-1 → 2-4 sẽ phải tự quyết visual. Nếu muốn mockup trước, chạy `vibekit-tao-thiet-ke-ux` song song sprint 1.

---

### E3 · Phòng & Chia sẻ

**Mục đích:** Tạo phòng, gửi link, người khác vào bằng một cú bấm. Đây là trục chính của sản phẩm — không phụ thuộc thanh khoản ghép trận.

**Priority:** P0 · **Sprint:** 2 · **Dependency:** E1

**Epic-level AC:**
- Tạo phòng → có mã 6 số + link trong < 1s
- Mở link vào thẳng bàn cờ, không qua màn hình trung gian
- Không thể giả mạo ID để chiếm leaderboard
- Trang chủ hiện ván đang dở khi quay lại

| Story | Nội dung | AC summary | Est | Dep |
|---|---|---|---|---|
| **3-1** | Anonymous ID: UUID trong cookie `httpOnly` ký HMAC (F-13, NFR-S2, NFR-S6) | Cookie không đọc được bằng JS; sửa cookie → server từ chối; có endpoint xóa dữ liệu | 1.5d | 1-3 |
| **3-2** | Tạo phòng: mã 6 số, chọn mode/ruleset/opening/board size (F-03, F-19, F-23) | Trả mã + link < 1s; lưu đúng mode + 2 trục luật; Renju/Swap2 hiện "sắp có"; phòng trống 30 phút tự hủy | 2d | 3-1 |
| **3-3** | Vào phòng bằng link hoặc nhập mã (F-04) | Link → vào thẳng bàn; mã sai → báo lỗi rõ; phòng đầy → chỉ xem | 0.5d | 3-2 |
| **3-4** | Trang chủ: danh sách ván đang dở (F-22) | Hiện đối thủ + lượt ai đi; ván > 7 ngày đánh dấu sắp hết hạn | 1.5d | 3-2 |
| **3-5** | OG meta tĩnh cho link phòng (F-05 phiên bản tĩnh) | Zalo/Facebook/Messenger hiện title + description + ảnh 1200×630 | 1d | 3-2 |
| **3-6** | Rate limit tạo phòng ở tầng REST (F-20 phần 1) | > 20 phòng/giờ/ID → chặn; trả lỗi rõ ràng | 1d | 3-1 |

**Tổng:** 6 story · **7 dev-days**

---

### E4 · PvP Realtime & Ghép trận

**Mục đích:** Hai người chơi thấy nước đi của nhau trong < 200ms. Server validate mọi nước. Ghép trận theo trình độ, có AI fallback khi không có ai.

**Priority:** P0 · **Sprint:** 3 · **Dependency:** E1, E2, E3

**Epic-level AC:**
- Nước đi broadcast tới đối thủ trong p95 < 200ms (NFR-P3)
- Client gửi nước không hợp lệ → server từ chối, không thay đổi state (NFR-S1)
- Ghép được đối thủ trong < 15s hoặc fallback AI
- Hai client gửi cùng lúc → chỉ một được chấp nhận

| Story | Nội dung | AC summary | Est | Dep |
|---|---|---|---|---|
| **4-1** | WS gateway: upgrade, auth qua cookie, hydrate room từ DB khi miss (Gap G1) | Kết nối WS xác thực được bằng cookie; room không có trong RAM → đọc DB | 2d | 2-2, 3-2 |
| **4-2** | Move handler: validate → append `move_log` → broadcast (F-06, NFR-S1) | Nước sai lượt/ô đã có/ván kết thúc → từ chối; p95 < 200ms | 1.5d | 4-1 |
| **4-3** | Optimistic UI + reconciliation: quân mờ → xác nhận hoặc rollback | Quân hiện ngay khi chạm; server từ chối → quân biến mất + thông báo | 1.5d | 4-2 |
| **4-4** | Ghép trận: hàng đợi theo win rate ±20%, timeout 15s (F-10) | Ghép < 15s; hai bên thấy cùng bàn; người đi trước ngẫu nhiên | 1.5d | 4-2 |
| **4-5** | AI fallback: hết 15s → hiện lựa chọn "Chơi với AI" / "Chờ tiếp" (F-11) | Chọn AI → ván bắt đầu < 1s; có nhãn "vs AI" | 1.5d | 4-4 |
| **4-6** | Rate limit nước đi ở tầng WS (F-20 phần 2) | > 10 nước/5s → chặn; không ảnh hưởng người chơi bình thường | 1.5d | 4-2 |

**Tổng:** 6 story · **9,5 dev-days**

---

### E5 · Mất kết nối & Đánh theo lượt

**Mục đích:** Người chơi không mất ván khi mạng rớt, và Việt kiều chơi được với người thân ở Việt Nam dù lệch múi giờ. Đây là epic phục vụ nhóm khách hàng trả tiền.

**Priority:** P0 · **Sprint:** 4 · **Dependency:** E4

**Epic-level AC:**
- Mạng rớt < 60s → reconnect tự động, không mất trạng thái (NFR-P7)
- Đối thủ rớt > 60s → người còn lại chọn được nhận thắng hoặc chờ
- Ván correspondence chơi tiếp được sau 7 ngày
- Restart WS không làm treo ván (Gap G2)

| Story | Nội dung | AC summary | Est | Dep |
|---|---|---|---|---|
| **5-1** | Reconnect exponential backoff + full resync từ server (F-07) | Reconnect < 3s; state lấy từ server, không tin local; phát lại nước bị lỡ | 1d | 4-2 |
| **5-2** | Đối thủ mất kết nối > 60s → chọn "Nhận thắng" / "Chờ tiếp" (F-08) | Hiện 2 nút sau 60s; chọn thắng → ghi kết quả; chờ → tiếp tục khi họ quay lại | 1.5d | 5-1 |
| **5-3** | Persist `disconnected_at` + reconcile khi WS restart (Gap G2) | Restart WS → quét ván có `disconnected_at` > 60s và xử lý đúng | 1d | 5-2 |
| **5-4** | Correspondence mode: ghi mỗi nước vào DB ngay, không cần socket (F-09) | Đi nước → lưu DB ngay; không cần đối thủ online | 1.5d | 1-6, 3-2 |
| **5-5** | Polling hook 15s + refetch khi tab focus | Cập nhật trong 15s; focus lại → refetch ngay | 1d | 5-4 |
| **5-6** | Hiển thị "đối thủ đã đi X giờ trước" + xử lý timezone UTC | Thời gian đúng bất kể client ở múi giờ nào | 1d | 5-5 |

**Tổng:** 6 story · **7 dev-days**

---

### E6 · AI đối thủ

**Mục đích:** Người chơi một mình vẫn có đối thủ. AI phải đủ khó để không nhàm, và không được làm chậm PvP.

**Priority:** P0 · **Sprint:** 4 · **Dependency:** E1

**Epic-level AC:**
- AI phản hồi < 1s (NFR-P5)
- AI không chặn event loop — PvP vẫn p95 < 200ms khi 3 ván AI chạy (Gap G3)
- AI chặn được nước thắng ngay của người chơi ≥ 90%
- Ván AI không tính vào leaderboard và WCM

| Story | Nội dung | AC summary | Est | Dep |
|---|---|---|---|---|
| **6-1** | `core/ai/evaluate.ts` — heuristic chấm điểm thế cờ | Chấm được thế cờ mở/đóng; ưu tiên nước tạo 4, chặn 4 | 1.5d | 1-6 |
| **6-2** | `core/ai/minimax.ts` + alpha-beta (F-12) | Trả nước đi < 800ms; chặn ≥ 90% nước thắng ngay | 2d | 6-1 |
| **6-3** | `worker_threads` pool size 2 + queue (Gap G3) | AI chạy ngoài main thread; 3 ván AI đồng thời không làm p95 PvP vượt 200ms | 1.5d | 6-2 |
| **6-4** | AI game flow: không tính leaderboard/WCM, có nhãn "vs AI" (F-11 AC2, AC3) | Ván AI kết thúc → không thay đổi `leaderboard_weekly` và `wcm_daily` | 0.5d | 6-3 |
| **6-5** | Hiệu chỉnh AI bằng ván thật | Tỉ lệ thắng AI 40–60% khi đấu người chơi trung bình | 1d | 6-4 |

**Tổng:** 5 story · **6,5 dev-days**

---

### E7 · Meta: Leaderboard, SEO, WCM, Deploy

**Mục đích:** Tạo lý do quay lại (leaderboard), kênh acquisition miễn phí (SEO), và đưa sản phẩm lên internet an toàn.

**Priority:** P0 · **Sprint:** 5 · **Dependency:** E1, E2, E3

**Epic-level AC:**
- Leaderboard hiển thị top 50, reset thứ Hai 00:00 UTC
- Trang luật chơi có Lighthouse SEO ≥ 95
- WCM đếm tự động, có số liệu để đối chiếu north-star
- Deploy production có HTTPS, backup hằng ngày, uptime monitoring

| Story | Nội dung | AC summary | Est | Dep |
|---|---|---|---|---|
| **7-1** | Leaderboard tuần + job reset thứ Hai UTC (F-14) | Top 50 theo số thắng; người ngoài top thấy thứ hạng mình; ván AI không tính | 1d | 1-3, 2-4 |
| **7-2** | WCM counter job + endpoint `/metrics` (NFR-O4, NFR-O3) | Job chạy mỗi giờ; `/metrics` trả RED metrics | 1.5d | 1-3 |
| **7-3** | Trang luật chơi SSR + SEO + bảng R1–R8 + 4 ruleset + Swap2 (F-17) | Google crawl được; có title/meta; Lighthouse SEO ≥ 95 | 2.5d | 1-5 |
| **7-4** | ⏭️ **v1.1** — Replay viewer UI (F-15) | Phát lại từng nước; tua tới nước bất kỳ; highlight nước thắng | 1.5d | 2-5 |
| **7-5** | ⏭️ **v1.1** — Rewarded ads integration (F-16) | 1 ad/ván; frequency cap 3/phiên; ad network duyệt | 1.5d | 2-4 |
| **7-6** | Deploy production: Docker trên VPS, Caddy TLS, backup cron, UptimeRobot | HTTPS hoạt động; backup chạy hằng ngày; alert khi down | 1.5d | 1-1 |

**Tổng:** 6 story · **8,5 dev-days** (5,5 trong v1 + 3,0 đẩy v1.1)

---

## Sprint-fit Estimate

**Giả định:** sprint 2 tuần, solo dev full-time, **10 ngày công thực tế/sprint** (đã trừ họp, admin, mất tập trung).

| Sprint | Tuần | Nội dung | Story | Days | Milestone |
|---|---|---|---|---|---|
| **S1** | 1–3 | E1 Nền tảng + Engine luật (1) | 1-1 → 1-6 | 11,5 | Engine 3 ruleset chạy được |
| **S2** | 4–5 | E1 (2) + E2 Bàn cờ (1) | 1-7, 2-1, 2-2, 2-3, 2-5 | 6 | **Engine 3 ruleset pass 100%** |
| **S3** | 6–7 | E2 Kết quả + E3 Phòng | 2-4, 3-1, 3-2, 3-3, 3-4, 3-5, 3-6 | 9 | Tạo phòng + vào bằng link |
| **S4** | 8–9 | E4 PvP (1) | 4-1, 4-2, 4-3, 4-4, 4-5 | 8 | **Hai người chơi được với nhau thật** |
| **S5** | 10–11 | E4 (2) + E5 (1) | 4-6, 5-1, 5-2, 5-3, 5-4, 5-5 | 7,5 | Reconnect + correspondence |
| **S6** | 12–13 | E5 (2) + E6 AI | 5-6, 6-1, 6-2, 6-3, 6-4, 6-5 | 7,5 | AI chơi được |
| **S7** | 14–15 | E7 Meta + Deploy | 7-1, 7-2, 7-3, 7-6 | 6,5 | **Sẵn sàng launch** |

**Tổng: 56 dev-days.** Lịch 7 sprint (S1 3 tuần + 6 sprint × 2 tuần) = **15 tuần**, trong đó có 1 tuần buffer — và S2 dư 2 ngày sau khi 1-7 giảm còn 1d.

> **Vì sao S1 dài 3 tuần thay vì 2?** Story 1-5 (engine 3 ruleset) một mình đã 4 ngày, và 1-1→1-6 cộng lại 11,5 ngày — không nhét vừa 2 tuần. Ép vừa sẽ dẫn tới làm ẩu đúng phần quan trọng nhất (engine luật).
>
> **Vì sao tách 1-7 ra khỏi S1?** Test suite **1 ngày** (giảm từ 3d — xem ghi chú ở E1). Để ở S1 thì S1 thành 12,5 ngày (vượt 25% capacity). Chuyển sang S2 vừa khớp, và vẫn kịp milestone "engine pass 100%" cuối S2.
>
> **Vì sao 7 sprint thay vì 6?** Tổng thời gian tăng từ 52 → **56** ngày (do biến thể luật, đã trừ 2d của 1-7), nên 6 sprint × 2 tuần không còn đủ. Giữ sprint 2 tuần (nhịp thật) và thêm 1 sprint, thay vì kéo dài sprint.
>
> **Vì sao mỗi sprint chỉ 7,5–9 ngày chứ không phải 10?** 10 ngày là mức tối đa lý thuyết. Đặt trung bình 8,3 ngày/sprint để có chỗ cho việc phát sinh — và để bảng này không trở thành lời hứa suông như A7 của PRD.

### Ba milestone quan trọng nhất

| Milestone | Khi nào | Nghĩa là |
|---|---|---|
| **Engine 3 ruleset pass 100%** | Cuối tuần 5 | Rủi ro lớn nhất đã loại bỏ. Nếu sai ở đây, mọi thứ sau vô nghĩa. |
| **Hai người chơi được với nhau thật** | Cuối tuần 9 | Sản phẩm đã có giá trị cốt lõi. Từ đây cho người thật thử được. |
| **Sẵn sàng launch** | Cuối tuần 15 | Mở được cho công chúng. |

### Điểm rủi ro trong lịch

| Rủi ro | Sprint | Ảnh hưởng |
|---|---|---|
| **S1 dài 3 tuần** — engine 3 ruleset là phần khó nhất dự án | S1 | Nếu trượt, mọi sprint sau lùi theo. Đây là lý do 1-7 được tách sang S2. |
| **S4 nặng nhất về tích hợp** — WebSocket + reconnect + ghép trận cùng lúc | S4 | Nếu trượt, đẩy lùi S5–S7 |
| **S7 có 4 story nhưng 7-6 (deploy) dễ kéo dài** | S7 | Nếu VPS gặp sự cố, launch lùi 1 tuần |

> **Nếu S4 trượt:** cắt 6-5 (hiệu chỉnh AI) và 7-3 (trang luật SEO) khỏi v1 để giữ milestone launch. Cả hai bổ sung sau được mà không ảnh hưởng chức năng chơi.

---

## Story đẩy sang v1.1

| Story | Feature | Vì sao đẩy được | Điều kiện làm lại |
|---|---|---|---|
| **7-4** Replay viewer UI | F-15 | Engine replay đã có sẵn (story 1-6). Chỉ thiếu màn hình. | Khi có ≥ 500 ván trong DB để thử |
| **7-5** Rewarded ads | F-16 | Cần có traffic thật mới đo được CPM. Không chặn launch. | Khi có ≥ 1.000 MAU (để ad network duyệt dễ hơn) |
| **1-8** Renju ruleset + phát hiện nước cấm | F-00, F-19 | Cần logic **đệ quy** (double-three detection). 4.5–5.5 dev-days riêng. Làm ẩu = báo sai nước cấm, tệ hơn không có. | Khi v1 ổn định, có người chơi Renju thật phản hồi |
| **1-9** Swap2 opening protocol | F-19 | Cần state machine khai cuộc riêng (3 nhánh lựa chọn màu). Không chặn launch. | Cùng lúc với 1-8 (dùng chung UI chọn ruleset) |

**Tổng đẩy lùi: 3 dev-days (7-4, 7-5) + 8–9 dev-days (1-8, 1-9) = 11–12 dev-days.** Nếu làm tất cả ở v1, thời gian thành **16–17 tuần**.

> Quyết định `SC-2026-11-28-01`, Option B. Kiểu dữ liệu hai trục (ruleset × opening) khai báo **ngay ở story 1-4** để 1-8/1-9 ở v1.1 chỉ là thêm file implement — không phải sửa type, schema, hay chỗ dùng.

---

## Điều kiện tiên quyết trước Sprint 1

Ba việc phải xong **trước** khi bắt đầu code story 1-1:

| # | Việc | Vì sao chặn | Ai làm |
|---|---|---|---|
| **1** | ~~**Xác nhận rule sheet R2 + R4**~~ | ✅ **ĐÃ CHỐT 2026-11-28:** R2 = THẮNG (chặn 1 đầu), R4 = KHÔNG thắng (phải đúng 5). | Xong |
| **2** | **Mua tên miền `caroduo.com`** | Story 3-5 (OG meta) và 7-3 (SEO) cần domain thật | **Bạn** |
| **3** | **PoC AQ5** — Next.js standalone + WS cùng container chạy ổn 24h | Đã giải quyết bằng 2 container từ cùng image (story 1-1 verify RTT 1-2ms). Còn thiếu xác nhận 24h vì máy không có Docker. | Bạn hoặc mình |

> **Chặn cứng:** mục 1 và 3. Không có rule sheet thì không code được engine. Không có PoC thì scaffold có thể phải làm lại.

---

## Tổng kết

| Hạng mục | Giá trị |
|---|---|
| Epic | 7 |
| Story trong v1 | 39 |
| Story đẩy v1.1 | 4 |
| Tổng dev-days v1 | 56 |
| Thời gian | 14–15 tuần |
| Feature coverage v1 | 22/24 (92%) |
| Milestone | 3 (engine pass, 2 người chơi được, launch) |
| Rủi ro cao nhất | Sprint 4 (WebSocket + reconnect) |
