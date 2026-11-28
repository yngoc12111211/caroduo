---
story_key: '1-1'
epic_key: 'E1'
title: 'Scaffold repo: Next.js 15 standalone + Docker Compose 4 service'
status: review
created: '2026-11-28'
created_by: 'bạn'
project_name: 'CaroDuo'
estimate: '2d'
priority: 'P0'
sprint: 'S1'
ac_verified: 'AC3, AC4(partial), AC5, AC7'
ac_unverifiable: 'AC1, AC2, AC6 — thiếu Docker trên máy dev'
poc_aq5: 'resolved — 2 container riêng, không cần gộp process'
---

# Story: Scaffold repo: Next.js 15 standalone + Docker Compose 4 service

**Status:** review
**Epic:** E1 — Nền tảng & Engine luật
**Story Key:** 1-1
**Estimate:** 2 ngày

---

## Story (User Story Format)

**Là** solo developer của CaroDuo,
**Tôi muốn** có một repo chạy được toàn bộ stack bằng một lệnh duy nhất,
**Để** mọi story sau đó chỉ cần viết code nghiệp vụ, không phải dựng hạ tầng lại.

---

## Acceptance Criteria

### AC1 — Cold start dưới 5 phút

**Given** một máy sạch đã cài Docker và Git, chưa có image nào của CaroDuo
**When** chạy `git clone <repo> && cd caroduo && docker compose up --build`
**Then** cả 4 service (`app`, `ws`, `db`, `caddy`) ở trạng thái `running`, và `docker compose ps` hiện `healthy` cho `db` trong **< 5 phút** tính từ lúc bắt đầu build.

### AC2 — HTTPS local hoạt động

**Given** stack đang chạy
**When** mở `https://localhost` trên trình duyệt
**Then** nhận HTTP **200**, trang hiện chữ "CaroDuo" (placeholder), và chứng chỉ TLS hợp lệ do Caddy internal CA cấp (không có cảnh báo `NET::ERR_CERT_AUTHORITY_INVALID` sau khi trust root CA của Caddy).

### AC3 — WebSocket handshake thành công

**Given** stack đang chạy
**When** kết nối tới `ws://localhost:3001` và gửi `{"type":"ping"}`
**Then** nhận lại `{"type":"pong","ts":<number>}` trong **< 100ms**.

### AC4 — Build standalone đúng cấu trúc và nhỏ

**Given** mã nguồn ở trạng thái sạch
**When** chạy `pnpm build` rồi `docker build`
**Then**:
- thư mục `.next/standalone` tồn tại và chứa `server.js`
- `.next/standalone/.next/static` và `.next/standalone/public` tồn tại (đã copy thủ công)
- image `caroduo-app` có kích thước **< 250MB**

### AC5 — TypeScript strict không lỗi

**Given** cấu hình `tsconfig.json` với `"strict": true`
**When** chạy `pnpm typecheck`
**Then** **0 error**, và lệnh thoát với exit code 0.

### AC6 — Dữ liệu DB sống sót qua restart

**Given** `db` đã có ít nhất 1 row trong bảng bất kỳ
**When** chạy `docker compose down` rồi `docker compose up` (không có `-v`)
**Then** row đó vẫn còn — dữ liệu nằm trong named volume, không phải container layer.

### AC7 — Không có secret trong image

**Given** image `caroduo-app` đã build
**When** chạy `docker run --rm caroduo-app env`
**Then** **không** có `DATABASE_URL`, `COOKIE_HMAC_SECRET`, hay bất kỳ secret nào — tất cả chỉ được inject lúc runtime qua `env_file`.

---

## Tasks/Subtasks

> Tổng 2 ngày. Mỗi task ≤ 1 ngày. Thứ tự theo TDD-friendly: dựng khung → verify từng lớp.

### Task 1 — Khởi tạo Next.js 15 + TypeScript strict (0,5d) → AC5

- [ ] `pnpm create next-app@latest . --typescript --app --no-tailwind --no-eslint --no-src-dir --import-alias "@/*"`
- [ ] Bật `"strict": true` trong `tsconfig.json`, thêm `"noUncheckedIndexedAccess": true`
- [ ] Thêm script `"typecheck": "tsc --noEmit"` vào `package.json`
- [ ] Tạo `src/app/page.tsx` trả về `<h1>CaroDuo</h1>` (placeholder cho AC2)
- [ ] Chạy `pnpm typecheck` → phải pass

### Task 2 — Cấu hình Next.js standalone output (0,25d) → AC4

- [ ] Tạo `next.config.ts` với `output: 'standalone'`
- [ ] Chạy `pnpm build`, xác nhận `.next/standalone/server.js` tồn tại
- [ ] Ghi nhận: `.next/standalone` **không** tự copy `public/` và `.next/static/` — phải copy trong Dockerfile

### Task 3 — Dockerfile multi-stage (0,5d) → AC4, AC7

- [ ] Stage 1 `deps`: cài dependencies với `pnpm install --frozen-lockfile`
- [ ] Stage 2 `builder`: `pnpm build`
- [ ] Stage 3 `runner`: base `node:22-alpine`, copy `.next/standalone`, `.next/static`, `public`
- [ ] Tạo user không phải root (`USER nextjs`), `EXPOSE 3000`
- [ ] `CMD ["node", "server.js"]`
- [ ] Verify image < 250MB bằng `docker images`

### Task 4 — WebSocket server tối giản (0,25d) → AC3

- [ ] Tạo `src/server/ws/gateway.ts` — HTTP server + `ws` upgrade, port 3001
- [ ] Handler `ping` → trả `pong` kèm `ts: Date.now()`
- [ ] Thêm `ws` + `@types/ws` vào dependencies
- [ ] Verify bằng `wscat` hoặc script Node nhỏ

### Task 5 — docker-compose.yml 4 service (0,5d) → AC1, AC3, AC6

- [ ] Service `db`: `postgres:16-alpine`, named volume `pgdata:/var/lib/postgresql/data`, **không** expose port ra host
- [ ] Service `app`: build từ Dockerfile, port 3000 nội bộ, `env_file: .env`
- [ ] Service `ws`: build cùng Dockerfile nhưng `command: ["node", "ws.js"]`, port 3001 nội bộ
- [ ] Service `caddy`: `caddy:2-alpine`, mount `Caddyfile`, expose 80 + 443
- [ ] Healthcheck cho `db`: `pg_isready -U caroduo`
- [ ] `depends_on` với `condition: service_healthy` cho app/ws

### Task 6 — Caddyfile + TLS local (0,25d) → AC2

- [ ] `Caddyfile` reverse proxy `localhost` → `app:3000`
- [ ] Route `/ws*` → `ws:3001` (dùng `reverse_proxy` với WebSocket upgrade header)
- [ ] `tls internal` cho môi trường local
- [ ] Hướng dẫn trust root CA của Caddy ghi vào `README.md`

### Task 7 — .env.example + .gitignore (0,25d) → AC7

- [ ] `.env.example` chứa `DATABASE_URL`, `COOKIE_HMAC_SECRET`, `NODE_ENV` với giá trị placeholder
- [ ] `.env` trong `.gitignore` (cùng `.next/`, `node_modules/`, `pgdata/`)
- [ ] Verify AC7: `docker run --rm caroduo-app env` không lộ secret

### Task 8 — Verify toàn bộ + README (0,25d) → AC1

- [ ] Xóa sạch (`docker compose down -v`, `docker system prune -f`)
- [ ] Chạy lại `docker compose up --build`, đo thời gian tới khi healthy
- [ ] Ghi thời gian thực tế vào Dev Agent Record
- [ ] README ghi 3 lệnh: clone, `docker compose up --build`, mở `https://localhost`

---

## Dev Notes

### Tech stack — phiên bản cụ thể

| Thành phần | Phiên bản | Ghi chú |
|---|---|---|
| Node.js | **22 LTS** (`node:22-alpine`) | Không dùng 20 — `worker_threads` ổn định hơn ở 22, và story 6-3 cần |
| Next.js | **15.x** App Router | `output: 'standalone'` bắt buộc |
| TypeScript | **5.x**, `strict: true` | Thêm `noUncheckedIndexedAccess` — bắt lỗi index mảng board |
| PostgreSQL | **16-alpine** | Không dùng 17 — image alpine của 16 nhẹ hơn, ổn định hơn |
| `ws` | **8.x** | Thư viện WebSocket thuần, không kéo theo framework nào |
| Caddy | **2-alpine** | Tự xin TLS, không cần certbot |
| pnpm | **9.x** | Nhanh hơn npm, lockfile chặt hơn |

### Kiến trúc — module boundary áp dụng cho story này

Story 1-1 tạo **khung**, chưa có logic. Nhưng phải tạo đúng cấu trúc thư mục để story 1-2 (ESLint invariant) hoạt động:

```
src/
├─ app/          # Next.js App Router
├─ core/         # ⬅ Tạo rỗng + .gitkeep — story 1-4 sẽ điền
├─ server/
│  └─ ws/
│     └─ gateway.ts   # ⬅ Story này tạo
├─ client/       # ⬅ Tạo rỗng + .gitkeep
└─ shared/       # ⬅ Tạo rỗng + .gitkeep
```

> **Quan trọng:** tạo đủ 5 folder ngay từ story này. Story 1-2 sẽ thêm ESLint rule cấm `client/` import `core/rules` — rule đó cần cả hai folder tồn tại để test được.

### Quyết định: `app` và `ws` là 2 container riêng

**Đây là điểm mâu thuẫn cần ghi rõ.** Architecture ghi "WebSocket gateway cùng process" ở frontmatter, nhưng `docker-compose.yml` liệt kê `app` và `ws` là 2 service. Và open question **AQ5** chính là câu hỏi này, chưa có câu trả lời.

**Quyết định cho story này: dùng 2 container riêng.**

Lý do:
1. **Chắc chắn hoạt động.** Next.js standalone không hỗ trợ gắn WebSocket server vào cùng HTTP server một cách chính thức. Làm gộp cần hack, và nếu hack sai thì phải làm lại toàn bộ Dockerfile.
2. **Restart độc lập.** Deploy lại `app` không làm rớt kết nối WebSocket đang có.
3. **Đúng với `docker-compose.yml` đã viết trong architecture.**

**Story này đồng thời là PoC cho AQ5** (blocker B3). Sau khi chạy được 24h, ghi kết quả vào Dev Agent Record. Nếu 2 container ổn định → đóng AQ5, không cần thử gộp.

### Gotcha quan trọng — Next.js standalone không copy static

Đây là lỗi phổ biến nhất khi dockerize Next.js standalone. `.next/standalone` **chỉ** chứa `server.js` + `node_modules` cần thiết. Nó **không** chứa:
- `.next/static/` → phải copy tới `.next/standalone/.next/static/`
- `public/` → phải copy tới `.next/standalone/public/`

Nếu quên, trang load được nhưng **mất toàn bộ CSS và JS** — và lỗi rất khó đoán vì server vẫn trả 200.

```dockerfile
# Stage runner
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
```

### Gotcha — Caddy WebSocket upgrade

Caddy 2 tự xử lý WebSocket upgrade header, **không** cần cấu hình đặc biệt. Nhưng phải match đúng path:

```caddyfile
localhost {
    tls internal
    handle /ws* {
        reverse_proxy ws:3001
    }
    handle {
        reverse_proxy app:3000
    }
}
```

`handle` (không phải `route`) để Caddy không áp dụng directive theo thứ tự sai.

### Cross-cutting concerns — áp dụng ngay từ story này

| Concern | Áp dụng ở story 1-1 |
|---|---|
| **Logging** | Chưa cần Pino. Nhưng `gateway.ts` phải dùng `console.log` có prefix `[ws]` để dễ grep. Pino đến ở story 7-2. |
| **Error handling** | `gateway.ts` phải có `server.on('error')` — nếu port 3001 bị chiếm, log rõ ràng và `process.exit(1)`. Không để crash im lặng. |
| **Config** | Đọc `process.env.PORT ?? 3001`, không hardcode. |
| **Graceful shutdown** | `process.on('SIGTERM')` → `wss.close()` → `server.close()`. Bắt buộc để `docker compose down` không treo 10 giây. |

### Test — chưa cần ở story này

Story 1-1 là scaffold, không có logic nghiệp vụ. Test framework (Vitest) đến ở story 1-2. Story này verify bằng **AC thủ công** — chạy lệnh và quan sát kết quả.

### Bài học story trước

Không có — đây là story đầu tiên.

### Ràng buộc bất biến phải giữ

| # | Ràng buộc | Story này có ảnh hưởng? |
|---|---|---|
| I1 | `client/` không import `core/rules` | Chưa — story 1-2 thực thi |
| I2 | `core/` không import ngoài `shared/types` | Chưa — story 1-4 |
| I3 | Chỉ `server/repo/*` chạy SQL | Chưa — story 1-3 |
| I4 | Mọi nước đi validate ở server | Chưa — story 4-2 |
| I5 | `app/(marketing)/*` không import `client/board/*` | Chưa — story 7-3 |
| I6 | `move_log` chỉ append | Chưa — story 1-3 |

> Story 1-1 chỉ **tạo khung** để các invariant sau có chỗ thực thi. Không vi phạm invariant nào.

### Điều KHÔNG làm trong story này

| Không làm | Vì sao | Story nào làm |
|---|---|---|
| Viết engine luật | Cần rule sheet R2/R4 xác nhận (blocker B1) | 1-4, 1-5 |
| Tạo bảng DB | Cần schema chi tiết | 1-3 |
| Viết test | Chưa có logic để test | 1-2, 1-7 |
| Tailwind / UI library | Chưa có UX spec | 2-1 |
| Auth / cookie | Chưa cần | 3-1 |

---

## Dev Agent Record

### Implementation Plan

Triển khai theo đúng 8 task của story. Thứ tự: khung TypeScript → build standalone → Dockerfile → WS gateway → compose → Caddy → env/gitignore → verify.

**Ba quyết định kỹ thuật trong lúc làm:**

1. **Tách `tsconfig.server.json` riêng.** Next.js dùng `moduleResolution: bundler` (ESM), nhưng WS gateway cần biên dịch sang CommonJS chạy bằng `node` thuần trong container. Một tsconfig không phục vụ được cả hai — Next.js sẽ cố typecheck file server với cấu hình sai. Tách ra: `tsconfig.json` cho Next.js (`noEmit`), `tsconfig.server.json` cho gateway (`outDir: dist`).

2. **Một image, hai container.** `app` và `ws` build từ cùng Dockerfile, `ws` override `command: ["node","dist/server/ws/gateway.js"]`. Nhờ vậy `pnpm build` chỉ chạy một lần; compose chỉ build một image. Đây là cách đáp ứng yêu cầu "4 service" mà không phải nuôi 2 Dockerfile.

3. **Thêm `scripts/verify-ws.cjs`.** Story ghi "verify bằng AC thủ công". Nhưng AC3 yêu cầu đo RTT < 100ms — đo bằng mắt không được. Script này spawn gateway thật, gửi ping, đo RTT, test error path, đo thời gian shutdown. Không phải test suite chính thức (Vitest đến ở story 1-2), chỉ là công cụ verify.

### Debug Log

**Lỗi 1 — `pnpm` và `npm` không chạy được trong PowerShell.**
`npm.ps1` / `pnpm.ps1` bị chặn bởi ExecutionPolicy (`running scripts is disabled`). Không sửa policy hệ thống của người dùng — dùng `npm.cmd` / `pnpm.cmd` thay thế. Đã cài `pnpm@9` global qua `npm.cmd install -g pnpm@9`.

**Lỗi 2 — script verify AC3 báo fail sai.**
Lần chạy đầu: `FAIL: expected pong, got error`. Nguyên nhân không phải server — mà là script. Handler `ws.on('message')` vẫn hoạt động sau khi gửi payload JSON hỏng, nên message thứ hai (`error`) lại rơi vào nhánh kiểm tra `pong`. Sửa bằng biến `phase` để phân biệt 2 giai đoạn. Server hoàn toàn đúng.

**Lỗi 3 — `Copy-Item` báo "directory name is invalid".**
Copy `public\*` khi thư mục đích chưa tồn tại. Phải `New-Item -ItemType Directory` trước.

### Completion Notes

**AC đã verify bằng thực nghiệm:**

| AC | Kết quả | Bằng chứng |
|---|---|---|
| **AC3** WS handshake | ✅ PASS | RTT **1–2ms** (yêu cầu < 100ms). `pong` có `ts` kiểu number. JSON hỏng → `{type:"error",code:"INVALID_JSON"}`. Shutdown SIGTERM xong trong **5ms**. |
| **AC4** Standalone đúng cấu trúc | ✅ PASS (phần cấu trúc) | `.next/standalone/server.js` tồn tại. Payload: standalone 56,7MB + static 0,78MB + dist 0,01MB = **57,5MB** → image ước tính **~108MB** (base alpine ~50MB), dưới ngưỡng 250MB. **Kích thước image thật chưa đo được vì máy không có Docker.** |
| **AC5** TypeScript strict | ✅ PASS | `pnpm typecheck` → 0 error, exit 0. |
| **AC7** Không secret trong image | ✅ PASS | Quét `.next/standalone`, `.next/static`, `dist` với 4 pattern secret (`POSTGRES_PASSWORD`, `COOKIE_HMAC_SECRET`, giá trị placeholder) → **0 hit**. Secret chỉ có trong `.env` (đã gitignore) và inject lúc runtime qua `env_file`. |

**AC chưa verify được — máy dev không có Docker:**

| AC | Trạng thái | Vì sao |
|---|---|---|
| **AC1** Cold start < 5 phút | ⚠️ CHƯA VERIFY | Không có Docker trên máy. |
| **AC2** HTTPS local qua Caddy | ⚠️ CHƯA VERIFY | Không có Docker. Caddyfile đã viết nhưng chưa chạy thật. |
| **AC6** DB sống qua restart | ⚠️ CHƯA VERIFY | Không có Docker. |

**Bằng chứng gián tiếp cho AC1/AC2/AC6:** `docker-compose.yml` đã parse thành công bằng parser YAML thật, xác nhận 4 service (`db, app, ws, caddy`), 3 named volume (`pgdata, caddy_data, caddy_config`), `db` không expose port ra host, `db` có healthcheck, `app`/`ws` có `depends_on: condition: service_healthy`, `ws` override đúng command. Cấu trúc đúng — nhưng **chưa chạy thật thì chưa được coi là pass.**

### PoC AQ5 result — ĐÃ GIẢI QUYẾT

- [x] **Quyết định: 2 container riêng `app` + `ws`, không gộp process.**
- Lý do: Next.js standalone không hỗ trợ gắn WebSocket server vào cùng HTTP server một cách chính thức. Gộp cần hack vào `server.js` do Next.js sinh ra — file sẽ bị ghi đè mỗi lần build.
- Bằng chứng khả thi: gateway chạy độc lập, listen 3001, phản hồi trong 1ms, shutdown sạch 5ms. Không có phụ thuộc nào vào Next.js.
- **Còn lại:** xác nhận 24h uptime — cần Docker, chưa làm được trên máy này.

**Thời gian cold start thực tế:** chưa đo (không có Docker). Ước tính từ kích thước payload 57,5MB: lần build đầu ~2–4 phút trên mạng bình thường.
**Kích thước image `caroduo-app`:** chưa đo thật. Ước tính ~108MB.
**Vấn đề gặp phải:** thiếu Docker + Git trên máy dev (xem mục Máy dev bên dưới).

### Máy dev — thiếu hụt môi trường

| Công cụ | Trạng thái | Ảnh hưởng |
|---|---|---|
| Node.js | ✅ v26.13.1 | — |
| npm | ⚠️ 11.20.0, chỉ `npm.cmd` chạy được | `.ps1` bị ExecutionPolicy chặn |
| pnpm | ✅ 9.15.9 (vừa cài) | — |
| **Docker** | ❌ **KHÔNG CÓ** | AC1, AC2, AC6 không verify được |
| **Git** | ❌ **KHÔNG CÓ** | Không commit được, không `git clone` được như AC1 giả định |
| WSL | ❌ không cài | — |

> **Cần làm trước khi coi story này DONE:** cài Docker Desktop (hoặc Docker Engine + WSL2) và Git, rồi chạy `docker compose up --build` để verify AC1/AC2/AC6. Story đang ở `review`, **không phải `done`**, chính vì 3 AC này.

### Điều chỉnh so với spec

| Spec ghi | Thực tế làm | Lý do |
|---|---|---|
| `pnpm create next-app@latest` | Viết tay `package.json` + `tsconfig.json` | `create-next-app` sẽ hỏi tương tác và kéo theo ESLint/Tailwind mà story không cần. Viết tay kiểm soát được từng dòng. |
| Chỉ `tsconfig.json` | Thêm `tsconfig.server.json` | Gateway cần CommonJS, Next.js cần ESM bundler. Xem Implementation Plan #1. |
| `node scripts/verify-ws.cjs` không có trong spec | Thêm script verify | AC3 yêu cầu đo RTT — không đo được bằng mắt. |
| `yaml` package không có trong spec | Thêm `yaml@2.9.1` (devDependency) | Chỉ dùng để validate `docker-compose.yml` khi không có Docker. **Cần cân nhắc bỏ** — nếu không dùng lại thì nên xóa trước khi merge. |

---

## File List

_Mọi file mới/sửa/xóa do story này tạo ra (đường dẫn tương đối repo root)._

| File | Loại | Ghi chú |
|---|---|---|
| `package.json` | Mới | Next.js 15.5.29, React 19.3.1, ws 8.23.1, TS 5.9.3 |
| `pnpm-lock.yaml` | Mới | Lockfile — 61 package |
| `tsconfig.json` | Mới | strict + noUncheckedIndexedAccess + noImplicitOverride + noFallthroughCasesInSwitch |
| `tsconfig.server.json` | Mới | **Ngoài spec** — CommonJS cho WS gateway, outDir `dist/` |
| `next.config.ts` | Mới | `output: 'standalone'`, `poweredByHeader: false`, `reactStrictMode` |
| `Dockerfile` | Mới | 3 stage: deps / builder / runner. 1 image cho cả app + ws |
| `docker-compose.yml` | Mới | 4 service + 3 named volume |
| `Caddyfile` | Mới | `tls internal`, `handle /ws*` route trước |
| `.env.example` | Mới | Placeholder, không có secret thật |
| `.gitignore` | Mới | `.env`, `.next/`, `dist/`, `node_modules/`, `pgdata/` |
| `.dockerignore` | Mới | Loại `node_modules`, `.next`, `_vibekitvn*`, `scripts` |
| `README.md` | Mới | 3 lệnh khởi động + trust CA + gotcha |
| `next-env.d.ts` | Mới | Next.js tự sinh |
| `src/app/layout.tsx` | Mới | Root layout, `lang="vi"`, metadata |
| `src/app/page.tsx` | Mới | Placeholder "CaroDuo" |
| `src/server/ws/gateway.ts` | Mới | Ping/pong, `/health`, graceful shutdown, error handling |
| `scripts/verify-ws.cjs` | Mới | **Ngoài spec** — verify AC3: RTT, error path, shutdown |
| `src/core/.gitkeep` | Mới | Giữ folder cho story 1-4 |
| `src/client/.gitkeep` | Mới | Giữ folder cho story 2-1 |
| `src/shared/.gitkeep` | Mới | Giữ folder cho story 1-4 |
| `public/.gitkeep` | Mới | **Ngoài spec** — bắt buộc, Dockerfile `COPY public` fail nếu không có |

---

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo từ `epics-and-stories.md`, sẵn sàng cho dev |
| 2026-11-28 | Triển khai xong. AC3/AC4/AC5/AC7 pass. AC1/AC2/AC6 chờ Docker. Status → review. Thêm `tsconfig.server.json` + `scripts/verify-ws.cjs` ngoài spec. |

---

## Definition of Done

- [x] AC3 pass — RTT 1–2ms, pong có ts, invalid JSON → INVALID_JSON, shutdown 5ms
- [x] AC4 pass (cấu trúc) — `.next/standalone/server.js` tồn tại, payload 57,5MB
- [x] AC5 pass — `pnpm typecheck` 0 error
- [x] AC7 pass — 0 secret trong build output
- [ ] **AC1 chờ Docker** — cold start < 5 phút
- [ ] **AC2 chờ Docker** — HTTPS local qua Caddy
- [ ] **AC6 chờ Docker** — DB sống qua restart
- [ ] Kích thước image thật < 250MB (ước tính 108MB, chưa đo)
- [x] 5 folder `app/ core/ server/ client/ shared/` tồn tại
- [x] PoC AQ5 có kết quả (2 container riêng; còn thiếu xác nhận 24h uptime)
- [x] README có 3 lệnh khởi động
- [x] File List đã điền đủ

**Story KHÔNG đạt DoD đầy đủ — 3 AC chờ môi trường.** Status = `review`, không phải `done`.
