---
story_key: '7-6'
epic_key: 'E7'
title: 'Deploy production: Docker trên VPS, Caddy TLS, backup cron, UptimeRobot'
status: review
created: '2026-11-29'
priority: 'P0'
sprint: 'S7'
depends_on: ['1-1', '7-2', '7-3']
blocks: []
ac_verified: '6/7'
test_count: 51
---

# Story: Deploy production

**Status:** review

## Yêu cầu (Epic AC + NFR)

- HTTPS hoạt động thật trên domain (NFR-S4).
- Backup chạy hằng ngày, có restore được (NFR-O5, NFR-S6).
- Alert khi service down (NFR-O1).
- NFR-P6: bundle/asset không phình; NFR-C: compliance cơ bản (security headers).

## Quyết định

### D1 — `Caddyfile` prod dùng biến môi trường, KHÔNG `tls internal`

File `Caddyfile` hiện tại là **dev** (`localhost`, `tls internal`). Prod phải có
site address lấy từ `{$DOMAIN}` để cùng một file chạy được ở mọi domain mà
không phải sửa + commit. `tls internal` ở prod = trình duyệt cảnh báo ⇒ không
được phép tồn tại. Tách thành `Caddyfile.prod`, mount theo `COMPOSE_FILE`/profile.

### D2 — Security headers tại Caddy, không trong Next

Caddy là chỗ duy nhất thấy mọi response (kể cả 502 khi app chết). Đặt
`Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`,
`X-Frame-Options` ở đây. Không dùng CSP nghiêm vì Next cần inline script cho
hydration — CSP sai làm app trắng, và chưa có nonce pipeline ở v1.

### D3 — `GET /health` cho app; WS đã có

`src/app/health/route.ts`: 200 `{status:'ok', db:'ok'|'skipped'}` khi DB trả lời;
**503** khi `DATABASE_URL` có mà query lỗi. Không trả version/commit/hostname
(không lộ hạ tầng). Route này là thứ UptimeRobot gọi — nó phải kiểm DB, vì app
sống mà DB chết thì người chơi vẫn không chơi được.

### D4 — Backup: script host-side, cron, có retention + verify

`scripts/backup.sh`:
- `pg_dump --format=custom` qua `docker compose exec -T db` ⇒ không cần cài
  `pg_dump` trên host, không lộ mật khẩu ra command line (dùng env trong container).
- Ghi ra `backups/caroduo-YYYYMMDD-HHmm.dump`, `chmod 600`.
- Giữ 14 bản gần nhất (xoá cũ hơn) — VPS 40GB, một dump ~vài MB.
- `pg_restore --list` để xác nhận file không hỏng TRƯỚC khi coi là thành công.
  Backup không verify = backup giả.
- `set -euo pipefail` + trap log lỗi.

`scripts/restore.sh <file>`: restore vào DB, in cảnh báo rõ ràng.

### D5 — `scripts/health-check.mjs`: một lệnh kiểm cả 3 tầng

Kiểm `https://$DOMAIN/health`, `/metrics` (có `caroduo_wcm_week`), và WS
`/health` qua `wss`/`https` của ws host nếu tách. Exit 1 nếu bất kỳ tầng nào
fail ⇒ dùng được cho UptimeRobot keyword check hoặc cron cảnh báo. Không cần
dependency (dùng `fetch` có sẵn).

### D6 — Runbook `docs/deploy.md`

Các bước không thể đoán lại sau 3 tháng: tạo VPS, DNS, `.env`, migrate, backup
cron, restore drill, rollback, kiểm tra sau deploy. Ghi cả **lệnh kiểm chứng**
cho từng bước, không chỉ "làm X".

## Acceptance Criteria

- AC1: `Caddyfile.prod` dùng `{$DOMAIN}`, KHÔNG có `tls internal`, có HSTS +
  3 header bảo mật, route `/ws*` trước `handle`, `encode zstd gzip`.
- AC2: `/health` trả 200 + `db:'ok'` khi DB sống, 503 khi DB lỗi; không lộ
  version/hostname/UUID.
- AC3: `backup.sh` có `set -euo pipefail`, `pg_dump --format=custom`, retention
  14, `pg_restore --list` verify, `chmod 600`; `restore.sh` tồn tại và cảnh báo.
- AC4: `health-check.mjs` kiểm ≥3 endpoint, exit code 1 khi fail; test bằng
  server giả.
- AC5: `docs/deploy.md` có đủ 8 mục (VPS, DNS, env, migrate, compose up, backup
  cron, restore drill, rollback) và mỗi mục có lệnh kiểm chứng.
- AC6: verify + build exit 0; `/health` xuất hiện trong build output.
- **AC7 (ENV1 — chờ):** HTTPS thật trên VPS, backup chạy đêm đầu tiên, alert
  bắn khi kill container. Cần Docker + VPS + domain.

## Tasks

- [x] Task 1 — `/health` route + repo `dbHealthy` + test (AC2).
- [x] Task 2 — `Caddyfile.prod` + compose healthcheck cho app + test cấu hình (AC1).
- [x] Task 3 — `backup.sh` / `restore.sh` / `health-check.mjs` + test (AC3/AC4).
- [x] Task 4 — `docs/deploy.md` + `.env.production.example` + verify (AC5/AC6).

## Dev Agent Record

**Ngày:** 2026-11-29

### Kết quả

- **AC1 — PASS (静态).** `Caddyfile.prod`: site address `{$DOMAIN}`, KHÔNG
  `tls internal` (chỉ file dev có), HSTS 1 năm (không `preload`), 4 security
  header + `-Server`, chặn `*.dump`/`*.sql`/file ẩn, `handle /ws*` trước
  fallback. Test bỏ comment trước khi so khớp — phần comment giải thích có
  nhắc tới hai chuỗi đó.
- **AC2 — PASS.** `src/server/repo/health.ts` (`dbHealthy`: `SELECT 1`, catch ⇒
  `error`, không throw) + `src/app/health/route.ts`: DB sống ⇒ 200 `db:ok`,
  DB lỗi ⇒ **503** `db:error`, chưa cấu hình `DATABASE_URL` ⇒ 200 `db:skipped`
  (app tĩnh vẫn phục vụ — đúng ENV1). `cache-control: no-store`, không lộ
  version/hostname/connection string. Smoke `next start`: `200 {"status":"ok",
  "db":"skipped"}`. Build: `ƒ /health`.
- **AC3 — PASS.** `scripts/backup.sh`: `set -euo pipefail`, `pg_dump
  --format=custom` qua `docker compose exec -T db`, `chmod 600/700`, kiểm file
  `< 1024 bytes`, `pg_restore --list` verify **trước** retention 14,
  `if/fi` cân bằng + LF (không có bash trên Windows nên test tĩnh; `bash -n`
  sẽ chạy trên VPS). `scripts/restore.sh`: bắt gõ `restore`, verify trước khi
  `stop app ws`, restart + `SELECT count(*) FROM players`.
- **AC4 — PASS.** `scripts/health-check.mjs`: 4 tầng (`/health`, `/rules`
  keyword `Luật caro`, `/metrics` keyword `caroduo_wcm_week`, `/robots.txt`
  keyword `Sitemap:`), exit 0/1/2 đúng, không dependency. Test chạy CLI bằng
  HTTP server thật.
- **AC5 — PASS.** `docs/deploy.md`: 9 mục 0..8, mỗi mục có **lệnh kiểm
  chứng**; có `dig +short` (DNS trước compose), `randomBytes(32)`,
  `grep -c 'THAY_BANG' .env`, diễn tập restore ngay, checklist sau deploy.
- **AC6 — PASS.** `pnpm verify`: **81 file / 1077 test**, coverage
  `100/100/100/100`. `pnpm build`: exit 0, `ƒ /health`, `○ /rules`.
- **AC7 — CHỜ ENV1.** HTTPS thật, backup đêm đầu, alert khi kill container —
  cần Docker + VPS + domain.

### Hai lỗi thú vị phát hiện khi test

1. **`health-check.mjs` CLI không chạy trên Windows.** Detect "gọi trực tiếp"
   bằng `file://${argv[1].replace(/\\/g,'/')}` tạo ra `file://C:/...` (thiếu
   dấu `/` so với `file:///C:/...`). Đổi sang `pathToFileURL(argv[1]).href`.
2. **Deadlock trong test CLI.** Dùng `execFileSync` để chạy CLI chặn event loop
   của worker vitest ⇒ HTTP server test không trả lời ⇒ CLI báo 4/4 HỎNG dù
   server vẫn sống. Đổi sang `execFile` async + đợi sự kiện `close`.

### Ghi chú cho người deploy

- Prod dùng **overlay** `docker-compose.prod.yml` chứ không phải file thay thế:
  base vẫn là một nguồn sự thật, prod chỉ extra healthcheck + mount
  `Caddyfile.prod` + `DOMAIN` bắt buộc.
- `COOKIE_HMAC_SECRET` đổi = mọi anonymous ID cũ vô hiệu. Điền lần đầu cho đúng.
- Chưa có Docker/Git/domain trên máy này ⇒ mọi thay đổi 7-6 là filesystem edits,
  chưa có commit/snapshot (ENV2). Story ở `review` chứ không `done`.

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/app/health/route.ts` | Mới | 200/503 + db status |
| `src/server/repo/health.ts` | Mới | `dbHealthy` (`SELECT 1`, catch ⇒ error) |
| `Caddyfile.prod` | Mới | `{$DOMAIN}` + 4 security headers, KHÔNG `tls internal` |
| `docker-compose.prod.yml` | Mới | overlay: healthcheck app, mount Caddyfile.prod, DOMAIN bắt buộc |
| `scripts/backup.sh` | Mới | dump + retention 14 + pg_restore verify |
| `scripts/restore.sh` | Mới | restore có xác nhận + verify |
| `scripts/health-check.mjs` | Mới | kiểm 4 tầng, exit 0/1/2 |
| `scripts/health-check.d.mts` | Mới | kiểu TS cho test |
| `docs/deploy.md` | Mới | runbook 9 mục 0..8, mỗi mục có lệnh kiểm chứng |
| `.env.production.example` | Mới | biến prod (placeholder, không secret thật) |
| `tests/unit/health-route.test.ts` | Mới | AC2 — 7 test |
| `tests/unit/deploy-config.test.ts` | Mới | AC1 — 15 test |
| `tests/unit/backup-scripts.test.ts` | Mới | AC3/AC5 — 18 test |
| `tests/unit/health-check.test.ts` | Mới | AC4 — 11 test |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-29 | Story tạo. Chốt D1–D6: prod Caddy dùng `{$DOMAIN}` không `tls internal`, security headers ở Caddy, `/health` kiểm DB, backup host-side có verify + retention 14, health-check 3 tầng, runbook có lệnh kiểm chứng. |
| 2026-11-29 | Triển khai xong. 51 test mới (1077 tổng). Verify 81 file/1077 test coverage 100/100/100/100, build exit 0 (`ƒ /health`). AC7 chờ Docker/VPS/domain (ENV1) nên status `review`, không `done`. |
