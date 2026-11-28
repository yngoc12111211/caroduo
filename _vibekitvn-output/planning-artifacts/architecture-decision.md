---
stepsCompleted: ['step-01', 'step-02', 'step-03', 'step-04', 'step-05', 'step-06', 'step-07', 'step-08']
inputDocuments:
  - _vibekitvn-output/planning-artifacts/prd.md
  - _vibekitvn-output/planning-artifacts/product-brief-carovi-2026-11-27.md
  - _vibekitvn-output/planning-artifacts/product-brief-carovi-distillate.md
workflowType: architecture
project_name: 'CaroDuo'
user_name: 'bạn'
date: '2026-11-28'
status: complete
completed_at: '2026-11-28'
project_type: 'web_app'
domain: 'general (bổ sung concern: realtime multiplayer, server-authority, anti-cheat)'
domain_complexity: 'medium'
starter_pattern: 'Next.js standalone self-hosted trên 1 VPS + WebSocket gateway cùng process'
patterns_used:
  - 'Hexagonal-lite (core domain tách khỏi IO)'
  - 'Repository (truy cập DB qua 1 lớp)'
  - 'Event log append-only (move_log — replay miễn phí)'
  - 'Optimistic UI + server reconciliation'
core_decisions:
  runtime: 'Node.js 22 LTS'
  framework: 'Next.js 15 App Router (standalone output)'
  language: 'TypeScript strict'
  database: 'PostgreSQL 16 self-host trong Docker cùng VPS (KHÔNG dùng Supabase — free tier pause sau 7 ngày idle)'
  realtime: 'WebSocket tự host (ws) cho PvP + polling 15s cho correspondence — KHÔNG dùng Supabase Realtime'
  auth: 'Anonymous ID (UUID v4) trong cookie httpOnly ký HMAC-SHA256, không JWT, không tài khoản'
  state: 'Server-authoritative; client không bao giờ quyết định kết quả'
  deploy: 'Docker Compose (app + ws + db + caddy) trên Hetzner CX22 ~$5/tháng'
  observability: 'Pino (JSON log) + Sentry free tier + UptimeRobot'
  testing: 'Vitest cho core, Playwright cho E2E'
  ai_runtime: 'worker_threads pool size 2 — bắt buộc, tránh chặn event loop'
  move_storage: 'move_log string trong bảng games (37MB/tháng) — KHÔNG tạo bảng moves (413MB/tháng)'
validation_status: 'pass-with-conditions'
---

# Tài Liệu Quyết Định Kiến Trúc – CaroDuo

_Tài liệu xây dựng theo phương pháp cộng tác qua từng quyết định. Các section điền dần qua 9 step._

---

## Bối cảnh & Project Type

### Project type: `web_app`

| Signal trong CSV | CaroDuo | Khớp |
|---|---|---|
| website / webapp / browser | Mở link là chơi, không cài đặt | ✅ |
| SPA / PWA | SPA cho phần chơi, SSR cho trang nội dung | ✅ |
| Real-time | WebSocket cho PvP | ✅ |
| SEO | Trang luật chơi cần index | ✅ |
| Accessibility | WCAG 2.1 AA một phần | ✅ |

**Signal `game` bị bỏ qua có chủ đích** — nhất quán với PRD mục 6. `project-types.csv` ghi `game → REDIRECT TO Vibekit Game Module – HALT`, nhưng module đó không có trong bản cài này, và CaroDuo không có level/nhân vật/progression (không cần GDD). Các required section của `web_app` đều cần thật.

### Domain: `general` + concern bổ sung thủ công

`domain-complexity.csv` ghi `gaming → redirect`. Bỏ qua, dùng `general` (complexity: low) rồi bổ sung 6 concern thực tế dưới đây.

### Complexity: **Medium**

Không Low vì có realtime sync + server-authority + chống gian lận. Không High vì không có tiền thật, không có dữ liệu y tế/tài chính, không có regulatory ở thị trường launch.

### Key concerns

| # | Concern | Vì sao quyết định kiến trúc |
|---|---|---|
| **C1** | **Server-authority** (NFR-S1) | Mọi nước đi phải validate ở server. Client không được có engine luật — nếu có, hai bên sẽ lệch nhau. |
| **C2** | **Realtime sync** | Hai client thấy cùng một bàn cờ. Server là nguồn sự thật duy nhất. |
| **C3** | **Chống gian lận không có tài khoản** | Không ban được ai. Phải chặn bằng rate limit + validate + phát hiện pattern. |
| **C4** | **Trần hạ tầng free tier** | Ngân sách $0–10/tháng. Đây là ràng buộc định hình toàn bộ kiến trúc. |
| **C5** | **Correspondence không cần socket** | Ván đánh theo lượt kéo dài nhiều ngày. Giữ socket thường trực cho nó là lãng phí tài nguyên. |
| **C6** | **SEO cho trang luật chơi** | Cần SSR/prerender — không thể là SPA thuần. |

---

## Starter Pattern & Khung Khởi Đầu

### Phát hiện quyết định: PRD target vượt trần Supabase Realtime **2,6 lần**

Trước khi chọn stack, mình tính tải thực tế theo đúng north-star của PRD (15.000 ván/tuần).

**Giả định:** 40 nước/ván trung bình, mỗi nước broadcast cho 2 người.

| Mốc | Ván/tuần | Message/tháng | Trần free 2M | Kết quả |
|---|---|---|---|---|
| Tháng 3 | 300 | 103.200 | ✅ | an toàn |
| Tháng 6 | 2.000 | 688.000 | ✅ | an toàn |
| Tháng 9 | 7.000 | 2.408.000 | ❌ | **vượt 1,2×** |
| Tháng 12 | 15.000 | 5.160.000 | ❌ | **vượt 2,6×** |

> **Nghĩa là:** Supabase Realtime free tier chỉ chịu được **~5.800 ván/tuần**. PRD đặt mục tiêu 15.000. Nếu chọn Supabase Realtime, bạn sẽ phải nâng gói ở tháng 7–8, không phải tháng 12 như PRD dự đoán.

Và **concurrent connection** cũng vỡ:

| MAU | DAU (~20%) | Peak concurrent (~15% DAU) | Trần 200 |
|---|---|---|---|
| 2.000 | 400 | 60 | ✅ |
| 5.500 | 1.100 | 165 | ✅ (sát trần) |
| 10.000 | 2.000 | 300 | ❌ **vượt 1,5×** |

**Hai trần này chặn cùng lúc ở khoảng tháng 8.** Đây là lý do mình không chọn Supabase Realtime.

### 4 starter pattern khả dĩ

| # | Pattern | Mô tả | Dev velocity | Performance | Vendor lock-in | Learning curve | Deploy cost |
|---|---|---|---|---|---|---|---|
| **A** | **Next.js trên Vercel + Supabase Realtime** | Zero-config, deploy 1 lệnh | **5** | 3 | **2** (nặng) | 5 | $0 → $25+ |
| **B** | **Next.js standalone + WebSocket tự host trên 1 VPS** | 1 repo, 1 process, 1 VPS | 4 | **5** | **5** (không) | 3 | **$5** |
| **C** | Next.js trên Cloudflare + Durable Objects | Edge global, DO giữ state | 2 | 5 | 2 | 2 | $5 (Workers Paid) |
| **D** | SvelteKit + PocketBase self-host | Nhẹ, built-in realtime | 3 | 4 | 4 | 3 | $5 |

### Đề xuất: **Pattern B**

**Lý do:**

1. **Vượt trần message quota.** Tự host WebSocket thì giới hạn là RAM/CPU của VPS, không phải quota message. 300 socket đồng thời @ ~10KB/socket = **~3MB RAM**. Không đáng kể trên VPS 512MB.
2. **Một nơi để deploy.** Solo dev, 8 tuần — mỗi thành phần di động thêm là một nguồn lỗi. Next.js standalone + WS gateway chạy chung một process, một `docker compose up`.
3. **Không lock-in.** Chuyển VPS trong 30 phút nếu nhà cung cấp tệ.
4. **Đúng NFR-P3.** WebSocket tự host cho phép đo và tối ưu latency ở tầng mình kiểm soát, không phụ thuộc độ trễ của bên thứ ba.

**Trade-off chấp nhận:**

| Mất gì | Bù bằng |
|---|---|
| Không có auto-scale | Ở mức 10k MAU, một VPS 2GB vẫn đủ. Scale bằng cách nâng cấp VPS (1 lệnh), không cần re-architect. |
| Tự lo backup | Cron `pg_dump` lên object storage free tier, chạy hằng ngày. |
| Tự lo TLS | Caddy tự xin Let's Encrypt, zero-config. |
| Không có edge CDN cho API | Chỉ trang tĩnh (luật chơi, landing) đặt sau Cloudflare free tier. |

### VPS đề xuất

| Option | Spec | Giá | Ghi chú |
|---|---|---|---|
| **Hetzner CX22** (khuyến nghị) | 2 vCPU, 4GB RAM, 40GB SSD | **~€4,5/tháng** | Datacenter Singapore → RTT tới VN ~40ms. Rẻ nhất trong tầm. |
| Oracle Cloud Always Free | 4 ARM core, 24GB RAM | **$0** | Miễn phí thật, nhưng signup hay bị từ chối và instance có thể bị thu hồi. Không dùng cho production thật. |
| Fly.io | shared-cpu-1x, 512MB | ~$3–5 | Dễ deploy, nhưng WebSocket + free allowance dễ vượt. |

> **Khuyến nghị: Hetzner CX22 ở Singapore.** $5/tháng nằm trong ngân sách $0–10, và không có rủi ro bị thu hồi instance như Oracle free tier.

---

## Quyết Định Trục

### Trục 1 — Runtime & Framework

| Lựa chọn | Cost | Complexity | Scalability | Maintainability |
|---|---|---|---|---|
| Next.js 15 App Router (standalone) | Free | Trung bình | Cao | **Cao** — 1 codebase cho SSR + SPA + API |
| SvelteKit | Free | Thấp | Cao | Cao nhưng ecosystem nhỏ hơn |
| Vite + Express tách rời | Free | **Cao** — 2 build, 2 deploy | Cao | Thấp |

**Chọn: Next.js 15 App Router, `output: 'standalone'`.**

Lý do: cần **cả SSR (trang luật chơi, SEO) và SPA (bàn cờ)** trong một codebase. Next.js là công cụ duy nhất làm tốt cả hai mà không phải dựng 2 project. `standalone` cho phép build ra một folder tự chứa, chạy bằng `node server.js` — không cần `node_modules` trên VPS.

> **Lưu ý kỹ thuật:** Next.js không hỗ trợ WebSocket server trong route handler trên Vercel. Nhưng vì ta self-host, ta chạy WS gateway như một HTTP server riêng (port 3001) phía sau Caddy. Không xung đột.

### Trục 2 — Database

| Lựa chọn | Cost | Complexity | Rủi ro |
|---|---|---|---|
| **PostgreSQL self-host cùng VPS** | **$0** (đã có trong VPS) | Thấp | Tự backup |
| Supabase (Postgres managed) free tier | $0 | Thấp | 500MB DB, pause sau 7 ngày không hoạt động |
| Neon free tier | $0 | Thấp | 0,5GB, cold start |

**Chọn: PostgreSQL 16 self-host trong Docker cùng VPS.**

Lý do: Supabase free tier **pause project sau 7 ngày không có hoạt động** — với sản phẩm mới chưa có traffic đều, đây là rủi ro thật (người dùng mở link, DB đang ngủ, chờ 5–10s). Self-host trên cùng VPS loại bỏ hoàn toàn vấn đề này, và không tốn thêm đồng nào.

**Dung lượng — đã tính:**

| Cách lưu | Dung lượng/tháng @ 15k ván/tuần | Đầy 500MB sau |
|---|---|---|
| Mỗi nước 1 row (bảng `moves`) | **413 MB** | **1,2 tháng** ❌ |
| `move_log` dạng string trong row `games` | **37 MB** | 13,5 tháng ✅ |

> **Quyết định schema quan trọng:** lưu toàn bộ nước đi dưới dạng **một chuỗi ký tự** trong cột `games.move_log`, KHÔNG tạo bảng `moves` riêng.
>
> Định dạng: `"H8J8H9J9..."` — mỗi nước 2–3 ký tự (cột + hàng). 40 nước ≈ 100 byte.
>
> Lợi ích kép: (1) giảm dung lượng 11 lần, (2) **replay miễn phí** — F-15 chỉ cần đọc chuỗi này và phát lại, không cần join bảng.

Với retention 90 ngày: steady state ≈ **111 MB**. Thoải mái trong 500MB, và không phụ thuộc free tier của ai.

### Trục 3 — Realtime

| Lựa chọn | Trần thực tế | Cost | Ghi chú |
|---|---|---|---|
| Supabase Realtime | ~5.800 ván/tuần | $0 → $25 | **Không đủ** cho target 15k |
| **WebSocket tự host (`ws`)** | RAM của VPS (~50k socket/GB) | **$0** | Toàn quyền kiểm soát |
| SSE (Server-Sent Events) | Tốt cho 1 chiều | $0 | Không gửi được nước đi lên |
| Polling | Không giới hạn kết nối | $0 | Trễ 1–3s, không hợp PvP |

**Chọn: WebSocket tự host cho PvP, polling cho correspondence.**

Đây là quyết định kiến trúc quan trọng nhất của tài liệu này, và nó **tách đôi theo chế độ chơi**:

| Chế độ | Cơ chế | Vì sao |
|---|---|---|
| **PvP realtime** (S4, F-06, F-07, F-08) | WebSocket thường trực | Cần độ trễ < 200ms |
| **Correspondence** (S3, F-09, F-22) | **Polling mỗi 15s + refetch khi focus** | Ván kéo dài nhiều ngày. Giữ socket là lãng phí slot. |
| **Ghép trận** (F-10) | WebSocket | Cần thông báo tức thời |
| **Leaderboard** (F-14) | Cache 5 phút, refetch khi mở | Không cần realtime |

> **Đây chính là lời giải cho Q5 trong PRD.** PRD lo 10.000 MAU vượt trần 200 kết nối. Nhưng nếu correspondence dùng polling (chiếm ~70% traffic theo Journey 3), số socket đồng thời thực tế giảm còn khoảng **90–120** ở mốc 10k MAU — **vừa trần, không cần nâng ngân sách.**

### Trục 4 — Auth

| Lựa chọn | Cost | Complexity | Phù hợp |
|---|---|---|---|
| **Anonymous UUID + signed cookie** | $0 | **Thấp** | ✅ Đúng zero-friction |
| Supabase Auth (magic link) | $0 | Trung bình | ❌ Bắt nhập email → phá zero-friction |
| NextAuth | $0 | Cao | ❌ Cần provider, cần user table |

**Chọn: Anonymous ID, không có auth system.**

Cơ chế:
1. Lần đầu mở: sinh UUID v4 ở server, set `httpOnly` cookie (`caroduo_pid`, 1 năm, SameSite=Lax).
2. Đồng thời lưu bản sao ở `localStorage` để khôi phục nếu cookie bị xóa.
3. **Ký cookie bằng HMAC-SHA256** với secret ở server — để client không tự đặt ID tùy ý (chặn gian lận leaderboard).
4. Không có mật khẩu, không có email, không có PII (NFR-S2).

> **Chi tiết bảo mật quan trọng:** cookie **phải** là `httpOnly`. Nếu ID nằm trong `localStorage` và được gửi qua header do client tự set, kẻ gian có thể tự sinh 1.000 ID để chiếm top leaderboard. Ký HMAC ở server là bắt buộc, không phải tùy chọn.

### Trục 5 — Deployment

**Chọn: Docker Compose trên 1 VPS, Caddy làm reverse proxy.**

```yaml
services:
  app:      # Next.js standalone (port 3000)
  ws:       # WebSocket gateway (port 3001)
  db:       # PostgreSQL 16 (port 5432, không expose ra ngoài)
  caddy:    # TLS tự động, reverse proxy 80/443
```

Lý do:
- **Caddy** tự xin + gia hạn Let's Encrypt, không cần cron certbot.
- `db` không expose port ra ngoài — chỉ `app` và `ws` nói chuyện được với nó.
- Backup: cron `pg_dump` → Backblaze B2 free tier (10GB).

### Trục 6 — Observability

| Nhu cầu | Công cụ | Cost |
|---|---|---|
| Structured log | **Pino** (JSON) → file, rotate bằng `logrotate` | $0 |
| Error tracking | **Sentry free tier** (5.000 event/tháng) | $0 |
| Uptime | **UptimeRobot free** (50 monitor, 5 phút) | $0 |
| Metric RED | Script đọc log + đếm, xuất ra endpoint `/metrics` | $0 |

> **Không dùng Prometheus/Grafana ở v1.** Đó là over-engineering cho solo dev — 2 container thêm, 500MB RAM thêm, để xem dashboard mà một `grep` + `jq` làm được.

### Trục 7 — Secrets

| Secret | Nơi lưu |
|---|---|
| `COOKIE_HMAC_SECRET` | `.env` trên VPS, quyền `600`, không commit |
| `DATABASE_URL` | `.env` |
| `SENTRY_DSN` | `.env` |
| Ad network key | `.env`, **không bao giờ** gửi xuống client (NFR-S5) |

`.env` nằm ngoài git, có `.env.example` trong repo làm template.

---

## Cross-Cutting Concerns

### Logging

**Structured JSON qua Pino**, mỗi event quan trọng một dòng:

```json
{"level":"info","event":"move.accepted","gameId":"...","playerId":"...","move":"H8","moveCount":12,"ms":3}
```

Event bắt buộc log (theo NFR-O1): `room.created`, `room.joined`, `game.started`, `move.accepted`, `move.rejected`, `game.ended`, `player.disconnected`, `error.*`.

**Không log:** nội dung cookie, secret, IP đầy đủ (chỉ log 2 octet đầu để debug rate limit).

### Error handling

**Nguyên tắc: không bao giờ throw xuyên qua ranh giới module.**

- `core/rules` là **hàm thuần** — trả về `Result` object, không throw:
  ```ts
  type MoveResult =
    | { ok: true; state: GameState; outcome: 'win' | 'draw' | 'continue' }
    | { ok: false; reason: 'occupied' | 'not_your_turn' | 'game_over' | 'out_of_bounds' }
  ```
- `server/ws` bắt mọi lỗi ở ranh giới, log, gửi message lỗi có mã cho client.
- Client hiển thị thông báo thân thiện, không hiện stack trace.

Lý do chọn `Result` thay vì exception: nước đi không hợp lệ là **luồng bình thường** (người dùng chạm nhầm), không phải lỗi hệ thống. Dùng exception cho luồng bình thường làm log đầy false alarm.

### Tracing

**Không có distributed tracing.** Chỉ một process. Thay bằng `requestId` (UUID) sinh ở đầu mỗi WebSocket message / HTTP request, gắn vào mọi log line trong luồng đó.

### Time handling

**Mọi timestamp lưu UTC ở DB, chỉ format theo timezone khi hiển thị.** Đặc biệt quan trọng vì P3 chơi xuyên múi giờ — "đối thủ đã đi 14 giờ trước" phải tính đúng bất kể client ở đâu.

### Timezone cho leaderboard tuần

**Tuần bắt đầu thứ Hai 00:00 UTC**, không theo timezone người dùng. Lý do: nếu tính theo timezone địa phương thì bảng xếp hạng không nhất quán giữa người chơi. Ghi rõ trong UI.

---

## Pattern Áp Dụng

### P1 — Hexagonal-lite: core domain tách khỏi IO

**Định nghĩa:** Logic nghiệp vụ (luật cờ) nằm trong một package không import bất cứ thứ gì bên ngoài — không DB, không HTTP, không framework. Mọi thứ khác gọi vào nó.

**Áp dụng cho:** `src/core/rules/`, `src/core/ai/`, `src/core/match/`

```ts
// src/core/rules/engine.ts — chỉ import type từ shared/ + giá trị từ ./rulesets
export function applyMove(
  state: GameState,
  move: Move,
  ruleset: ImplementedRulesetId,
): MoveResult
```

> **Cập nhật story 1-6 — `applyMove` đã implement, code mẫu cũ có 4 lỗi.**
>
> Bản cũ trong tài liệu này:
>
> ```ts
> const outcome = detectOutcome(board, move, ruleset);   // ← thiếu `player`
> return { ok: true, state: { ..., status: outcome }, outcome };  // ← sai kiểu
> ```
>
> 1. **Thiếu tham số `player`** — chữ ký thật là `detectOutcome(board, move, player, ruleset)`.
> 2. **`status: outcome` sai kiểu** — `DetectedOutcome` không phải `GameStatus`. Phải ánh xạ qua hai hàm riêng: `DetectedOutcome → GameStatus` (ghi DB, cần biết ai thắng) và `DetectedOutcome → Outcome` (cho UI).
> 3. **Không kiểm `out_of_bounds`** — `board[20]` là `undefined`, `.map` trên đó throw. Phải kiểm biên **trước** khi chạm mảng, và kiểm cả `Number.isInteger` (toạ độ `7.5`/`NaN` đến từ JSON là input có thật).
> 4. **Đổi `turn` kể cả khi ván kết thúc** — `turn` nghĩa là "ai đi tiếp"; ván xong thì không có tiếp. Giữ nguyên tránh UI hiện "đến lượt bạn" trên màn hình kết quả.
>
> **Thứ tự kiểm tra đã chốt:** `game_over` → `out_of_bounds` → `not_your_turn` → `occupied`.
>
> **Structural sharing:** chỉ copy **hàng bị ảnh hưởng**, các hàng khác giữ nguyên reference. Không phải tối ưu sớm — là hệ quả tự nhiên của bàn bất biến, và cho phép `React.memo` bỏ qua 14/15 hàng khi render. Test dùng `toBe` để khẳng định.
>
> **`detectOutcome` phải gọi SAU khi đặt quân** — nó giả định bàn đã có quân của `move`. Gọi trước thì mọi ván đều `continue` và không bao giờ có người thắng.
>
> **`replay` THROW (`MoveLogCorruptError`), không trả `Result`** — khác `applyMove`. Nước đi sai từ người chơi là chuyện thường; log hỏng nghĩa là dữ liệu đã ghi bị sai (bug tầng ghi, migration lỗi, can thiệp DB) và phải nổi lên ầm ĩ. Nuốt lỗi sẽ khiến người chơi mở ván cũ và thấy bàn cờ **khác** mà không có thông báo.

**Vì sao quan trọng với CaroDuo:** đây là chỗ duy nhất chứa luật R1–R8. Nếu luật nằm rải rác trong React component và WS handler, hai bên sẽ lệch nhau, và bạn sẽ không bao giờ biết bên nào đúng.

> **Cập nhật story 1-4 — luật là DỮ LIỆU, không phải `switch`.**
>
> Hợp đồng thật đã chốt (`src/core/rules/types.ts` + `rulesets.ts`):
>
> ```ts
> interface LineWinRule {
>   length: number                              // 5 ở mọi ruleset
>   overline: 'wins' | 'no-win' | 'loss'         // BA trạng thái, không phải boolean
>   scan: 'whole-run' | 'five-subsegment'        // trục thứ ba, độc lập với overline
>   ends: { open: boolean; oneBlocked: boolean; bothBlocked: boolean }
> }
> ```
>
> **`scan` là trục riêng** vì VN và Standard cùng `overline: 'no-win'` nhưng khác kết quả: `_XXXXXX_` **thắng** ở VN (quét mọi đoạn con 5 → chứa đoạn 5 chặn 1 đầu → R2), **không thắng** ở Standard (chuỗi dài nhất = 6 → overline). Không suy ra được ⇒ phải là trường.
>
> **`overline: 'loss'`** (chỉ Renju-Đen) khác hẳn `'no-win'`: đi 6 quân là **thua ngay**, ván kết thúc. `overlineWins: boolean` không diễn đạt được điều này.
>
> **`black` và `white` tách riêng** ngay từ kiểu vì Renju bất đối xứng (Đen đúng 5 + cấm, Trắng 5+ không cấm). 3 ruleset đối xứng dùng **chung một reference** cho `black`/`white` ⇒ không thể sửa một bên mà quên bên kia.
>
> **`symmetric` KHÔNG phải trường** — suy ra bằng `isSymmetric(spec)` (so giá trị). Cùng bài học với cột `winner` ở story 1-3.
>
> **`implemented` là type predicate.** `isImplementedRuleset(id): id is ImplementedRulesetId` ⇒ sau khi qua guard, TypeScript thu hẹp xuống `'vn' | 'freestyle' | 'standard'`, nên không thể truyền `'renju'` vào code chưa implement. Nếu chỉ trả `boolean`, engine sẽ chạy vào nhánh chưa có và trả kết quả sai **im lặng**.

> **Cập nhật story 1-5 — `detect-outcome.ts` đã implement.**
>
> Bốn quyết định dưới đây **không hiển nhiên** và nếu làm sai thì engine vẫn "chạy được" nhưng trả kết quả sai:
>
> 1. **`cellAt` phân biệt BA trạng thái:** `undefined` = ngoài bàn (**bị chặn**), `null` = ô trống (**không** bị chặn), quân = **bị chặn**. Gộp ngoài-bàn vào "trống" sẽ khiến biên bàn thành trống và R3 sai.
> 2. **Biên bàn là chặn.** Hệ quả: 5 quân chạm **cả hai** biên ⇒ VN **không** thắng.
> 3. **Quân mình cũng là chặn.** Bắt buộc để `OXXXXXXO` không thắng ở VN. Nếu coi "quân mình không chặn" thì mọi đoạn con 5 đều thành chặn-1-đầu ⇒ VN báo thắng **sai**.
> 4. **Xét hết 4 hướng rồi mới quyết**, ưu tiên `loss > win > no-win`. Không được dừng ở hướng đầu tiên — nếu không, kết quả phụ thuộc thứ tự mảng `DIRECTIONS` và test thành flaky.
>
> **Hệ quả toán học đã phát hiện và khẳng định bằng test:** trên bàn **đầy**, VN **không bao giờ thắng** — mọi ô đều có quân nên hai đầu của mọi đoạn 5 đều bị chặn ⇒ R3 luôn đúng. Standard/Free-style vẫn thắng bình thường. Đây là hệ quả trực tiếp của "chặn hai đầu", **không phải bug**.
>
> **Hiệu năng đo thật:** worst case (chuỗi 19 quân trên bàn gần đầy) p95 = **0,004 ms** — dư ngưỡng NFR-P4 (5 ms) 1250 lần. Chi phí gần như không đổi khi bàn 15→35 (1,67× cho 5,4× diện tích) vì chỉ xét 4 đường đi qua nước đi.

**Khi nào KHÔNG dùng:** nếu dự án chỉ có 1 màn hình và không có server. Không phải trường hợp này.

### P2 — Repository: một lớp duy nhất chạm DB

**Định nghĩa:** Mọi câu SQL nằm trong `server/repo/*`. Không có `supabase.from()` hay `pool.query()` ở bất kỳ chỗ nào khác.

**Áp dụng cho:** `server/repo/games.ts`, `rooms.ts`, `players.ts`, `leaderboard.ts`

```ts
// src/server/repo/games.ts
export async function appendMove(gameId: string, move: string): Promise<GameRow> {
  const { rows } = await pool.query(
    `UPDATE games SET move_log = move_log || $2, move_count = move_count + 1
     WHERE id = $1 AND status = 'playing' RETURNING *`,
    [gameId, move]
  );
  if (!rows[0]) throw new RepoError('game_not_found_or_finished');
  return rows[0];
}
```

**Lợi ích thực tế:** khi cần đổi từ self-host Postgres sang managed, chỉ sửa 4 file.

**Khi nào KHÔNG dùng:** khi chỉ có 1 bảng. Không phải trường hợp này (6 bảng).

### P3 — Event log append-only (`move_log`)

**Định nghĩa:** Trạng thái ván không được UPDATE từng ô; chỉ APPEND nước đi vào cuối chuỗi. Trạng thái bàn cờ là kết quả của việc replay chuỗi đó.

**Áp dụng cho:** bảng `games`

```ts
// src/core/rules/engine.ts — Đọc ván = replay move_log
export function replay(
  moveLog: string,
  ruleset: ImplementedRulesetId,
  boardSize: BoardSize,
): GameState
```

> **Cập nhật story 1-6 — code mẫu CŨ trong tài liệu này HỎNG, đã sửa.**
>
> Bản cũ là:
>
> ```ts
> moveLog.match(/.{2,3}/g)?.reduce(...)   // ← SAI, đừng dùng
> ```
>
> Hai lỗi riêng biệt:
>
> **1. Regex `.{2,3}` không tách được.** Chạy thật: `"H8J8H9O15".match(/.{2,3}/g)`
> → `["H8J", "8H9", "O15"]`. Tham lam nên cắt sai hoàn toàn. Không có regex nào
> tách đúng một chuỗi có độ dài biến đổi mà không có phân cách.
>
> **2. `ruleset.boardSize` không tồn tại.** `RulesetSpec` (story 1-4) chỉ có
> `id`/`label`/`black`/`white`/`forbidden`/`implemented` — board size là trục
> độc lập (`BOARD_SIZES = [15, 19]`). Đây là tàn dư của kiểu `Ruleset` phẳng cũ.
>
> **Định dạng đã chốt: ĐÚNG 3 KÝ TỰ mỗi nước, 1-based** (`src/core/rules/notation.ts`):
>
> ```
> H08S19A01
> ││ └┴─ hàng: 2 chữ số, 01..19
> │└──── (không phân cách)
> └───── cột: A..S (A = cột 0)
> ```
>
> **Vì sao độ dài cố định, không phải 2/3 biến đổi:** với `"H8J1"`, không có
> cách nào phân biệt "nước `J1`" với "`J10` bị cắt cụt" ⇒ log hỏng replay thành
> **ván khác** mà không báo lỗi. Với độ dài cố định, `length % 3 !== 0` phát hiện
> ngay trước khi parse. Đổi 225 byte/ván (0,2 KB) lấy khả năng phát hiện hỏng
> hóc là lời — `move_log` là append-only, định dạng sai thì **vĩnh viễn** không
> đọc lại được.
>
> **Vì sao 1-based:** PRD NFR-A6 viết "đối thủ vừa đi **H8**"; `SELECT move_log`
> phải đọc được ngay. Quy ước chuyển đổi nằm **duy nhất** ở `notation.ts`.
>
> **Log KHÔNG chứa "ai đi".** Người đi suy ra từ `state.turn`. Nhờ vậy định dạng
> **không thể diễn đạt** một thứ tự lượt sai — cả một lớp tấn công bị loại bỏ ở
> tầng dữ liệu.
>
> **Đo thật (AQ4 đã trả lời):** replay bàn 19×19 **đầy 361 nước** (log 1.083 ký
> tự) mất **0,7–1,9 ms**. Giới hạn `move_count` 361 của DB là dư.

**Ba lợi ích cùng lúc:**
1. **Replay miễn phí** (F-15) — không cần bảng riêng, không cần code riêng.
2. **Dung lượng thấp** — 37MB/tháng thay vì 413MB (đã tính ở trên).
3. **Audit trail** — biết chính xác ván diễn ra thế nào, kể cả khi phát hiện gian lận.

**Khi nào KHÔNG dùng:** khi cần truy vấn "tất cả ván mà người chơi X đã đặt quân ở ô H8". Không có nhu cầu này.

### P4 — Optimistic UI + server reconciliation

**Định nghĩa:** Client hiển thị quân ngay khi người dùng chạm (giảm cảm giác trễ), nhưng đánh dấu là "chưa xác nhận". Khi server trả lời, hoặc xác nhận hoặc rollback.

**Áp dụng cho:** `client/board/`

```ts
function onPlace(move: Move) {
  setPending(move);                       // hiện quân mờ ngay
  socket.send({ type: 'move', ...move, clientSeq: ++seq });
  // Server trả { type: 'move.accepted', move } hoặc { type: 'move.rejected', reason }
}
```

**Ràng buộc bắt buộc:** client **không được** tự tính thắng/thua. Nó chỉ hiển thị quân. Kết quả do server gửi xuống.

**Khi nào KHÔNG dùng:** khi thao tác không thể rollback (thanh toán). Không phải trường hợp này.

---

## Anti-Pattern Cần Tránh

| # | Anti-pattern | Vì sao nguy hiểm với CaroDuo | Thay bằng |
|---|---|---|---|
| **A1** | **Đặt engine luật ở client** | Client và server sẽ lệch nhau sau vài lần sửa. Người chơi thấy "tôi thắng" nhưng server nói "chưa". Không bao giờ debug được. | Engine chỉ ở `core/rules`, chạy ở server. Client chỉ hiển thị. |
| **A2** | **Bảng `moves` với 1 row/nước** | 413MB/tháng — đầy 500MB trong 1,2 tháng (đã tính). Join bảng cho mỗi lần xem lại ván. | `move_log` string trong row `games`. |
| **A3** | **Dùng WebSocket cho correspondence** | Ván kéo dài nhiều ngày, socket chiếm slot vô ích. Đây chính là thứ đẩy bạn vượt trần 200 kết nối. | Polling 15s + refetch khi focus. |
| **A4** | **Tin tưởng `playerId` do client gửi** | Client tự đổi ID → chiếm top leaderboard trong 10 phút. | Cookie `httpOnly` ký HMAC ở server. |
| **A5** | **Dùng Supabase Realtime vì "tiện"** | Vượt message quota ở tháng 8, buộc phải nâng gói hoặc viết lại tầng realtime. | WebSocket tự host ngay từ đầu — chi phí chuyển đổi sau này cao hơn nhiều. |
| **A6** | **`useEffect` làm nơi chứa logic game** | Logic rải khắp component, không test được, không tái sử dụng được cho AI. | Logic ở `core/`, component chỉ render. |
| **A7** | **Thêm Redis/queue ở v1** | Một thành phần di động thêm cho một bài toán (200 socket) mà Node xử lý được một mình. | In-memory Map trong process WS. Chỉ thêm Redis khi chạy >1 WS instance. |

---

## Cấu Trúc Repository & Module

### Cây thư mục

```
caroduo/
├─ src/
│  ├─ app/                          # Next.js App Router
│  │  ├─ (marketing)/               # SSR — SEO
│  │  │  ├─ page.tsx                # Landing
│  │  │  ├─ rules/page.tsx          # F-17 trang luật chơi
│  │  │  └─ privacy/page.tsx        # NFR-C1
│  │  ├─ play/                      # SPA shell — bàn cờ
│  │  │  ├─ page.tsx
│  │  │  └─ [code]/page.tsx         # Vào phòng bằng link (F-04)
│  │  ├─ api/                       # REST
│  │  │  ├─ rooms/route.ts          # F-03 tạo phòng
│  │  │  ├─ games/[id]/route.ts     # Đọc ván (correspondence polling)
│  │  │  ├─ leaderboard/route.ts    # F-14
│  │  │  └─ og/route.ts             # F-05 OG image động
│  │  └─ layout.tsx
│  │
│  ├─ core/                         # ⬅ DOMAIN THUẦN — không import ngoài
│  │  ├─ rules/
│  │  │  ├─ engine.ts               # ✅ 1-6: initialState, applyMove, replay
│  │  │  ├─ notation.ts             # ✅ 1-6: move_log 3 ký tự cố định, 1-based
│  │  │  ├─ detect-outcome.ts       # ✅ 1-5: R1–R8, 4 hướng, loss>win, biên=chặn
│  │  │  ├─ rulesets.ts             # ✅ 1-4: RULESETS + OPENING_RULES (4 × 2), guard implemented
│  │  │  └─ types.ts                # ✅ 1-4: LineWinRule (overline 3 giá trị, scan 2 giá trị)
│  │  ├─ ai/
│  │  │  ├─ minimax.ts
│  │  │  ├─ evaluate.ts             # Heuristic chấm điểm thế cờ
│  │  │  └─ index.ts                # pickMove(state, level)
│  │  └─ match/
│  │     └─ pairing.ts              # F-10 ghép theo win rate
│  │
│  ├─ server/                       # ⬅ IO — được import core
│  │  ├─ ws/
│  │  │  ├─ gateway.ts              # HTTP server + ws upgrade
│  │  │  ├─ handlers.ts             # move / join / disconnect
│  │  │  ├─ rooms-in-memory.ts      # Map<roomId, LiveRoom>
│  │  │  └─ rate-limit.ts           # NFR-S3
│  │  ├─ repo/                      # P2 — chỉ nơi này chạm DB
│  │  │  ├─ games.ts
│  │  │  ├─ rooms.ts
│  │  │  ├─ players.ts
│  │  │  └─ leaderboard.ts
│  │  ├─ jobs/
│  │  │  ├─ wcm-counter.ts          # NFR-O4
│  │  │  └─ weekly-reset.ts         # F-14 AC3
│  │  └─ session.ts                 # Anonymous ID + HMAC
│  │
│  ├─ client/                       # ⬅ Chỉ import shared
│  │  ├─ board/
│  │  │  ├─ Board.tsx               # Canvas render (F-01)
│  │  │  ├─ usePlacement.ts         # Double-tap preview (F-02)
│  │  │  └─ a11y.ts                 # NFR-A2/A3 keyboard + aria
│  │  ├─ realtime/
│  │  │  ├─ useSocket.ts            # Reconnect (F-07)
│  │  │  └─ usePolling.ts           # Correspondence (F-09)
│  │  └─ store/
│  │     └─ game-store.ts           # Optimistic UI (P4)
│  │
│  └─ shared/                       # ⬅ Kiểu dữ liệu + protocol
│     ├─ protocol.ts                # Message types client↔server
│     ├─ schemas.ts                 # Zod validation
│     └─ types.ts
│
├─ supabase/  → thay bằng: db/
│  └─ migrations/
│     ├─ 001_init.sql
│     └─ 002_indexes.sql
│
├─ tests/
│  ├─ unit/rules/                   # R1–R8, 100% coverage
│  ├─ integration/ws/
│  └─ e2e/                          # Playwright
│
├─ docker-compose.yml
├─ Caddyfile
├─ Dockerfile
└─ .env.example
```

### Module boundary — ai được gọi ai

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   client/   │     │    app/     │     │  server/    │
│  (browser)  │     │ (Next SSR)  │     │    (ws)     │
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │                   │                   │
       │  ✅ shared        │  ✅ shared        │  ✅ core
       │  ❌ core          │  ✅ core          │  ✅ repo
       │  ❌ server        │  ✅ server        │  ✅ shared
       │                   │                   │
       ▼                   ▼                   ▼
    ┌──────────────────────────────────────────┐
    │  shared/  (không import gì ngoài zod)    │
    └──────────────────────────────────────────┘
                        ▲
                        │ ✅
    ┌──────────────────────────────────────────┐
    │  core/  (KHÔNG import gì cả)             │
    └──────────────────────────────────────────┘
```

| Module | Được import | Bị cấm import | Lý do |
|---|---|---|---|
| `shared/` | zod | mọi thứ khác | Lá của cây phụ thuộc |
| `core/` | chỉ `shared/types` | React, DB, HTTP, `server/` | Hàm thuần, test được không cần mock |
| `server/` | `core/`, `shared/`, `repo/` | React, `client/` | Chạy ở Node |
| `app/` | `core/`, `server/`, `shared/` | `client/` trực tiếp | Server Component không được import client module |
| `client/` | `shared/`, React | **`core/`, `server/`** | **Ràng buộc cứng:** client không được có engine luật (A1) |

> **Ràng buộc quan trọng nhất:** `client/` **bị cấm** import `core/rules`. Thực thi bằng ESLint rule tự viết `inv/boundaries` (story 1-2) — **không** dùng `no-restricted-imports` vì rule đó là deny-list, không diễn đạt được I2 (allow-list), và `import/no-restricted-paths` bỏ qua bare specifier (`react`, `node:fs`). Nếu không chặn, sớm muộn cũng sẽ có người "tối ưu" bằng cách validate ở client, và đó là lúc hai bên bắt đầu lệch nhau.

### Naming convention

| Loại | Quy ước | Ví dụ |
|---|---|---|
| File component | PascalCase | `Board.tsx`, `ResultDialog.tsx` |
| File logic/hook | kebab-case | `detect-outcome.ts`, `use-socket.ts` |
| Function | camelCase, động từ | `applyMove`, `detectOutcome`, `pairPlayers` |
| Type / Interface | PascalCase | `GameState`, `MoveResult`, `Ruleset` |
| Hằng số | SCREAMING_SNAKE | `MAX_BOARD_SIZE`, `RECONNECT_TIMEOUT_MS` |
| Bảng DB | snake_case số nhiều | `games`, `rooms`, `players` |
| Cột DB | snake_case | `move_log`, `ended_at` |
| Test | `*.test.ts` cùng thư mục | `engine.test.ts` |
| E2E | `*.spec.ts` trong `tests/e2e/` | `room-flow.spec.ts` |

### Schema DB (6 bảng)

```sql
-- players: danh tính ẩn danh
CREATE TABLE players (
  id            uuid PRIMARY KEY,
  display_name  text,                          -- tùy chọn, mặc định "Player-XXXX"
  created_at    timestamptz NOT NULL DEFAULT now(),
  last_seen_at  timestamptz NOT NULL DEFAULT now()
);

-- rooms: phòng chờ
CREATE TABLE rooms (
  id          uuid PRIMARY KEY,
  code        char(6) NOT NULL UNIQUE,          -- F-03
  mode        text NOT NULL,                    -- 'realtime' | 'correspondence'
  rule_set    text NOT NULL DEFAULT 'vn',       -- F-19 trục A: vn|freestyle|standard|renju
  opening_rule text NOT NULL DEFAULT 'none',    -- F-19 trục B: none|swap2
  board_size  smallint NOT NULL DEFAULT 15,
  status      text NOT NULL DEFAULT 'waiting',  -- waiting | playing | finished | expired
  created_by  uuid REFERENCES players(id),
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL
);

-- games: ván đấu — move_log là nguồn sự thật
CREATE TABLE games (
  id            uuid PRIMARY KEY,
  room_id       uuid REFERENCES rooms(id),
  black_player  uuid REFERENCES players(id),
  white_player  uuid REFERENCES players(id),
  rule_set      text NOT NULL,
  board_size    smallint NOT NULL,
  move_log      text NOT NULL DEFAULT '',       -- P3: "H8J8H9..." 
  move_count    smallint NOT NULL DEFAULT 0,
  status        text NOT NULL DEFAULT 'playing',-- playing | black_win | white_win | draw | abandoned
  end_reason    text,                            -- five | draw | timeout | disconnect
  winner        uuid REFERENCES players(id),
  started_at    timestamptz NOT NULL DEFAULT now(),
  ended_at      timestamptz
);

-- leaderboard_weekly: snapshot theo tuần
CREATE TABLE leaderboard_weekly (
  week_start  date NOT NULL,                    -- thứ Hai, UTC
  player_id   uuid REFERENCES players(id),
  wins        int NOT NULL DEFAULT 0,
  games       int NOT NULL DEFAULT 0,
  PRIMARY KEY (week_start, player_id)
);

-- wcm_daily: đếm ván hoàn thành (NFR-O4)
CREATE TABLE wcm_daily (
  day         date PRIMARY KEY,
  matches     int NOT NULL DEFAULT 0
);

-- consents: NFR-C2/C4
CREATE TABLE consents (
  player_id   uuid PRIMARY KEY REFERENCES players(id),
  is_minor    boolean,
  accepted_at timestamptz NOT NULL DEFAULT now()
);
```

**Indexes bắt buộc:**
```sql
CREATE INDEX idx_rooms_code         ON rooms(code) WHERE status = 'waiting';
CREATE INDEX idx_rooms_expires      ON rooms(expires_at) WHERE status = 'waiting';
CREATE INDEX idx_games_room         ON games(room_id);
CREATE INDEX idx_games_player_black ON games(black_player, ended_at DESC);
CREATE INDEX idx_games_player_white ON games(white_player, ended_at DESC);
CREATE INDEX idx_lb_week_wins       ON leaderboard_weekly(week_start, wins DESC);
```

> **Lưu ý `idx_rooms_code`:** partial index (`WHERE status = 'waiting'`) vì lookup mã phòng chỉ cần cho phòng đang chờ. Giữ index nhỏ, lookup nhanh.

### Thay đổi schema so với PRD

`disconnected_at` được thêm vào bảng `games` để sửa gap G2:

```sql
ALTER TABLE games ADD COLUMN disconnected_at timestamptz;
-- WS restart: quét ván playing có disconnected_at quá 60s
```

---

## Validation – Cross-Check PRD/NFR

### 1. Functional Requirements — 24/24 có kiến trúc hỗ trợ

| Feature | Module chịu trách nhiệm | Hỗ trợ | Ghi chú |
|---|---|---|---|
| F-00 Engine luật | `core/rules/engine.ts` | ✅ | Hàm thuần, 100% unit test |
| F-01 Render bàn cờ | `client/board/Board.tsx` (Canvas) | ✅ | Canvas thay vì 225 div — lý do bên dưới |
| F-02 Đặt quân double-tap | `client/board/usePlacement.ts` | ✅ | |
| F-03 Tạo phòng | `app/api/rooms/route.ts` + `repo/rooms.ts` | ⚠️ | **Gap G1** |
| F-04 Vào phòng bằng link | `app/play/[code]/page.tsx` | ✅ | |
| F-05 OG preview | `app/api/og/route.ts` (ImageResponse) | ✅ | |
| F-06 PvP realtime | `server/ws/gateway.ts` | ✅ | |
| F-07 Reconnect + resync | `client/realtime/useSocket.ts` | ✅ | |
| F-08 Đối thủ mất kết nối | `server/ws/handlers.ts` | ⚠️ | **Gap G2** |
| F-09 Correspondence | `app/api/games/[id]/route.ts` + `usePolling` | ✅ | Polling 15s, đã tính tải |
| F-10 Ghép trận | `core/match/pairing.ts` + `ws` | ✅ | |
| F-11 AI fallback | `core/ai/index.ts` | ⚠️ | **Gap G3** |
| F-12 AI mức "vừa" | `core/ai/minimax.ts` | ⚠️ | **Gap G3** |
| F-13 Anonymous ID | `server/session.ts` (HMAC cookie) | ✅ | |
| F-14 Leaderboard tuần | `repo/leaderboard.ts` + `jobs/weekly-reset.ts` | ✅ | Cache 5 phút |
| F-15 Xem lại ván | `core/rules/replay()` | ✅ | **Miễn phí** nhờ P3 |
| F-16 Rewarded ads | `client/` + ad SDK | ✅ | Cần chốt network (Q2) |
| F-17 Trang luật chơi | `app/(marketing)/rules/page.tsx` (SSR) | ✅ | |
| F-18 Kết quả + đấu lại | `core/rules` + `ws` | ✅ | |
| F-19 Toggle luật | `core/rules/rulesets.ts` | ✅ | |
| F-20 Chống gian lận | `ws/rate-limit.ts` + validate | ⚠️ | **Gap G4** |
| F-21 Responsive | `client/board/Board.tsx` | ✅ | Canvas tự scale |
| F-22 Trang chủ ván dở | `app/page.tsx` + `repo/games.ts` | ✅ | |
| F-23 Chọn kích thước bàn | `rooms.board_size` | ✅ | |

### 2. NFR — target vs khả năng đáp ứng

| NFR | Target | Đáp ứng? | Ghi chú |
|---|---|---|---|
| **NFR-P1** FCP < 1,2s | 4G | ✅ | SSR + không ship board code cho marketing page |
| **NFR-P2** TTI < 2s | 4G | ⚠️ | **Gap G5** |
| **NFR-P3** PvP p95 < 200ms | — | ⚠️ | **Gap G3** — AI chặn event loop |
| **NFR-P4** Engine < 5ms @ 19×19 | — | ✅ | Hàm thuần, chỉ quét 4 hướng quanh nước vừa đặt |
| **NFR-P5** AI < 1s | — | ⚠️ | **Gap G3** |
| **NFR-P6** Bundle < 200KB gz | — | ⚠️ | **Gap G5** — ước 133KB, sát trần |
| **NFR-P7** Reconnect < 3s | — | ✅ | Exponential backoff 0,5s → 4s |
| **NFR-S1** Server-authority | — | ✅ | `client/` bị ESLint cấm import `core/rules` |
| **NFR-S2** Không PII | — | ✅ | Chỉ UUID + display_name tùy chọn |
| **NFR-S3** Rate limit | 20 phòng/h, 10 nước/5s | ⚠️ | **Gap G4** — per-process |
| **NFR-S4** HTTPS/HSTS | — | ✅ | Caddy tự động |
| **NFR-S5** Secret không ở client | — | ✅ | `.env` server-only |
| **NFR-S6** Xóa dữ liệu < 24h | — | ✅ | Endpoint xóa theo `player_id` |
| **NFR-A1..A6** Accessibility | WCAG 2.1 AA phần | ✅ | `role="grid"`, aria-live, keyboard nav |
| **NFR-O1..O5** Observability | — | ✅ | Pino + Sentry + cron `wcm-counter` |
| **NFR-C1..C5** Compliance | — | ✅ | Trang privacy + bảng `consents` |

### 3. Gap phát hiện — 5 mục, 1 mục nghiêm trọng

#### 🔴 G3 — AI chặn event loop (NGHIÊM TRỌNG)

**Vấn đề:** Node.js đơn luồng. Nếu AI chạy minimax trong process WS, mỗi lần AI suy nghĩ **toàn bộ socket message bị xếp hàng**.

Đã tính: AI mức "vừa" ≈ 800ms/nước. Ba ván AI chạy đồng thời → **2.400ms độ trễ cộng thêm** cho một nước PvP không liên quan.

**Vi phạm NFR-P3 (p95 < 200ms) và NFR-P5 (< 1s).**

**Cách sửa:** chạy AI trong `worker_threads` pool (size 2). Process WS chỉ gửi job và nhận kết quả.

```ts
// server/ws/ai-worker-pool.ts
import { Worker } from 'node:worker_threads';

const pool = Array.from({ length: 2 }, () => new Worker('./ai.worker.js'));

export function askAi(state: GameState): Promise<Move> {
  return new Promise((resolve) => {
    const w = pool.shift()!;
    w.once('message', (m) => { pool.push(w); resolve(m); });
    w.postMessage(state);
  });
}
```

**Ảnh hưởng:** +1 file, +2 thread. Không thêm container. **Bắt buộc phải làm** — không phải tối ưu hóa sớm.

#### 🟡 G1 — Hai process, một DB: state lệch

**Vấn đề:** `app` (Next.js) tạo phòng qua REST và ghi DB. `ws` giữ `LiveRoom` trong RAM. `app` không thấy được state RAM của `ws`.

Kịch bản lỗi: người dùng tạo phòng → nhận mã → bạn bè vào phòng → WS chưa biết phòng tồn tại → lỗi "phòng không tồn tại".

**Cách sửa:** **DB là nguồn sự thật cho phòng, RAM chỉ là cache.**

```
WS nhận "join room X"
  → LiveRoom trong RAM? dùng luôn
  → không có? đọc rooms + games từ DB, hydrate vào RAM, rồi mới phục vụ
```

Không được giả định RAM có sẵn. Quy tắc bắt buộc cho mọi handler.

#### 🟡 G2 — Timer F-08 mất khi restart

**Vấn đề:** timer 60s "đối thủ mất kết nối" sống trong RAM. Deploy/restart → mọi timer biến mất → ván treo vĩnh viễn.

**Cách sửa:** lưu `disconnected_at` vào DB. Khi WS khởi động, quét các ván `playing` có `disconnected_at` quá 60s và xử lý theo luật F-08.

#### 🟡 G4 — Rate limit chỉ đúng trong 1 process

**Vấn đề:** `ws/rate-limit.ts` đếm trong RAM. Có 2 process (app + ws) → giới hạn thực tế gấp đôi NFR-S3.

**Cách sửa:** chấp nhận ở v1 và ghi rõ. Rate limit **tạo phòng** đặt ở `app` (REST), rate limit **nước đi** đặt ở `ws`. Hai loại khác nhau, không cộng dồn sai. Không cần Redis.

#### 🟡 G5 — Bundle sát trần 200KB

**Ước tính:** Next.js baseline ~95KB + zod ~13KB + ws client ~10KB + board ~15KB = **~133KB gz**.

Còn 67KB headroom — nhưng chỉ nếu **trang marketing không ship board code**.

**Ràng buộc bắt buộc:** `app/(marketing)/*` không được import bất cứ thứ gì từ `client/board/`. Kiểm bằng `@next/bundle-analyzer` trong CI.

### 4. Dependency check

| Dependency | Vai trò | Failure mode | Mitigation |
|---|---|---|---|
| **VPS (Hetzner)** | Chạy toàn bộ | Down → sản phẩm chết hoàn toàn | `pg_dump` hằng ngày lên B2; snapshot trước mỗi deploy |
| **PostgreSQL** | Nguồn sự thật | Hỏng → mất toàn bộ ván | Backup 24h; WAL archiving nếu cần |
| **Caddy / Let's Encrypt** | TLS | Cert hết hạn → trình duyệt chặn | Caddy tự gia hạn; UptimeRobot cảnh báo cert |
| **Ad network** | Doanh thu | Từ chối duyệt → không có tiền | F-16 là P1, không chặn launch |
| **Sentry** | Error tracking | Hết quota → mù lỗi | Free 5k/tháng đủ v1; log file vẫn còn |

> **Single point of failure:** chỉ có **một VPS**. Đánh đổi có ý thức — HA cần ≥2 node, vượt ngân sách $10/tháng. Chấp nhận downtime ngắn, bù bằng backup + deploy nhanh.

### 5. Validation status: **PASS có điều kiện**

Không có mâu thuẫn kiến trúc nào cần quay lại Step 3–6. Nhưng **G3 (AI worker thread) là điều kiện bắt buộc** — phải làm ngay từ story đầu tiên liên quan tới AI.

---

## Risk Register

| # | Risk | Severity | Likelihood | Mitigation |
|---|---|---|---|---|
| **AR1** | **Một VPS = một điểm chết.** Kernel panic, nhà cung cấp sự cố, hoặc deploy hỏng → sản phẩm down hoàn toàn, không có failover | High | Medium | `pg_dump` hằng ngày lên B2; snapshot trước mỗi deploy; health check + rollback script; downtime mục tiêu < 15 phút |
| **AR2** | **AI worker thread pool cạn.** 3+ người chơi AI cùng lúc, pool chỉ có 2 thread → người thứ 3 chờ > 1s | Medium | High | Pool size = 2 + queue; nếu queue > 3 thì trả về nước đi heuristic nhanh (không minimax) thay vì bắt chờ |
| **AR3** | **Rate limit per-process** khiến giới hạn thực tế gấp đôi. Gian lận leaderboard dễ hơn PRD dự tính | Medium | Medium | Tách rate limit theo loại (REST ở app, move ở ws); thêm phát hiện pattern bất thường ở tầng DB |
| **AR4** | **HMAC secret lộ** → client tự sinh ID → chiếm leaderboard | High | Low | Secret chỉ trong `.env` quyền `600`; rotate được không cần downtime; cookie `httpOnly` nên không đọc được bằng JS |
| **AR5** | **Postgres trên cùng VPS tranh CPU với Node.** AI + WS + Postgres cùng 2 vCPU | Medium | Medium | Giới hạn `shared_buffers` = 256MB; AI giới hạn 2 worker; nếu CPU > 80% liên tục thì tách DB ra VPS riêng (+$5) |
| **AR6** | **Bundle vượt 200KB** khi thêm ad SDK + thư viện UI | Medium | Medium | Budget check trong CI (`@next/bundle-analyzer`); ad SDK load lazy sau khi ván bắt đầu |
| **AR7** | **`move_log` hỏng** → không replay được ván, mất lịch sử | High | Low | Cột `move_log` là append-only, không UPDATE; mọi thao tác qua `repo/games.ts`; test round-trip replay trong CI |

---

## Open Questions

| # | Câu hỏi | Ảnh hưởng | Cách validate | Deadline |
|---|---|---|---|---|
| **AQ1** | Node.js xử lý được bao nhiêu socket thật trên CX22 (2 vCPU/4GB)? Con số "50k socket/GB" là lý thuyết | Trần scale thật, có phải nâng VPS sớm không | Benchmark: `artillery` hoặc script `ws` mở 500 kết nối giả, đo RAM + latency | Trước launch |
| **AQ2** | Độ trễ RTT Hetzner Singapore → Việt Nam thực tế bao nhiêu? | NFR-P3 (p95 < 200ms) có đạt được không | Đo từ 3 thành phố VN (HN, ĐN, HCM) tới VPS test | Trước launch |
| **AQ3** | Ad network nào duyệt được cho nội dung có người dùng 15–17 tuổi? (Q2 trong PRD) | F-16, doanh thu | Đọc chính sách AdSense/AdMob; nộp đơn sớm | Trước code F-16 |
| **AQ4** | `move_log` dạng chuỗi có chịu được ván 19×19 dài 225 nước không? | Giới hạn kích thước, NFR-P4 | ✅ **ĐÃ TRẢ LỜI (story 1-6):** replay **361 nước** (bàn đầy, log 1.083 ký tự) mất **0,7–1,9 ms**. Không cần nén, không cần đổi định dạng. |
| **AQ5** | Next.js standalone + WS server cùng container có ổn định không, hay cần tách? | Độ phức tạp deploy | PoC: chạy cả hai trong 1 Dockerfile, test 24h | Tuần 1 |

---

## Tóm Tắt Kiến Trúc

### Quyết định cốt lõi trong 5 dòng

1. **Next.js 15 standalone + WebSocket tự host trên 1 VPS Hetzner CX22 (~$5/tháng)** — không dùng Vercel + Supabase Realtime vì đã tính: Supabase Realtime free tier chỉ chịu ~5.800 ván/tuần, còn PRD cần 15.000 (vượt 2,6×).
2. **`move_log` là chuỗi ký tự trong bảng `games`, không tạo bảng `moves`** — 37MB/tháng thay vì 413MB, và replay (F-15) miễn phí vì chỉ cần đọc chuỗi.
3. **Realtime tách đôi theo chế độ:** WebSocket cho PvP, polling 15s cho correspondence. Đây chính là lời giải cho Q5 — số socket đồng thời ở 10k MAU còn ~90–120, không cần nâng ngân sách.
4. **Anonymous ID = cookie `httpOnly` ký HMAC ở server** — không có auth system, không PII, và client không tự sinh ID được để gian lận leaderboard.
5. **AI chạy trong `worker_threads` pool (size 2)** — bắt buộc, không phải tối ưu sớm. Nếu chạy trên main thread, mỗi nước AI 800ms sẽ chặn toàn bộ socket, vi phạm NFR-P3.
6. **Biến thể luật mô hình hoá thành 2 trục độc lập** — `ruleset` (điều kiện thắng + nước cấm) × `opening` (giao thức khai cuộc). Swap2 là giao thức, không phải ruleset, nên không nhét chung một enum được. v1 ship VN + Free-style + Standard; Renju + Swap2 ở v1.1.

### Ràng buộc bất biến (không được vi phạm khi code)

| # | Ràng buộc | Thực thi bằng |
|---|---|---|
| **I1** | `client/` không được import `core/rules` | ESLint rule tự viết `inv/boundaries` (story 1-2) |
| **I2** | `core/` không được import bất cứ gì ngoài `shared/types` | ESLint rule `inv/boundaries` (story 1-2) |
| **I3** | Chỉ `server/repo/*` được chạy SQL | Code review + grep CI |
| **I4** | Mọi nước đi validate ở server trước khi broadcast | Không có đường tắt; test integration |
| **I5** | `app/(marketing)/*` không import `client/board/*` | Bundle analyzer trong CI |
| **I6** | `move_log` chỉ append, không UPDATE | Không có hàm update trong repo |

### Stack một dòng

`Next.js 15 (standalone) + TypeScript strict + PostgreSQL 16 + ws + Docker Compose + Caddy` trên Hetzner CX22, tổng **~$5/tháng**.

### Điều còn phải kiểm chứng trước khi code

Ba câu hỏi ảnh hưởng trực tiếp tới quyết định, cần PoC trong tuần 1:

| # | Kiểm chứng | Nếu sai thì |
|---|---|---|
| **AQ5** | Next.js standalone + WS cùng container có ổn định 24h? | Tách thành 2 container (+độ phức tạp) |
| **AQ1** | CX22 chịu được bao nhiêu socket thật? | Nâng VPS lên 8GB (+$4/tháng) |

> **AQ4 — ĐÃ TRẢ LỜI (story 1-6).** `move_log` chịu được ván 19×19 dài: replay
> **361 nước** (bàn đầy, log 1.083 ký tự) mất **0,7–1,9 ms**. Không cần nén,
> không cần đổi định dạng.

### Cảnh báo cuối

**Kiến trúc này đánh đổi HA lấy chi phí.** Một VPS nghĩa là một điểm chết. Ở mức 10.000 MAU điều này chấp nhận được; ở mức 50.000 thì không. Ghi rõ để sau này không ai ngạc nhiên.


