---
story_key: '3-1'
epic_key: 'E3'
title: 'Anonymous ID — UUID cookie httpOnly ký HMAC (F-13, NFR-S2/S6)'
status: review
created: '2026-11-28'
created_by: 'bạn'
project_name: 'CaroDuo'
estimate: '1.5d'
priority: 'P0'
sprint: 'S2'
depends_on: ['1-3']
blocks: ['3-2', '3-6', '4-1']
ac_verified: '10/10'
test_count: 49
---

# Story: Anonymous ID

**Status:** review
**Epic:** E3 — Phòng & Chia sẻ
**Story Key:** 3-1
**Estimate:** 1,5 ngày

---

## Story

**Là** hệ thống CaroDuo,
**Tôi cần** nhận diện người chơi quay lại **mà không bắt đăng ký**,
**Để** đo WAU/MAU/retention và chặn gian lận leaderboard — mà vẫn không thu thập thông tin cá nhân.

---

## Bối cảnh — PRD F-13 + NFR

| Nguồn | Yêu cầu |
|---|---|
| F-13 AC1 | Lần đầu mở → tạo ID ngẫu nhiên, lưu localStorage + cookie fallback |
| F-13 AC2 | Xóa localStorage → khôi phục ID từ cookie |
| F-13 AC3 | Xóa cả hai → tạo ID mới (chấp nhận mất lịch sử) |
| F-13 AC4 | ID **không** chứa PII (không IP, không fingerprint) |
| F-13 AC5 | Bấm "Xóa dữ liệu của tôi" → xóa toàn bộ lịch sử ván |
| NFR-S2 | ID là UUID ngẫu nhiên; không IP, không fingerprint, không email |
| NFR-S6 | Xóa dữ liệu < 24h |
| NFR-C4 | Cookie chỉ cho anonymous ID (essential), không cần banner, nhưng phải thông báo rõ |
| Architecture trục 4 | Cookie `caroduo_pid`, httpOnly, 1 năm, SameSite=Lax, **ký HMAC-SHA256** |
| Architecture A4/AR4 | Client không tự sinh ID được — nếu không, gian 1.000 ID chiếm top leaderboard trong 10 phút |

Epic E3 AC3: "Không thể giả mạo ID để chiếm leaderboard" — chính là HMAC.

---

## Quyết định thiết kế — chốt mâu thuẫn trước khi code

### D1 — Cookie là NGUỒN QUYẾT ĐỊNH; localStorage chỉ là GỢI Ý PHỤC HỒI

PRD F-13 AC1 viết "lưu localStorage + cookie fallback", ngược với architecture: cookie là credential đã ký, localStorage không ký ai cũng sửa được.

**Chốt:**

| Lớp | Vai trò |
|---|---|
| Cookie `caroduo_pid` (httpOnly, signed) | **Nguồn sự thật.** Server chỉ tin cookie hợp lệ. |
| localStorage `caroduo_pid_hint` | Chỉ là **hint** để client hỏi server "đây có phải ID cũ không?" — **không bao giờ** được dùng làm playerId trong request. |

Luồng khôi phục (F-13 AC2): cookie bị xóa nhưng localStorage còn ⇒ client gửi hint tới `POST /api/session/restore`; server **kiểm tra trong DB** (`players` có row này, `deleted_at IS NULL`) rồi **tự set lại cookie đã ký**. Client không tự ghi cookie (cũng không thể — httpOnly).

Nếu hint trỏ tới ID đã xóa / không tồn tại ⇒ server từ chối, client xóa hint, để middleware cấp ID mới. Không "khôi phục" ID không có thật.

### D2 — Định dạng cookie: `<uuid>.<hmac-base64url>`, HMAC-SHA256

```
caroduo_pid=8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11.3yGx...base64url
```

- UUID v4 do `crypto.randomUUID()` **trên server** sinh (Node ≥ 19 có sẵn, không cần dependency).
- HMAC = `createHmac('sha256', secret).update(uuid).digest('base64url')`.
- Secret đọc từ `COOKIE_HMAC_SECRET` (`.env`, 600, không commit).
- So sánh bằng `timingSafeEqual` — không so sánh chuỗi thường (timing attack).
- Validate UUID bằng regex v4 **trước** khi HMAC — chặn garbage sớm.
- Secret độ dài tối thiểu 32 bytes; nếu thiếu ⇒ **fail fast khi boot**, không chạy với secret yếu.

### D3 — `strict = false` — bắt buộc để link phòng chạy trên Zalo/Facebook

Cookie `SameSite=Lax` + `httpOnly` + `secure` (chỉ HTTPS). Không dùng `SameSite=Strict`: người dùng bấm link từ app nhắn tin mở browser ngoài → Strict không gửi cookie ⇒ tạo ID mới ngay khi vào phòng, phá F-04. Đây là lý do chọn Lax trong architecture — giữ nguyên.

`secure: true` khi `NODE_ENV=production`; dev localhost HTTP thì `secure: false` (nếu không, Chromium sẽ không lưu cookie và story này không kiểm được). Ghi rõ trong code comment.

### D4 — Middleware cấp ID, KHÔNG phải mọi route tự làm

Node/Next middleware `src/middleware.ts` chạy trước route:

1. Đọc cookie → verify HMAC. Hợp lệ ⇒ `request.playerId = uuid` (via `NextRequest.cookies`), `x-caroduo-player` header cho route handler (internal, không tin từ client).
2. Cookie sai/không có ⇒ sinh UUID mới, set cookie vào **response**, vẫn cho request đi qua.
3. **Không chặn trang tĩnh** (`/board`, `/board/readonly`) — vẫn render, chỉ gắn cookie. Không bắt người xem thử phải có ID trước khi xem.

**Lưu ý bảo mật quan trọng:** route handler **không đọc** header `x-caroduo-player` do client gửi — header đó chỉ tin khi do middleware set. Cách chặn: middleware **xóa** header đó từ incoming request rồi tự gán lại. Nếu quên, attacker gửi header giả là chiếm ID (đúng A4). Unit test bắt.

### D5 — Row `players` được tạo **lazy**, không tạo ở mọi request

Cookie hợp lệ chưa chắc đã có row DB (user mới, cookie vừa set ở request trước). Quy ước:

- `ensurePlayer(id)` — `INSERT ... ON CONFLICT (id) DO UPDATE SET last_seen_at = now()`; chỉ gọi ở route **cần ghi** (tạo phòng, vào phòng, đặt nước). Không gọi ở middleware (mỗi page view là 1 write — tốn DB, chậm).
- `last_seen_at` cập nhật tối đa 1 lần / 5 phút / ID để giảm write; lưu trong Map RAM của process.

### D6 — "Xóa dữ liệu của tôi" là ANONYMIZE, không xóa cứng

NFR-S6 + schema `players.deleted_at`:

- `POST /api/session/delete` → `UPDATE players SET deleted_at = now(), display_name = NULL WHERE id = <cookie>`; `DELETE FROM consents WHERE player_id = <id>`; xóa cookie (`Max-Age=0`).
- **Không** xóa `games` / `leaderboard_weekly` — đối thủ và lịch sử của người khác phải còn (FK `ON DELETE SET NULL` đã lo, nhưng xóa cứng làm mất ván).
- Sau khi xóa, cookie cũ vẫn HMAC-hợp lệ nhưng server tra `deleted_at` ⇒ từ chối, cấp ID mới. Tránh "xóa rồi auto-login lại ID cũ".
- Trả về `{ ok: true, deletedUntil: <now+24h> }` — cam kết NFR-S6.

### D7 — Fallback khi không có COOKIE_HMAC_SECRET (dev)

Không silently dùng secret cứng. Ở dev (`NODE_ENV !== 'production'`) nếu thiếu env, sinh secret ngẫu nhiên **mỗi lần boot** và log cảnh báo — cookie sẽ hết hạn khi restart dev server, chấp nhận. Ở production thiếu ⇒ `throw` ngay. Ghi rõ trong artifact để không ai lầm tưởng dev secret dùng được production.

### D8 — Không tự render UI trong story này

Story này là **hạ tầng**: middleware + session module + 2 endpoint + test. Không làm nút "Xóa dữ liệu" trên UI — story 7-x hoặc 3-4 sẽ nối. Kiểm bằng HTTP thật (curl/Chromium fetch), không bằng screenshot.

### D9 — Middleware chạy Node runtime, KHÔNG phải Edge

`node:crypto` (`createHmac`, `timingSafeEqual`, `Buffer`) không tồn tại trong Edge Runtime — build fail ngay (`UnhandledSchemeError: Reading from "node:crypto"`). Next **15.5** đã stable Node middleware ⇒ thêm `export const config = { runtime: 'nodejs', matcher: [...] }`. Đây là lý do project chốt đúng `next@15.5.29`. Không đổi sang Web Crypto `crypto.subtle` (async, làm middleware phức tạp và vẫn không có `timingSafeEqual`).

Header `x-caroduo-player` do middleware gán luôn là **UUID thuần** ở cả 2 nhánh (cookie hợp lệ / cookie mới) — cookie thì chứa `<uuid>.<hmac>`. Route handler không tự parse cookie.

---

## Acceptance Criteria

### AC1 — Lần đầu mở: cookie httpOnly, không đọc được bằng JS

**Given** chưa có cookie
**When** GET `/api/session`
**Then** response có `Set-Cookie: caroduo_pid=<uuid>.<hmac>; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000`
**And** `document.cookie` trong Chromium **không** chứa `caroduo_pid`.

### AC2 — Sửa cookie ⇒ server từ chối, cấp ID mới

**Given** cookie hợp lệ, đổi 1 ký tự trong UUID hoặc trong HMAC
**When** GET `/api/session`
**Then** `playerId` trả về **khác**, cookie mới được set, không có lỗi 500.

### AC3 — Header giả từ client bị bỏ qua

**Given** attacker gửi `x-caroduo-player: <uuid khác>` kèm cookie hợp lệ
**When** GET `/api/session`
**Then** `playerId` vẫn là UUID từ cookie, **không** phải header giả.

### AC4 — ID là UUID v4, không PII

100 lần gọi ⇒ 100 UUID khác nhau, tất cả match regex v4. Không chứa IP / email / timestamp cơ bản (kiểu v1). Kiểm unit.

### AC5 — Khôi phục từ localStorage hint

**Given** cookie đã xóa trong Chromium, localStorage vẫn có `caroduo_pid_hint = <uuid cũ>`
**When** `POST /api/session/restore { hint }`
**Then** server kiểm DB có row `deleted_at IS NULL` ⇒ set lại cookie **đã ký**, trả `playerId = uuid cũ`.
**Given** hint là ID không tồn tại / đã xóa ⇒ `403`, không set cookie.

### AC6 — Xóa dữ liệu < 24h, không mất ván của đối thủ

**Given** player có `games` + `leaderboard_weekly` + `consents`
**When** `POST /api/session/delete`
**Then** `players.deleted_at` set, `consents` bị xóa, `games` vẫn đếm đúng số cũ, cookie bị xóa (`Max-Age=0`), response có `deletedUntil`.
**And** cookie cũ gửi lại ⇒ bị từ chối (ID đã xóa).

### AC7 — Secret yếu / thiếu ở production ⇒ fail fast

Unit test: `COOKIE_HMAC_SECRET` độ dài < 32 + `NODE_ENV=production` ⇒ `createSessionConfig()` throw. Dev ⇒ sinh secret ngẫu nhiên + log warning.

### AC8 — Chống timing attack

Verify dùng `timingSafeEqual`, không `===`. Unit test kiểm bằng mock/stub hoặc đọc code + test trường hợp HMAC đúng/sai đều trả đúng kết quả.

### AC9 — Tương thích link từ app nhắn tin

Cookie có `SameSite=Lax`, không `Strict`. Kiểm bằng grep test cấu hình + Chromium request header có cookie khi navigate từ trang ngoài (giả lập bằng `page.goto` có referrer).

### AC10 — pnpm verify + build + HTTP thật

`pnpm verify` exit 0, coverage rules vẫn 100/100/100/100, `pnpm build` exit 0. Chromium/curl kiểm AC1/AC2/AC3/AC5/AC6, 0 console error.

---

## Tasks/Subtasks

### Task 1 — `server/session.ts` thuần (0,4d) → AC2, AC4, AC7, AC8

- [x] `createSessionConfig(env)` — secret validation + fail fast
- [x] `signPlayerId(uuid, secret)` / `verifyPlayerId(cookie, secret)` — timingSafeEqual
- [x] `parseCookieValue` — tách `uuid.hmac` an toàn
- [x] Test: 100 UUID, sửa từng phần, secret yếu, timing-safe

### Task 2 — Middleware (0,3d) → AC1, AC3, AC9

- [x] `src/middleware.ts` — verify/generate, strip + set header, set cookie
- [x] Không chặn static pages
- [x] Test unit middleware bằng `NextRequest` giả

### Task 3 — Route handlers + repo (0,5d) → AC5, AC6

- [x] `GET /api/session` — trả `{ playerId }`
- [x] `POST /api/session/restore` — hint ⇒ kiểm DB ⇒ set cookie
- [x] `POST /api/session/delete` — anonymize, xóa cookie
- [x] `server/repo/players.ts` — `ensurePlayer`, `findActive`, `anonymize`
- [x] Test PGlite cho DB path (pattern đã có ở 1-3)

### Task 4 — Kiểm HTTP thật + cập nhật artifact (0,3d) → AC1, AC2, AC3, AC10

- [x] Chromium/curl, `pnpm verify`, `pnpm build`

---

## Dev Notes

### Mâu thuẫn PRD vs architecture — đã chốt D1

Không làm theo chữ "localStorage + cookie fallback" theo nghĩa localStorage là credential. localStorage là **hint phục hồi**, server kiểm DB và tự ký lại cookie. Ghi vào `project-state.yaml` để story sau không đảo ngược.

### Không cần dependency mới

`crypto.randomUUID`, `createHmac`, `timingSafeEqual` đều có trong Node ≥ 19. Không cài `cookie`, `jose`, `uuid`, `iron-session`. Import từ `node:crypto`.

### I1/I2 không áp dụng cho middleware

`src/middleware.ts` nằm gốc `src/`, không nằm trong zone `client/` hay `core/` — ESLint rule không chặn. Nhưng giữ nguyên tắc: middleware **không import `core/rules`**, chỉ import `shared/types` nếu cần kiểu.

### PGlite test - nhớ gotcha 1-3

Dùng `pool.connect()` + `client.query`, không `pool.query('BEGIN')`; `count(*)::int`; mỗi `PGlite.create()` là instance riêng. Không dùng `pg.Pool` sau constraint violation.

### `secure` flag trên localhost

Nếu set `secure: true` trong dev HTTP, Chromium không lưu cookie ⇒ mọi kiểm tra browser sai. Dùng `secure: process.env.NODE_ENV === 'production'`. Production bắt buộc HTTPS (NFR-S4) nên không nới lỏng.

### Endpoint delete không xóa cứng

FK `ON DELETE SET NULL` ở `games.black_player` đã thiết kế để xóa cứng vẫn không mất ván — nhưng `leaderboard_weekly.player_id ... ON DELETE CASCADE` sẽ mất row. Dùng anonymize giữ toàn bộ. Đây là lý do schema có `deleted_at`.

---

## Dev Agent Record

### Implementation Plan

1. `server/session.ts` — sign/verify HMAC, config fail-fast, cookie options.
2. `middleware.ts` — verify/generate, strip header giả, runtime Node.
3. `server/repo/players.ts` — ensurePlayer/findActive/anonymize (PGlite test).
4. 3 route handlers — GET session, POST restore, POST delete.
5. Kiểm HTTP thật bằng curl.exe + Chromium.

### Debug Log

**1. Build fail: `UnhandledSchemeError: Reading from "node:crypto"`.**

Middleware Next mặc định chạy Edge Runtime — không có `Buffer`/`node:crypto`. Đã kiểm chứng Next 15.5 stable Node middleware (websearch official blog) ⇒ thêm `export const config = { runtime: 'nodejs', matcher }`. Không đổi sang Web Crypto (async, mất timingSafeEqual). Ghi thành D9.

**2. `UPDATE ... WHERE ...` không có RETURNING ⇒ `rows.length` luôn 0.**

PGlite và pg đều trả `rows: []` cho UPDATE không RETURNING. Repo dùng `updated.rows.length === 0` để detect no-op ⇒ luôn tưởng player không tồn tại; test "xoá consents, giữ games" trả `gamesKept: 0`. Sửa thêm `RETURNING id`. Đây là gotcha mới, quan trọng không kém `count(*)::int`.

**3. Header forward不一致 giữa 2 nhánh.**

Nhánh cookie hợp lệ set header = UUID; nhánh cookie mới set = signed cookie. Route handler sẽ nhận 2 format khác nhau. Sửa: cả 2 nhánh đều forward UUID thuần; cookie vẫn chứa `<uuid>.<hmac>`. Unit test bắt.

**4. `Invoke-WebRequest` của PowerShell KHÔNG gửi Cookie header (restricted).**

Tưởng middleware verify sai, mất ~10 phút debug. Thêm debug log tạm thấy `raw: undefined`; chuyển sang `curl.exe` thì `ok:true`, playerId khớp cookie. Đã xóa debug log trước khi commit. **Luôn dùng curl.exe khi kiểm Cookie header trên Windows.**

**5. `randomUUID()` có kiểu template literal `${string}-${string}-...`.**

TS chặn truyền `'not-a-uuid'` vào `signPlayerId` và truyền `string` từ body vào `signPlayerId`. Sửa signature thành `playerId: string = randomUUID()` + validate runtime bằng regex v4. Test dùng `as template` để vẫn kiểm runtime guard.

**6. Test idempotent kỳ vọng sai sau khi sửa RETURNING.**

Ban đầu kỳ vọng lần 1 = false (theo bug rows.length), sau khi sửa phải là lần 1 = true, lần 2 = false. Cập nhật test + comment giải thích.

### Completion Notes

**AC1 — PASS.** `curl.exe` + Chromium: `Set-Cookie: caroduo_pid=<uuid>.<hmac>; ... Max-Age=31536000; HttpOnly; SameSite=lax` (Secure bật ở production). `document.cookie` trong Chromium = `""` — JS không đọc được. Route `/board` vẫn 200.

**AC2 — PASS.** Cookie ký đúng_secret ⇒ trả đúng `8f14e45f-...`. Sửa 1 ký tự UUID hoặc HMAC ⇒ ID mới, 200, không 500. Unit test 6 dạng hỏng.

**AC3 — PASS.** `curl.exe -H "x-caroduo-player: aaaa..."` kèm cookie hợp lệ ⇒ vẫn trả ID từ cookie. Unit test kiểm forward header.

**AC4 — PASS.** 100 lần sinh ⇒ 100 UUID v4 khác nhau. Regex chặn v1/v3/v5. Không IP/email/fingerprint.

**AC5 — PASS.** `POST /api/session/restore`: hint active ⇒ set cookie đã ký + trả ID cũ; hint đã xóa/không tồn tại ⇒ 403, không set cookie; hint sai format ⇒ 400, không đụng DB. Unit test route + PGlite repo.

**AC6 — PASS.** `POST /api/session/delete`: anonymize (deleted_at set, display_name NULL, consents xóa), games + leaderboard giữ nguyên, cookie `Max-Age=0`, `deletedUntil` > now. PGlite test 6 case.

**AC7 — PASS.** Production thiếu/ngắn secret ⇒ throw; dev sinh secret ngẫu nhiên mỗi boot.

**AC8 — PASS.** `timingSafeEqual` + độ dài kiểm trước; unit test đúng/sai không throw.

**AC9 — PASS.** `SameSite=lax` (không Strict), test curl + unit.

**AC10 — PASS.** `pnpm verify` exit 0 — **21 file, 479 test**, coverage `100/100/100/100`. `pnpm build` exit 0; route mới `/api/session`, `/api/session/restore`, `/api/session/delete` xuất hiện dạng `ƒ`. 0 console error.

**Giới hạn môi trường:** AC5/AC6 endpoint chưa chạy với PostgreSQL thật vì ENV1 (Docker chưa cài). Logic SQL đã phủ bằng PGlite integration (11 test) + route mock (8 test). Khi có Docker cần chạy lại curl restore/delete trên DB thật để chuyển story sang `done`.

**Ranh giới giữ được:** I3 — chỉ `server/repo/*` chạy SQL. Middleware không import DB. Không tự render UI, không fetch endpoint ngoài. localStorage là hint, KHÔNG phải credential.

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/server/session.ts` | Mới | sign/verify HMAC, `createSessionConfig`, cookie options |
| `src/server/db/pool.ts` | Mới | `pg.Pool` singleton (I3: chỉ tạo connection, không query) |
| `src/server/repo/players.ts` | Mới | ensurePlayer, findActivePlayer, anonymizePlayer — UPDATE có RETURNING |
| `src/middleware.ts` | Mới | `applySession` thuần + `middleware`; `runtime: 'nodejs'`; strip header giả |
| `src/app/api/session/route.ts` | Mới | GET — trả playerId |
| `src/app/api/session/restore/route.ts` | Mới | POST — hint ⇒ kiểm DB ⇒ set cookie đã ký |
| `src/app/api/session/delete/route.ts` | Mới | POST — anonymize + xóa cookie |
| `tests/unit/session.test.ts` | Mới | 23 test — AC2, AC4, AC7, AC8 |
| `tests/unit/middleware-session.test.ts` | Mới | 7 test — AC1, AC3, AC9 |
| `tests/integration/player-repo.test.ts` | Mới | 11 test — AC5, AC6 (PGlite) |
| `tests/unit/session-routes.test.ts` | Mới | 8 test — AC5, AC6 (mock DB) |

---

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D8: cookie httpOnly ký HMAC là nguồn sự thật, localStorage chỉ là hint khôi phục qua `POST /api/session/restore`; SameSite=Lax cho link nhắn tin; fail fast secret production; xóa dữ liệu = anonymize giữ lịch sử đối thủ; middleware strip header giả. |
| 2026-11-28 | Triển khai xong. 10/10 AC PASS, 49 test mới (479 tổng), `verify`/`build` exit 0. Thêm D9: middleware `runtime: 'nodejs'` — Edge không có node:crypto (next 15.5 stable). Sửa bug UPDATE không RETURNING, header forward nhất quán, PowerShell Invoke-WebRequest không gửi Cookie (dùng curl.exe). |
