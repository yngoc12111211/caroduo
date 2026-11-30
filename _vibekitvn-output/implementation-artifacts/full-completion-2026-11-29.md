# Hoàn thiện AQ3 / AQ1 / AQ2 / F-12 AC2 (2026-11-29)

**Kết luận: mọi thứ làm được trong code đã xong.** Production vẫn mặc định
`ADS_PROVIDER=none` — không có tiền thật cho tới khi có tài khoản GAM + secret
+ ad unit thật. Không có doanh thu ảo, không cắm provider giả lên production.

## 1. Adapter Google Ad Manager rewarded web (AQ3)

| Thành phần | File |
|---|---|
| Provider `gam` + fail-safe | `src/server/ads/config.ts` — bật khi có `AD_SSV_SECRET` ≥32B, `AD_SSV_AD_UNIT`, (prod) `AD_GAM_NETWORK_CODE`; thiếu ⇒ `none` |
| TFAT TEEN | `POST /api/ads/session` trả `tfat = 0 \| 2` từ `consents.is_minor`; client gọi `googletag.pubads().setPrivacySettings({tagForAgeTreatment: tfat})` |
| GPT rewarded slot | `src/client/ads/gam.ts` — load GPT lazily, `rewardedSlotReady/Granted/Closed`, `destroySlots()` |
| SSV crypto | `src/server/ads/ssv.ts` — HMAC-SHA256 constant-time, kiểm stale (15 phút), reward amount; 2 format chữ ký (`caroduo` mặc định / `query` theo AdMob), chấp nhận base64url lẫn hex |
| SSV callback | `GET /api/ads/ssv` — **đây là nơi duy nhất phát token**; verify chữ ký, atomic complete session |
| Reward session | `db/migrations/009_ad_reward_sessions.sql` + `010_reward_token_derived.sql` + `src/server/repo/ad-sessions.ts` |
| Nhận token | `POST /api/ads/reward {sessionId}` — `gam` từ chối nếu SSV chưa xác nhận (`ad_not_verified`), retry trả cùng token |

**Bug phát hiện khi E2E:** `nextUrl.href` là absolute URL ⇒ signatureBase khác
với URL tương đối Google ký ⇒ callback 401. Sửa dùng `nextUrl.pathname + search`.
**Bug design:** CHECK `completed_at IS NOT NULL ⇒ reward_token IS NOT NULL` cấm
đánh dấu session bị từ chối (minor/cap) — bỏ CHECK, logic nằm ở repo.

Chế độ `demo` vẫn giữ cho E2E; production cần `ADS_ALLOW_DEMO_IN_PROD=true`
mới bật được (và không sinh tiền).

## 2. Công cụ hạ tầng

- `scripts/capacity-probe.mjs` (AQ1): mở N WebSocket thật (cookie HMAC từ
  `/api/session`), ping/pong, đo p50/p95/p99 + disconnect. Chạy:
  `node scripts/capacity-probe.mjs wss://<domain>/ws 200 30 https://<domain>`.
- `scripts/rtt-probe.mjs` (AQ2): đo 3 tầng từ máy VN — HTTP `/health`, WS
  ping/pong, HTTP move round-trip. Chạy:
  `node scripts/rtt-probe.mjs https://<domain> wss://<domain>/ws 20`.
- `src/server/repo/ai-winrate.ts` + `scripts/ai-winrate.mjs` (F-12 AC2): đọc
  `games` thật (`is_ai=true`, status kết thúc), tính win rate, đánh dấu
  inTargetBand 40–60%. Chạy `pnpm ai:winrate 30` trên VPS có `DATABASE_URL`.

Cả 3 script đã chạy thử local: AQ1 20/20 socket, RTT p95 3ms; AQ2 HTTP p95
59ms / WS p95 3ms / move p95 13ms; ai-winrate có 4 test PGlite.

## 3. Verify

- `pnpm verify` (trước P0/P1): **90 file / 1183 test pass**, lint/typecheck/build sạch
  (1 warning `RoomSeat` cũ).
- E2E HTTP: session 15, pages 15, rule-vn 7, ads-demo 13, play 34.
- E2E WS: realtime 23, ai-match 17, disconnect 10 ⇒ **134/134**.
- E2E GAM SSV (mô phỏng Google ký callback): **14/14 cho mỗi biến thể**
  `caroduo/base64url`, `query/base64url`, `query/hex` — session → TFAT →
  chưa SSV từ chối → callback 200 → sai chữ ký 401 → token → retry idempotent
  → đổi hint → token dùng lại bị từ chối → **5 callback đồng thời chỉ phát 1
  reward** (remaining 2→1). Chuyển format bằng `AD_SSV_FORMAT` và (khi test)
  `ADS_SSV_FORMAT` / `ADS_SSV_ENCODING`.
- Race condition SSV đã chặn bằng `SELECT ... FOR UPDATE` trong
  `completeSsvSession` — kiểm chứng trên PostgreSQL thật (pg Pool, 5 kết nối),
  không chỉ PGlite.
- **Race cap khác player-session**: 2 session KHÁC của cùng 1 người callback cùng
  lúc từng thấy "dưới cap" ⇒ phát 2 reward. Sửa bằng `SELECT id FROM players ...
  FOR UPDATE` trong `completeSsvSession` VÀ `issueReward` (demo) — mọi write reward
  của cùng player đi tuần tự. Kiểm chứng: 8 request `/api/ads/reward` đồng thời ⇒
  đúng 3 success / 5 × 429, remaining 3→0 (pg Pool thật, E2E demo 15/15).
- **Token không còn lưu plaintext** (migration 010): 009 lưu `reward_token` thô
  trong `ad_reward_sessions`, trái invariant "DB chỉ lưu hash" — DB leak là đổi
  được token thành hint. Nay token = `HMAC-SHA256(secret, 'reward:'+session_id)`,
  server derive lại khi client hỏi `/reward`; DB chỉ còn cờ `reward_issued` +
  SHA-256 trong `ad_rewards`. Có test khẳng định dump bảng session không chứa token.
- **Session rác toàn cục**: trước chỉ dọn session cũ của player đang xin session
  mới. Thêm `purgeExpiredSessions()` + `pnpm ads:purge` (cron mỗi giờ, hướng dẫn
  trong `docs/deploy.md`). Đã chạy thật trên DB production: xoá 1 session rác.
- `health-check.mjs https://localhost`: 4/4 tầng ok (Caddy HTTPS path).
- Migration 009 apply thành công trên PostgreSQL thật.

## 3.1 P0 — "Chơi ngay" từ trang chủ (tối ưu theo đối thủ viral)

Khảo sát thị trường: papergames.io 100K+ tải / 4.8★ (giải đấu daily, RANKA,
chat, shop xu), Gomoku–Caro–Renju vndynapp 5–7.8 triệu tải (4 luật, highlight
nước cuối + đường nguy hiểm), ghép trận Toss 21.676 user mới nhưng **chỉ 1%
quay lại** — bài học: bỏ form cài đặt, cho bàn chơi ngay từ màn hình đầu.

CaroDuo trước đó có nút **"Chơi ngay — sắp ra mắt" bị disabled** ở trang chủ,
dù gateway đã xử lý `play_ai`/`match` đầy đủ (E2E AI-match 17/17). Đã sửa:
- `src/client/room/QuickPlay.tsx` + `quick-play.ts`: 2 nút "Đánh với AI" và
  "Ghép người thật", 1 chạm vào bàn, mặc định luật VN / bàn 15. Copy USP đổi
  thành "Caro chặn 2 đầu — mở link là đánh".
- **Socket handoff**: launcher KHÔNG đóng socket sau `matched`; `LiveRoom`
  nhận lại CÙNG kết nối qua `?qp=1` + `takeQuickPlaySocket(code)`. Nếu đóng,
  gateway markDisconnected ⇒ đối thủ thấy banner "mất kết nối" dù người chơi
  vừa vào phòng. Registry `attach` thấy `previous === socket` ⇒ không terminate.
- **Bug production tìm được khi E2E**: `ai-games.ts`/`matches.ts` dùng counter
  module-level `++codeSeq % 1_000_000` làm default — reset về 0 mỗi restart ⇒
  sinh lại `000001…` đã tồn tại ⇒ `room_code_exhausted`, "Chơi ngay" hỏng hẳn
  sau mỗi deploy. Đổi default sang `randomInt(0, 1_000_000)` (crypto), vẫn
  injectable cho test. Regression test giả lập DB có sẵn 5 mã đầu.
- Kiểm chứng: unit quick-play 7/7, integration handoff 2/2, regression restart
  2/2; `pnpm verify` 94 file / **1207 test**; E2E pages 19/19 (qua Caddy HTTPS),
  E2E AI-match 17/17 (qua Caddy WSS), health-check 4/4.

## 3.2 P1 — Bài caro mỗi ngày + streak giữ chân

Mục tiêu: đối thủ có daily challenge/giải đấu, Toss có 21K user mới nhưng chỉ
~1% quay lại. Thêm vòng lặp "mỗi ngày có 1 bài, giải đúng để giữ chuỗi 🔥" ngay
trang chủ (sau nút Chơi ngay).

| Thành phần | File |
|---|---|
| 7 bài xoay theo ngày (UTC) | `src/shared/daily-puzzle.ts` |
| Engine kiểm lời giải thật | `src/server/repo/daily-puzzle.ts` — `replay` → `applyMove` ⇒ `outcome === 'win'`, KHÔNG regex/KHÔNG AI |
| Lưu progress/streak | `db/migrations/011_daily_puzzle_streak.sql` — 2 bảng, PK `(player_id, day)` chống trùng |
| API progress/solve | `src/app/api/daily/puzzle/route.ts`, `src/app/api/daily/solve/route.ts` — server tự lấy `todayUtc()`, client KHÔNG gửi ngày/solution |
| UI | `src/client/daily/DailyPuzzleCard.tsx` — bàn tương tác, chạm ô ⇒ gửi notation; client KHÔNG import `core/` (I1) |

**Không lộ lời giải:** bản public (`DailyPuzzleView`) chỉ có `board` (engine
replay ở server) + title/prompt; `solution`/`moveLog` chỉ nằm trong file data
dùng cho test/server. Kiểm chứng HTML SSR + response API đều không chứa
`solution`/`moveLog`, không lộ UUID.

**Bug đã sửa trong lúc làm:**
- CASE SQL tính streak đảo nhánh (`last = previousDay` trả `current` thay vì
  `current + 1`) ⇒ chuyển tính trong JS sau `SELECT ... FOR UPDATE` trên player.
- CHECK constraint `total_solves >= current_streak` bị vi phạm khi
  `INSERT ... ON CONFLICT DO UPDATE` vì CHECK đánh giá trên row đề xuất trước
  khi xung đột ⇒ `VALUES ($2, $2, $2, ...)` để row đề xuất hợp lệ.
- `anonymizePlayer()` trước đây chỉ xoá `consents`; giờ xoá cả
  `daily_puzzle_progress` + `daily_streaks`.
- Player đã anonymize bị `ensurePlayer` hồi sinh ⇒ solve kiểm `deleted_at IS NULL`
  trong transaction, trả `player_missing` / 401.
- Hint route cho phép dùng token vào ván của người khác ⇒ thêm participant
  check (`not_a_player`) trong `hintForFinishedGame()`.

**Verify:** `pnpm verify` 95 file / **1220 test pass**, coverage 100%.
Migration 011 apply thật trên PostgreSQL (Docker). E2E qua Caddy:
pages **23/23**, daily **12/12**, ai-match **17/17**, health **4/4**.

## 4. Việc CÒN LẠI — cần môi trường thật (không làm được trong code)

1. **Mở tài khoản Google Ad Manager**, tạo rewarded web ad unit + line item;
   lấy network code, ad unit path, shared secret cho SSV.
2. **Điền `.env` production**: `ADS_PROVIDER=gam`, `AD_SSV_SECRET`,
   `AD_SSV_AD_UNIT`, `AD_GAM_NETWORK_CODE`, `AD_SSV_FORMAT` (`caroduo` hoặc
   `query` — chọn theo callback thật của Google). Chạy `e2e:ads-ssv` với domain
   thật để xác nhận format callback (docs web còn thiếu chi tiết). Nếu chữ ký
   trả 401, thử đổi `AD_SSV_FORMAT`; adapter đã hỗ trợ base64url lẫn hex.
3. **Mua domain** → `docs/deploy.md` → HTTPS Let's Encrypt (B2).
4. **Chạy `probe:capacity` / `probe:rtt` từ VN** tới VPS Singapore (AQ1/AQ2).
5. **Chạy `ai:winrate 30` sau launch** để xác nhận 40–60% trước người thật
   (F-12 AC2). Script benchmark `--profiles` vẫn là proxy sàng lọc CI.

Override tạm `preview-override.yml` đã dọn về dạng comment-only trước commit.

## 5. F-20 AC4 — flag bất thường để review thủ công (2026-11-30)

Sau P1, tiếp tục với AC4 chưa implement: thắng 20 ván PvP liên tiếp trong
< 5 phút ⇒ **đánh dấu để review thủ công, KHÔNG tự ban**.

- Migration `012_suspicious_activity.sql` — bảng cờ + unique dedup
  `(player_id, game_id)`, KHÔNG có cột status/punishment.
- `src/server/repo/suspicious.ts` — đếm trên `games` thật bằng CTE, dùng
  `AI_EXCLUDED`, chỉ xét `end_reason='five'` (loại AI + thắng do disconnect),
  cửa sổ 300_000ms; insert idempotent.
- Hook non-blocking trong `src/server/ws/gateway.ts` cạnh leaderboard/WCM;
  leaderboard vẫn ghi bình thường, player vẫn active.
- `scripts/review-suspicious.mjs` + `pnpm review:suspicious` cho operator;
  UUID bị mask 8 ký tự đầu, không render ra API/HTML công khai.
- `anonymizePlayer()` cũng xoá cờ (NFR-S6).

Verify: `pnpm verify` 96 file / **1225 test pass**, coverage 100%; migration
012 apply thật (12 migration, bảng tồn tại, 0 cờ); rebuild app/ws xong ⇒
health 4/4, pages 23/23, daily 12/12, AI-match 17/17 qua Caddy. Chi tiết:
`f20-ac4-review-flag-2026-11-30.md`.

## 6. NFR-C1/C4 + F-13 AC5 — privacy page & nút xoá dữ liệu (2026-11-30)

Phát hiện khoảng trống: PRD/architecture yêu cầu trang riêng giải thích dữ
liệu và thông báo cookie essential, nhưng chưa có; endpoint xoá dữ liệu đã có
từ trước nhưng **không có nút UI** để người dùng bấm.

- `/privacy`: SSR tĩnh, nội dung mô tả đúng cookie `caroduo_pid`, dữ liệu ván,
  ads có thưởng, TFAT=2 cho người < 18, không bán dữ liệu, anonymize < 24h.
- Nút "Xóa dữ liệu của tôi" trên trang chủ: confirm → `POST /api/session/delete`
  → xoá cookie → reload; thêm link `/privacy`.
- Entry OG + sitemap cập nhật. Verify: 96 file / **1226 test pass**, coverage
  100%; E2E pages **30/30** qua Caddy. Chi tiết:
  `privacy-page-2026-11-30.md`.

## 7. F-18 AC2 — nút "Đấu lại" thật trong phòng (2026-11-30)

Story `2-4` mới chỉ có dialog + `nextFirstPlayer()` ở trang demo; caller thật
trên màn hình kết quả chưa được nối ⇒ người chơi vẫn phải tạo phòng mới.

- `POST /api/rooms/[code]/rematch`: transaction, `SELECT ... FOR UPDATE` khóa
  phòng, tạo ván mới CÙNG PHÒNG với màu hoán vị (Đen↔Trắng), idempotent khi 2
  người bấm gần như cùng lúc. Chặn spectator / player đã anonymize / AI / swap2.
- `GET /api/rooms/[code]/rematch`: poll nhẹ (SELECT-only) để người kia tự reload.
- Nút "Đấu lại (đổi bên)" chỉ hiện cho participant (SSR verify cookie), không lộ
  UUID ra HTML.
- Verify: 97 file / **1232 test pass**, coverage 100%; rebuild app xong ⇒ E2E
  thật **13/13** (chơi đến thắng → POST A 201 → POST B trả cùng ván → spectator
  403 → SSR đổi bên black→white), hồi quy pages 30/30, daily 12/12, AI-match
  17/17, health 4/4. Chi tiết: `f18-ac2-rematch-2026-11-30.md`.

## 8. NFR-O5 — alert error rate / WCM (2026-11-30)

PRD định nghĩa 2 ngưỡng nhưng không có nơi nào đánh giá; `health-check.mjs` và
UptimeRobot chỉ kiểm endpoint sống ⇒ sự cố "200 nhưng 20% request 500" im lặng.

- `errorRate()` trong `metrics.ts`: ring buffer 10k sự kiện có timestamp, cửa
  sổ 5 phút; trả `-1` trên `/metrics` khi chưa có request (không báo động giả).
- `wcmLast7Days()` / `wcmPrevious7Days()`: 2 cửa sổ không chồng lấn, không đếm
  ván tương lai, baseline 0 ⇒ bỏ qua.
- `scripts/check-alerts.mjs`: parse Prometheus-lite, báo khi error rate >5%
  hoặc WCM giảm >30%, webhook tuỳ định (Telegram/Slack), cooldown 1h chống spam,
  exit 1 cả khi không đọc được `/metrics`. Cron 5 phút ghi trong `docs/deploy.md`.
- Verify: 98 file / **1259 test pass**, coverage 100%; chạy thật trên Caddy
  `/metrics` trả `error_rate_5m -1`, checker exit 0 `✓ Không có alert`; E2E hồi
  quy pages 30/30, daily 12/12, AI-match 17/17, rematch 13/13, health 4/4.
  Chi tiết: `nfr-o5-alerts-2026-11-30.md`.

## 9. NFR-O1 — structured JSON logging (2026-11-30)

Architecture yêu cầu 8 event JSON (`room.created/joined`, `game.started/ended`,
`move.accepted/rejected`, `player.disconnected`, `error.*`) nhưng code chỉ có
`console.log` text thường ⇒ không parse/gắn `gameId` được.

- `src/server/log.ts`: logger không dependency, output tương thích Pino,
  inject sink/now để test; `maskIp()` chỉ 2 octet; serialize lỗi ⇒ nuốt, không
  throw xuyên request; bỏ field null/undefined.
- Wire 8 event vào `gateway.ts` + `api/rooms/route.ts`. `move` dùng
  `encodeMove()` nên log khớp `move_log` (`H08`, không tự +1).
- Verify: 99 file / **1268 test pass**, coverage 100%; rebuild app+ws, log thật
  trong Docker có đủ event; E2E hồi quy pages 30/30, daily 12/12, AI-match
  17/17, rematch 13/13, health 4/4, alerts exit 0.
  Chi tiết: `nfr-o1-structured-logging-2026-11-30.md`.

## 10. NFR-O2 — error tracking client + server (2026-11-30)

NFR-O1 đã log sự kiện game nhưng vẫn chưa có nơi bắt exception thật: client lỗi
im lặng, server crash không có stack, không gắn anonymous ID.

- `src/server/error-report.ts`: sanitize cookie/secret/token/Bearer ⇒ `[redacted]`,
  normalize message/stack/url/atMs (cắt 1k/4k/300 chars), `ErrorReportLimiter`
  20 report/player/phút (Map bounded 5.000 player), `installServerErrorTracking`
  log `error.server_uncaught`/`error.server_unhandled_rejection` rồi `exit(1)`.
- `POST /api/errors`: `playerId` **luôn lấy từ header middleware verify** — body
  gửi UUID giả cũng bị bỏ qua; log `error.client` qua `logJson` (cùng pipeline
  NFR-O1). Không ghi DB, reporter không làm hỏng trải nghiệm người chơi.
- `ErrorReporter` ở root layout cài `window.onerror` + `unhandledrejection`, gửi
  `fetch(keepalive)`; mọi lỗi bên trong bị nuốt, không retry.
- Verify: 102 file / **1289 test pass**, coverage 100%; rebuild app+ws, log thật
  `error.client` với `secret=[redacted]` trong Docker; E2E hồi quy pages 30/30,
  daily 12/12, AI-match 17/17, rematch 13/13, health 4/4, alerts exit 0.
  Chi tiết: `nfr-o2-error-tracking-2026-11-30.md`.

## 11. NFR-A5 — phân biệt quân bằng hình dạng (2026-11-30)

PRD 9.3 yêu cầu quân Đen/Trắng khác hình dạng, không chỉ màu — mảnh còn thiếu
của mục tiêu "WCAG 2.1 AA một phần" (đã có A1–A4, A6 từ trước).

- `drawBoard` thêm chấm vuông màu `#f0e6d2` ở tâm quân Đen (`blackMark`); quân
  Trắng giữ nguyên trơn + viền ⇒ **có chấm / không chấm** rõ ràng kể cả grayscale.
- `drawPreview` thêm `previewBlackMark` để dấu hiệu không "hiện ra" sau khi
  xác nhận nước; `rules/page.tsx` thêm chấm trên ô minh họa bảng luật (SSR).
- Dùng `fillRect` nên không đổi số lệnh `arc`/`stroke` — test AC3/AC4 cũ vẫn đúng;
  vẽ bàn 19×19 đầy đo 0.233ms/lần, không ảnh hưởng NFR-P4.
- Verify: 102 file / **1293 test pass**, coverage 100%; rebuild app+ws, E2E hồi
  quy pages 30/30, daily 12/12, AI-match 17/17, rematch 13/13, health 4/4,
  alerts exit 0. Chi tiết: `nfr-a5-stone-shape-2026-11-30.md`.

## 12. NFR-O4 — job WCM mỗi giờ (2026-11-30)

PRD 9.5 yêu cầu job đếm WCM mỗi giờ. Trước đó chỉ có `recordWcm` inline — sót
ván nếu gateway crash. Thêm `recomputeWcm` tính **lại từ bảng `games`** trong cửa
sổ 14 ngày (7 gần + 7 trước), dùng chung `AI_EXCLUDED`, trong 1 transaction,
idempotent (xóa+rupsert trong cửa sổ, không đụng ngày cũ). CLI `scripts/wcm-job.mjs`
dùng `createPgDb` thật, service `jobs` profile `tools`, cron đầu giờ trong
`docs/deploy.md`.

- 10 test mới (5 integration PGlite schema thật + 5 unit hợp đồng CLI).
- `pnpm verify`: 104 file / **1303 test pass**, coverage 100%.
- Chạy thật Docker PostgreSQL: `WCM recomputed 2026-11-17..2026-11-30: 91 trận / 2
  ngày`; chạy lại cùng số; `--lookback 0` exit 2; health 4/4, alerts exit 0.
- Phát hiện + sửa lỗi thật khi chạy: adapter tự bọc thiếu `transaction` ⇒ đổi sang
  `createPgDb`. Chi tiết: `nfr-o4-wcm-hourly-job-2026-11-30.md`.

## 13. NFR-S3 — rate limit HTTP 100 request/phút/IP (2026-11-30)

PRD 9.4 có "100 request/phút/IP" nhưng trước đó chỉ có 20 phòng/giờ/ID và 10 nước/5s/ID.

- `src/server/ip-rate-limit.ts`: limiter in-memory bounded (10k IP, FIFO eviction), `clientIp()` lấy XFF đầu / X-Real-Ip / unknown; `isExemptIp()` miễn loopback + private/link-local (RFC1918, 172.16-31, 169.254, ULA, fe80, IPv4-mapped) vì E2E/probe qua Docker gateway; `unknown` fail-closed.
- `src/middleware.ts`: check limit **trước** session/cookie side effect; `/health`,`/metrics` exempt cho monitor; quá hạn trả `429` + `Retry-After` + `Cache-Control: no-store`.
- Verify: **108 file / 1319 test pass** (sau T3 1-connection/ID), core 100%. Docker app rebuild+up; E2E pages 30/30, health 4/4, alerts exit 0.
- Chi tiết: `nfr-s3-ip-rate-limit-2026-11-30.md`.

## 14. T3 — WS idle timeout 5 phút, 1 kết nối/ID, leaderboard cache 5 phút (2026-11-30)

PRD 9.4 T3: "Giới hạn 1 kết nối/ID; đóng kết nối idle sau 5 phút. Cache leaderboard (tính lại mỗi 5 phút, không realtime)."

- `src/server/ws/gateway.ts`: `idleTimeoutMs` mặc định 5 phút (injectable), `lastSeen` theo socket, `playerSockets` map 1 WS/playerId; connection mới thay socket cũ (terminate + dọn queue/timeout cũ), close handler bỏ qua mark-disconnect/peer_left cho socket bị thay; idle sweep đóng 4008; cleanup timers/maps ở close.
- `src/client/room/LiveRoom.tsx`: ping keepalive mỗi 60s khi socket OPEN, clear ở cleanup.
- `src/server/repo/leaderboard.ts`: cache module-level 5 phút theo tuần, invalidate khi `recordGameResult` ghi; `resetLeaderboardCache()` cho test.
- Verify: **108 file / 1319 test pass**, core 100%. Docker app+ws rebuild+up; pages 30/30, health 4/4, alerts exit 0.
- Chi tiết: `t3-ws-idle-timeout-2026-11-30.md`.
