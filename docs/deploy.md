# Deploy production — CaroDuo

Runbook này giả định **Ubuntu 24.04 trên Hetzner CX22** (2 vCPU, 4GB, ~$5/tháng),
domain đã mua. Mỗi bước có **lệnh kiểm chứng** — nếu lệnh kiểm không cho kết quả
như mô tả, đừng đi tiếp.

---

## 0. Chuẩn bị VPS

```bash
ssh root@<IP>
apt update && apt upgrade -y
# Docker + compose plugin
curl -fsSL https://get.docker.com | sh
docker --version && docker compose version
# Tường lửa: chỉ mở SSH + HTTP/HTTPS
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable
```

**Kiểm chứng:** `docker compose version` in ra `v2.x`. `ufw status` cho thấy chỉ
22, 80, 443 là `ALLOW`.

---

## 1. DNS

Tạo A record `caroduo.com` → IP VPS, và `www` → IP VPS (CNAME hoặc A).

**Kiểm chứng:**

```bash
dig +short caroduo.com
dig +short www.caroduo.com
```

Phải ra đúng IP VPS **trước khi** chạy compose. Nếu chưa, Let's Encrypt sẽ fail
challenge và Caddy retry vô hạn — đây là lỗi phổ biến nhất khi deploy lần đầu.

⚠️ **`www` là bẫy thứ hai.** `Caddyfile.prod` chỉ phục vụ site address trong
`{$DOMAIN}`, nên nếu bạn tạo bản ghi `www` mà `DOMAIN=caroduo.com` thì người gõ
`www.caroduo.com` sẽ **lỗi cert** (không phải redirect). Hai cách xử lý, chọn một:

- **Đơn giản nhất:** không tạo bản ghi `www`. Apex là đường vào duy nhất.
- **Nếu cần `www`:** khai cả hai tên trong `DOMAIN="caroduo.com www.caroduo.com"`
  (Caddy xin một cert cho cả hai) và thêm redirect 308 về apex.

`pnpm preflight` cảnh báo đúng trường hợp này (`www` có DNS nhưng không nằm
trong `DOMAIN`).

### 1.1. Domain miễn phí — dùng được, nhưng có 3 cái bẫy

Không có TLD `.com`/`.vn` nào miễn phí vĩnh viễn. Cái miễn phí là **subdomain**.
Ba lựa chọn thực tế, xếp theo mức khuyến nghị:

| Cách | Được gì | Cái giá phải trả |
|---|---|---|
| **is-a.dev** (khuyến nghị) | `caroduo.is-a.dev`, A record trỏ VPS, Let's Encrypt chạy bình thường | Duyệt qua GitHub PR, 12 giờ–vài ngày. Bắt buộc liên quan "software development" |
| **DuckDNS** | `caroduo.duckdns.org`, cập nhật IP bằng 1 dòng cron | **Không có TXT record** ⇒ không verify được Google Search Console, không dùng được nhiều dịch vụ. Bị nhiều firewall/ad-blocker chặn |
| **FreeDNS (afraid.org)** | Hàng nghìn domain chia sẻ, đủ loại record | Domain gốc thuộc người khác, **họ xoá bất cứ lúc nào**. Không xây sản phẩm thật lên đây |

Với is-a.dev, DNS record nằm trong một file JSON:

```json
{
  "owner": { "username": "yngoc12111211" },
  "record": {
    "A": ["<IP-VPS>"],
    "www": { "CNAME": "caroduo.is-a.dev" }
  }
}
```

Sau khi merge, `dig +short caroduo.is-a.dev` phải ra IP VPS rồi mới `compose up`.

**Ba bẫy phải biết trước:**

1. **Đừng đặt `PUBLIC_ORIGIN` khi đã có domain thật + Caddy.** Caddy forward
   đúng `Host`, app tự suy ra origin. Đặt sai một lần (quên đổi từ tunnel) là
   mọi canonical/og:url trỏ về tunnel cũ ⇒ Google index nhầm domain.
2. **Đổi domain phải `docker compose build` lại**, không chỉ `up -d`. Origin
   được đọc **lúc build** cho các route prerender (canonical, og:url, sitemap).
   Đây là bug thật gặp 2026-12-02 — xem mục 2.2.
3. **Subdomain miễn phí có thể bị thu hồi.** Không dùng làm domain chính của
   sản phẩm có thu tiền. Mua `.com` (~$10/năm) trước khi mở cho người lạ.

**Kiểm chứng sau khi gắn domain (bắt buộc, chạy cả 3 lệnh):**

```bash
node scripts/e2e-share-link.mjs https://caroduo.is-a.dev
node scripts/e2e-seo-origin.mjs https://caroduo.is-a.dev
node scripts/health-check.mjs https://caroduo.is-a.dev
```

Lệnh thứ hai là lệnh mới (2026-12-02): nó kiểm canonical, `og:url`, sitemap và
robots cùng trỏ **một** origin. Bỏ qua lệnh này là kiểu hỏng không nhìn thấy —
trang vẫn 200, sitemap vẫn hợp lệ, nhưng Google không index được gì.

---

## 2. Lấy code + cấu hình

```bash
git clone <repo> /opt/caroduo && cd /opt/caroduo
cp .env.production.example .env
nano .env
```

Điền: `DOMAIN`, `POSTGRES_PASSWORD` (mạnh, 32+ ký tự), `COOKIE_HMAC_SECRET`,
`NEXT_PUBLIC_SITE_URL`.

⚠️ **Không có biến WS URL.** Client tự suy `wss://<host-hiện-tại>/ws` từ
`window.location` (`src/client/room/LiveRoom.tsx` → `wsUrl()`) và Caddy route
`/ws*` trên cùng domain, nên đổi domain KHÔNG cần sửa gì thêm cho WS. Runbook cũ
bảo điền `NEXT_PUBLIC_WS_URL` — biến đó không tồn tại trong code, điền vào chỉ
tạo cảm giác an toàn giả.

Sinh secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Kiểm chứng:** `grep -c 'THAY_BANG' .env` phải ra **0**.

### 2.0. Link mời bạn phải trỏ đúng domain (F-03)

Next.js standalone bind `0.0.0.0:3000`, nên nếu code dựng link từ
`request.nextUrl.origin` thì link "mời bạn" sẽ là `https://0.0.0.0:3000/r/123456`
— gửi cho bạn là bạn mở không được. Đây là **bug thật gặp 2026-12-01**, unit test
không bắt được.

Code hiện lấy origin theo thứ tự: `PUBLIC_ORIGIN` → `X-Forwarded-Host` → `Host`
→ `request.nextUrl.origin` → `NEXT_PUBLIC_SITE_URL`.

- **VPS + Caddy có domain thật:** Caddy forward đúng `Host`, nên **không cần**
  đặt `PUBLIC_ORIGIN`.
- **Sau tunnel/PaaS/CDN có ghi đè Host** (vd `cloudflared --http-host-header`):
  đặt `PUBLIC_ORIGIN=https://<host-công-khai>` trong `.env` rồi
  `docker compose up -d app`.

**Kiểm chứng bắt buộc sau mỗi lần đổi domain/proxy:**

```bash
node scripts/e2e-share-link.mjs https://<domain>
```

Script kiểm cả 3 chỗ phải cùng một origin: `POST /api/rooms` → `url`, ô
"Link phòng" trong HTML `/r/<code>`, và `<meta property="og:url">`. Phải là
`16 pass / 0 fail`. Nếu fail, link mời của bạn bè sẽ hỏng dù mọi trang khác vẫn 200.

### 2.1. Đổi domain phải BUILD LẠI, không chỉ restart (bug 2026-12-02)

`.dockerignore` loại `.env` khỏi build context — đúng, vì secret không được nằm
trong layer. Nhưng `SITE_URL` (`src/shared/og-meta.ts`) được đọc **lúc `next build`**
cho các route prerender. Không có build arg thì lúc build không thấy
`PUBLIC_ORIGIN`, và origin rơi về mặc định `https://caroduo.com`.

Đo trên image thật trước khi sửa:

```
container env : PUBLIC_ORIGIN=https://<tunnel>
/sitemap.xml  : <loc>https://caroduo.com/</loc>      ← SAI
/rules        : canonical=https://caroduo.com/rules  ← SAI
```

Chạy trên domain khác `caroduo.com` (domain free, staging, VPS riêng) ⇒ sitemap
nộp cho Google toàn URL của domain mình **không sở hữu**. Google báo "Couldn't
fetch", không index trang nào. Không có triệu chứng nào trên màn hình: trang vẫn
trả 200, XML vẫn đúng cú pháp.

**Cách sửa:** `docker-compose.yml` truyền `PUBLIC_ORIGIN` +
`NEXT_PUBLIC_SITE_URL` qua `build.args`; `Dockerfile` khai `ARG`/`ENV` trong
stage builder (không sang runner nên không rò gì vào production image).

| Việc bạn làm | Lệnh |
|---|---|
| Đổi domain lần đầu / đổi hẳn | `docker compose build && docker compose up -d` |
| Chỉ đổi secret / database | `docker compose up -d` (không cần build) |
| Nghi ngờ origin sai | `node scripts/e2e-seo-origin.mjs https://<domain>` |

`e2e-seo-origin.mjs` kiểm 4 chỗ cùng một origin (canonical, `og:url`, sitemap,
robots) và canonical **khác nhau** giữa các trang. Nó cũng bắt lỗi `og:url` luôn
là `/` cho mọi trang — lỗi này từng làm thẻ preview link hướng dẫn trỏ về trang
chủ mà không ai thấy.

### 2.2. Rewarded ads (tuỳ chọn — mặc định TẮT)

Để production chạy không quảng cáo, **không cần làm gì** (`ADS_PROVIDER` mặc định
`none`). Khi đã có tài khoản Google Ad Manager và ad unit rewarded web, điền thêm:

```bash
ADS_PROVIDER=gam
AD_SSV_SECRET=<shared-secret-ít-nhất-32-bytes-cấu-hình-trong-GAM>
AD_SSV_AD_UNIT=/<network-code>/caroduo/rewarded
AD_GAM_NETWORK_CODE=<chỉ-số-network-code>
AD_SSV_FORMAT=caroduo   # hoặc query — chọn theo format callback thật của Google
```

`AD_SSV_FORMAT=caroduo` là format mặc định do mình thiết kế; nếu SSV callback của
Google trả **401** dù chữ ký đúng, đổi sang `query` (quy ước AdMob). Adapter chấp
nhận cả chữ ký `base64url` lẫn `hex`. **Không** set `ADS_PROVIDER=demo` trên production
(đó là chế độ E2E, không sinh tiền).

**Kiểm chứng** (trước khi tin rằng ads đã chạy):

```bash
# Trong container app: status phải trả provider=gam, enabled=true
docker compose exec -T app node -e "fetch('http://localhost:3000/api/ads/status').then(r=>r.json()).then(console.log)"
```

Sau đó chạy `node scripts/e2e-ads-ssv.mjs https://<domain>` với cùng secret để
xác nhận callback. Xem thêm artifact `full-completion-2026-11-29.md`.

**Dọn session reward hết hạn** (chỉ cần khi bật ads). Cron mỗi giờ:

```bash
crontab -e
# thêm dòng:
17 * * * * cd /opt/caroduo && docker compose --profile tools run --rm jobs node scripts/purge-ad-sessions.mjs >/dev/null 2>&1
```

⚠️ **Không chạy script này trong container `app`.** Ba lý do đo được 2026-12-05:

- Image `runner` **không chứa** `scripts/` (chỉ `server.js`, `.next/`, `dist/`,
  `public/`) ⇒ trỏ tới `scripts/purge-ad-sessions.mjs` trong đó trả
  `MODULE_NOT_FOUND`.
- Image `runner` **không có `pnpm`** (corepack chỉ cài ở stage deps/builder) ⇒
  biến thể `run --rm app pnpm ...` trả `Cannot find module '/app/pnpm'`.
- Cron có `>/dev/null 2>&1` nên cả hai lỗi trên **im lặng hoàn toàn**: bảng
  `ad_reward_sessions` phình vô hạn và không có triệu chứng nào trên màn hình.

Script cần `pg` + `dist/` ⇒ chỗ đúng là image `jobs` (stage `migrator`).

Kiểm chứng (phải in `Đã xoá N reward session hết hạn.`, exit 0):

```bash
docker compose --profile tools run --rm jobs node scripts/purge-ad-sessions.mjs
```

### 2.3. Preflight: kiểm `.env` + DNS trước khi build (bắt buộc)

```bash
pnpm preflight            # = node scripts/preflight-deploy.mjs
# trên VPS có domain thật:
node scripts/preflight-deploy.mjs --expect-ip <IP-VPS>
```

Phải ra `OK — 0 lỗi chặn`. Script chặn đúng bốn lớp lỗi mà mắt người hay bỏ qua
— cả bốn đều là lỗi ĐÃ GẶP, không phải giả định:

| Lỗi | Hậu quả nếu để lọt |
|---|---|
| `PUBLIC_ORIGIN` còn trỏ tunnel cũ | Mọi link mời bạn bè trỏ host đã chết (bug thật 2026-12-02) |
| `NEXT_PUBLIC_SITE_URL` ≠ `https://DOMAIN` | Canonical/og:url/sitemap trỏ domain khác — trang vẫn 200, Google index nhầm |
| password trong `DATABASE_URL` ≠ `POSTGRES_PASSWORD` | App chết `password authentication failed` dù container `db` vẫn `healthy` |
| `COOKIE_HMAC_SECRET` yếu / placeholder / secret dev trong repo | Ai đọc repo cũng giả được cookie người chơi |

Nó cũng cảnh báo (không chặn): `www` có bản ghi A nhưng Caddyfile.prod chỉ phục
vụ apex ⇒ gõ `www.` sẽ lỗi cert; thiếu `ALERT_WEBHOOK_URL` (mù giám sát
NFR-O5); cổng 80/443 đang bị tiến trình khác giữ; đĩa còn dưới 5 GB.

Chạy lại **sau mỗi lần sửa `.env`**. `--skip-dns` để kiểm offline; `--expect-ip`
bắt DNS phải trỏ đúng VPS mới (DNS còn cache IP cũ ⇒ Let's Encrypt challenge vào
máy khác, Caddy retry vô hạn).

---

## 3. Build + migrate

```bash
docker compose --profile tools build
docker compose --profile tools run --rm migrate
```

⚠️ **`docker compose build` trơn KHÔNG build `migrate`/`jobs`.** Hai service đó
nằm trong profile `tools`, mà compose chỉ build/khởi động service thuộc profile
đang bật. Đo 2026-12-05 trên compose v5.7.1: `docker compose --dry-run build`
liệt kê đúng `app` + `ws`, còn `--profile tools --dry-run build` mới có thêm
`migrate` + `jobs`.

Hệ quả khi quên (đã xảy ra thật): image `caroduo-migrate:local` build ngày
2026-12-03 **không chứa `015_room_created_via.sql`** trong khi DB đã apply 015.
Ứng dụng vẫn chạy, `run --rm migrate` vẫn in "Database đã up-to-date" — vì nó
đọc thư mục `db/migrations` **bên trong image cũ**. Migration mới không bao giờ
được apply, và cron `wcm-job`/`leaderboard-job`/`rooms-job` chạy code cũ mãi mãi.
Đây là kiểu hỏng tệ nhất: báo thành công, không có lỗi nào để grep.

Kiểm chứng image chứa ĐÚNG số migration của repo:

```bash
docker run --rm --entrypoint sh caroduo-jobs:local -c 'ls /app/db/migrations | wc -l'
ls db/migrations | wc -l        # phải bằng nhau
```

**Kiểm chứng schema đã apply:**

```bash
docker compose exec -T db psql -U caroduo -d caroduo -c '\dt'
```

Phải thấy **11 bảng nghiệp vụ** + `schema_migrations` (đúng danh sách dưới),
và **KHÔNG** thấy `move_log`:

```
ad_reward_sessions  ad_rewards  consents  daily_puzzle_progress  daily_streaks
games  leaderboard_weekly  players  rooms  schema_migrations  suspicious_activity  wcm_daily
```

⚠️ `move_log` là **CỘT** của `games` (chuỗi nước đi, append-only — xem migration
`003_append_only.sql`), KHÔNG phải bảng. Runbook cũ liệt nó vào `\dt` nên người
vận hành làm đúng vẫn thấy "thiếu" và tưởng migration hỏng. Kiểm bằng cột:

```bash
docker compose exec -T db psql -U caroduo -d caroduo -c \
  "SELECT table_name FROM information_schema.columns
    WHERE table_schema='public' AND column_name='move_log'"
# phải ra đúng 1 dòng: games
```

Kiểm luôn trigger append-only I6 đã được tạo (nếu thiếu, DB không còn cưỡng chế
bất biến "chỉ append" mà không có triệu chứng nào trên app):

```bash
docker compose exec -T db psql -U caroduo -d caroduo -c \
  "SELECT tgname FROM pg_trigger WHERE tgname = 'games_move_log_append_only_trg'"
# phải ra đúng 1 dòng
```

---

## 4. Khởi động production

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
docker compose ps
```

**Kiểm chứng:**

```bash
curl -sS https://caroduo.com/health
# {"status":"ok","db":"ok"}

curl -sS -o /dev/null -w '%{http_code}\n' https://caroduo.com/rules
# 200
```

Cert: `docker compose exec caddy ls /data/caddy/certificates` phải có thư mục
`acme-v02.api.letsencrypt.org-directory`.

---

## 5. Backup hằng ngày

```bash
chmod +x scripts/backup.sh scripts/restore.sh
mkdir -p /opt/caroduo/backups
crontab -e
```

Thêm:

```
0 3 * * * /opt/caroduo/scripts/backup.sh >> /var/log/caroduo-backup.log 2>&1
```

**Kiểm chứng (chạy tay ngay, đừng chờ 3h sáng):**

```bash
/opt/caroduo/scripts/backup.sh
ls -lh /opt/caroduo/backups/
tail -5 /var/log/caroduo-backup.log
```

Phải có 1 file `.dump` vài trăm KB, log kết thúc bằng `hoàn tất`.

---

## 6. Diễn tập restore (làm NGAY, không để lúc cần mới thử)

```bash
# Backup hiện tại trước khi thử (để khôi phục lại nếu drill hỏng)
/opt/caroduo/scripts/backup.sh
/opt/caroduo/scripts/restore.sh /opt/caroduo/backups/<file-mới-nhất>.dump
```

**Kiểm chứng:** script in ra `SELECT count(*) FROM players;` với số hàng hợp lý,
và `curl https://caroduo.com/health` trả `{"status":"ok","db":"ok"}`.

> Backup chưa từng restore thử = chưa có backup. Đây là bước hay bị bỏ nhất và
> là bước quyết định lúc sự cố.

---

## 7. Giám sát

**UptimeRobot** (free tier đủ): thêm monitor HTTP(s) `https://caroduo.com/health`,
interval 5 phút, alert email/Telegram. Bật **keyword check** `"status":"ok"` để
phát hiện trường hợp trả 200 nhưng nội dung sai.

Thêm monitor thứ hai cho `https://caroduo.com/metrics`, keyword `caroduo_wcm_week`.

**Kiểm chứng:** bấm "Test notification" trong UptimeRobot. Sau đó
`docker compose stop app` và đợi ≤10 phút — phải nhận được alert. Rồi
`docker compose start app`.

### Ngưỡng NFR-O5 — chạy cron 5 phút/lần

UptimeRobot chỉ bắt được app chết; nó không đọc được **tỉ lệ lỗi 5 phút** và
**WCM giảm 30%**. Chạy thêm:

```bash
# Tạo sẵn 2 thư mục mà cron ghi vào. Thiếu chúng thì cron HỎNG ÂM THẦM:
# shell không mở được /var/log/caroduo/alerts.log ⇒ không chạy gì cả; còn nếu
# chỉ thiếu /var/lib/caroduo thì webhook vẫn gửi nhưng state không lưu ⇒
# cooldown mất tác dụng ⇒ spam mỗi 5 phút.
mkdir -p /var/log/caroduo /var/lib/caroduo

# /etc/cron.d/caroduo-alerts — thay URL + webhook (Telegram/Slack) thật
*/5 * * * * root cd /opt/caroduo && \
  ALERT_WEBHOOK_URL=https://api.telegram.org/bot<TOKEN>/sendMessage?chat_id=<ID> \
  node scripts/check-alerts.mjs https://caroduo.com \
    --state /var/lib/caroduo/alert-state.json >/var/log/caroduo/alerts.log 2>&1
```

Script đọc `caroduo_error_rate_5m` (báo khi >5%; `-1` = chưa có request ⇒ bỏ
qua) và `caroduo_wcm_last7` / `caroduo_wcm_prev7` (báo khi giảm >30% so với 7
ngày trước; baseline 0 ⇒ bỏ qua). Exit 0 = sạch, exit 1 = có alert hoặc KHÔNG
đọc được `/metrics` (mạng chết cũng báo), exit 2 = sai lệnh. `--state` nhớ mã
alert gần nhất, cùng mã trong 1 giờ (`ALERT_COOLDOWN_MS`) không gửi lại webhook
— chống spam nhưng exit code vẫn là 1.

### NFR-O4 — WCM mỗi giờ

`recordWcm` đã chạy inline lúc ván kết thúc, nhưng nếu gateway crash ngay sau
khi ván xong thì WCM bị sót. Chạy thêm job **tính lại từ bảng `games`** — không
cộng dồn nên chạy lại bao nhiêu lần cũng không nhân đôi (idempotent). Ván AI bị
loại bằng chung `AI_EXCLUDED` như mọi nơi khác.

```bash
# /etc/cron.d/caroduo-wcm — chạy đầu mỗi giờ
0 * * * * root cd /opt/caroduo && \
  docker compose --profile tools run --rm jobs node scripts/wcm-job.mjs \
    >>/var/log/caroduo/wcm-job.log 2>&1
```

Chạy tay để kiểm chứng (phải in `WCM recomputed …` + exit 0):

```bash
docker compose --profile tools run --rm jobs node scripts/wcm-job.mjs
# WCM recomputed 2026-11-17..2026-11-30: N trận / M ngày.
```

Mặc định nhìn lại 14 ngày (7 ngày gần + 7 ngày trước cho NFR-O5). Có thể đổi:
`node scripts/wcm-job.mjs --lookback 30`. DB lỗi ⇒ exit 1; sai `--lookback` ⇒ exit 2.
Script chạy trong transaction nên không có cửa sổ ngắn `/metrics` thấy `wcm_daily`
rỗng trong lúc đang ghi. Integration test
(`tests/integration/wcm-backfill.test.ts`) kiểm thật trên PGlite: idempotent,
loại AI, sửa ván bị sót, không đụng ngày ngoài cửa sổ.

### F-14 — tính lại bảng xếp hạng tuần

`recordGameResult` chỉ **cộng dồn** (`wins = wins + 1`) và **không idempotent**:
gọi hai lần cho cùng một ván là cộng đôi, và không có cách nào sửa số đã sai.
Trước bản sửa bug #1 (2026-12-03), bốn đường kết thúc ván không gọi ghi sổ, nên
số liệu thiếu vĩnh viễn — đo trên DB thật:

| Tuần | Bảng ghi | Thực tế | Thiếu |
|---|---|---|---|
| 2026-11-30 | 2050 | 2432 | 382 |
| 2026-11-23 | 24 | 89 | 65 |

Job dưới đây tính lại từ bảng `games`: mỗi tuần trong cửa sổ được **xoá rồi ghi
lại toàn bộ**, nên chạy 10 lần vẫn ra một kết quả và tự sửa cả trường hợp ghi dư.

```bash
# /etc/cron.d/caroduo-leaderboard — 5 phút sau job WCM mỗi giờ
5 * * * * root cd /opt/caroduo && \
  docker compose --profile tools run --rm jobs node scripts/leaderboard-job.mjs \
    >>/var/log/caroduo/leaderboard-job.log 2>&1
```

```bash
docker compose --profile tools run --rm jobs node scripts/leaderboard-job.mjs
# {"event":"leaderboard.recomputed","weeks":2,"rows":4976,"from":"2026-10-12","to":"2026-11-30",…}
```

Mặc định nhìn lại 8 tuần (`--weeks 20` để sửa sâu hơn). Tuần ngoài cửa sổ không
bị đụng. Integration test: `tests/integration/leaderboard-recompute.test.ts`
(11 test: dựng lại số bị sót, idempotent, sửa số cộng dư, loại ván AI/abandoned/
thiếu người, ranh giới tuần, thứ hạng sau recompute).

**Thứ tự chạy sau deploy:** `migrate` → `wcm-job` → `leaderboard-job`. Nếu quên
hai job cuối, `/metrics` và bảng xếp hạng vẫn hiện số cũ (thiếu) cho tới lần cron
kế tiếp — dữ liệu trong `games` vẫn đúng, chỉ bảng tổng hợp là cũ.

### F-03 AC4 — dọn phòng trống hết hạn

Gateway đã tự gọi `expireStaleRooms` **và** `abandonStaleGames` mỗi 10 phút
trong process. Cron dưới đây là lưới thứ hai (gateway có thể đang restart, hoặc
ai đó chạy app không kèm gateway) — và quan trọng hơn: nếu không có nó, phòng
`waiting` bị bỏ hoang sẽ giữ mã phòng **vĩnh viễn** vì `idx_rooms_code_active`
là partial index trên `status IN ('waiting','playing')`.

```bash
# /etc/cron.d/caroduo-rooms — mỗi 10 phút
*/10 * * * * root cd /opt/caroduo && \
  docker compose --profile tools run --rm jobs node scripts/rooms-job.mjs \
    >>/var/log/caroduo/rooms-job.log 2>&1
```

Chạy tay để kiểm chứng (phải in `{"event":"rooms.expired",…}` + exit 0):

```bash
docker compose --profile tools run --rm jobs node scripts/rooms-job.mjs
# {"event":"rooms.expired","expired":3,"abandoned":0,"roomsClosed":0,"ts":"2026-12-03T..."}
```

Hai việc trong cùng job:

| Việc | Đụng gì | Vì sao |
|---|---|---|
| `expireStaleRooms` | phòng `waiting` quá `expires_at` và **không có ván nào**; **và** phòng `playing` chế độ **realtime** có ván thiếu người chơi (`is_ai = false`) quá `expires_at` | phòng mở ra rồi bỏ đi — xem dưới |
| `abandonStaleGames` | ván `playing` quá 7 ngày không hoạt động **mà không có đường kết thúc** (thiếu người chơi, hoặc ván AI) | 108 ván kẹt đo được trên DB thật 2026-12-03 |

**Vì sao `expireStaleRooms` phải đụng cả phòng `playing`:** `joinRoomSeat` đẩy
phòng sang `playing` ngay khi creator mở link một mình (`white_player = NULL`),
nên phòng riêng vừa tạo không còn ở `waiting` nữa và nhánh `WHERE status='waiting'`
không bao giờ chạm tới nó. Đo trên DB thật: **215 phòng quá `expires_at` mà vẫn
giữ mã**, trong đó 64 là ván thiếu người chơi. Sau khi bổ sung nhánh này, job dọn
64 phòng ngay lần chạy đầu (`expired: 64`).

**Sửa 2026-12-09 — nhánh `stuck` từng giết ván correspondence.** Nhánh thêm
2026-12-03 áp ngưỡng 30 phút lên **mọi** ván thiếu người, kể cả
`mode='correspondence'`. Ở chế độ đó người tạo phòng mở link một mình rồi chờ bạn
là hành vi **bình thường**, nên ván bị đánh `abandoned` trước khi người thứ hai
kịp mở link — trái F-09 AC2 ("mở lại link sau 24 giờ vẫn chơi tiếp"), AC3 (7
ngày) và D5 của story 5-4. Nhánh `stuck` nay có thêm `AND r.mode <> 'correspondence'`;
nhóm đó chuyển sang `abandonStaleGames` (mốc `COALESCE(last_move_at, started_at)`
+ 7 ngày) nên **không rò rỉ mã phòng**. Ba test hồi quy trong
`tests/integration/abandon-stale-games.test.ts` khoá cả hai chiều (30 phút / 24h /
7 ngày không expire, nhưng 7 ngày không hoạt động thì vẫn dọn).

Các nhóm **cố ý không đụng** ở ngưỡng 30 phút (đo được 151 phòng còn lại, đều
đúng thiết kế):

| Nhóm | Số phòng | Ai dọn |
|---|---|---|
| ván đủ 2 người đang chơi thật | 66 | không ai — cắt giữa ván là mất dữ liệu người chơi |
| ván AI thiếu Trắng | 46 | `abandonStaleGames` sau 7 ngày (người chơi có thể quay lại) |
| correspondence (thiếu người **hoặc** đủ 2 người) | 39 | `abandonStaleGames` sau 7 ngày không hoạt động — đánh theo lượt, có thể đi chậm nhiều ngày |

Idempotent: chạy lại lần hai trả `expired: 0` / `abandoned: 0`. Phòng `playing`
có đủ 2 người chơi thì **không bao giờ** bị cắt giữa ván, kể cả correspondence
30 ngày — mốc xét của `abandonStaleGames` là `last_move_at` (vừa đi nước là còn
sống). Integration test: `tests/integration/abandon-stale-games.test.ts` (22 test,
gồm cả nhánh chống đóng nhầm ván AI, ván đang chơi, và ván correspondence).

**Kiểm chứng alerts:** chạy tay `node scripts/check-alerts.mjs https://caroduo.com`
phải in `✓ Không có alert` + exit 0. Để thử đường dẫn alert, tạm đổi
`ERROR_RATE_THRESHOLD` trong script thành `0` (mọi tỉ lệ >0 đều báo), chạy lại
với `--state /tmp/alerts-test.json` + webhook thật, xác nhận nhận được tin
`[error_rate_high][critical]`, rồi khôi phục ngưỡng. Unit test
(`tests/unit/check-alerts.test.ts`) đã phủ sẵn cả 2 ngưỡng bằng server giả.

### Log JSON có cấu trúc (NFR-O1)

Mọi event nghiệp vụ (`room.created`, `room.joined`, `game.started`,
`move.accepted`, `move.rejected`, `game.ended`, `player.disconnected`,
`error.*`) được in **một dòng JSON** ra stdout (`docker logs` / Caddy):
`{"level":"info","event":"move.accepted","ts":"...","gameId":"...","playerId":"...","move":"H08","moveCount":12,"ms":3}`.

- Log **KHÔNG** chứa cookie, secret, token, IP đầy — với IP chỉ 2 octet đầu
  (`maskIp`). `playerId` là anonymous UUID, không kèm tên/email.
- `move` dùng cùng ký hiệu 3 ký tự với `move_log` (`H08`, không phải `H8`).
- Output tương thích Pino để sau này đổi sang Pino không phải sửa pipeline.
- Lọc nhanh: `docker compose logs app ws | grep '"event":"move.rejected"'`.

### Error tracking (NFR-O2)

- **Client**: `ErrorReporter` trong root layout cài `window.onerror` +
  `unhandledrejection`, gửi `POST /api/errors` (keepalive). Client **không gửi**
  UUID — server lấy `playerId` từ cookie đã verify qua middleware.
- **Server (ws)**: `installServerErrorTracking` log `error.server_uncaught` /
  `error.server_unhandled_rejection` rồi `exit(1)` để supervisor restart.
- Mọi message/stack/url được **sanitize** (cookie/token/secret ⇒ `[redacted]`),
  tối đa 20 report/player/phút — attacker không spam log/RAM.
- Xem lỗi: `docker compose logs app ws | grep '"event":"error'` (khớp cả
  `error.client`, `error.server_uncaught`, `error.server_unhandled_rejection`).
  Không cắm Sentry — output cùng pipeline JSON với NFR-O1, không tăng chi phí.

---

### Rate limit HTTP — 2 lớp (NFR-S3)

Middleware app có **2 lớp**, cố ý khác nhau:

| Lớp | Khoá | Ngưỡng | Mục đích |
|---|---|---|---|
| Người chơi | `playerId` (cookie HMAC) | **100 request/phút** | Điều tiết người dùng thật |
| IP | IP client | **1200 request/phút** | Chỉ chặn flood thô |

**Vì sao không còn "100 request/phút/IP":** PRD viết vậy, nhưng đo thực tế
2026-12-02 cho thấy khoá theo IP phá sản phẩm ở đúng tình huống quan trọng nhất —
200 người ngồi cùng một wifi (quán cà phê, lớp học, sự kiện) đi ra internet bằng
**một IP công cộng**. Với ~5 request/phút/người, IP đó phát sinh ~1000 request/phút
⇒ người thứ 20 trở đi nhận `429` dù không làm gì sai. Màn hình kết quả từng poll
"Đấu lại" mỗi 2s (30 request/phút/tab) còn khiến việc này xảy ra với chỉ **3 người**.

Vì vậy lớp điều tiết thật khoá theo `playerId` ẩn danh: một người không tiêu được
quota của người khác, và 200 người chung IP vẫn có 200 cửa sổ riêng. Lớp IP giữ
lại làm trần chống flood, đặt cao để **không bao giờ** là giới hạn của người dùng thật.

**Bảo mật `X-Forwarded-For`:** lấy phần tử **CUỐI** (IP do proxy gần nhất ghi), không
lấy phần tử đầu. Phần tử đầu do client tự gửi nên ai cũng bịa được — dùng nó là tự
mở cửa cho spam đổi bucket (đã kiểm chứng khai thác được 2026-12-02). Nếu deploy sau
CDN, set `TRUSTED_PROXY_HOPS=1` để lùi thêm 1 hop:

```bash
TRUSTED_PROXY_HOPS=1     # Cloudflare/CDN đứng trước Caddy
```

Sai cấu hình thì hoặc gom mọi người vào 1 bucket (thấy 429 ngay, an toàn), hoặc
tin IP client bịa (nguy hiểm). Vì vậy mặc định là `0`.

`/health` + `/metrics` miễn cả 2 lớp để monitor/alert không tự khoá mình. IP
loopback/private được miễn lớp IP (E2E + probe cùng host); IP `unknown` **không**
miễn (fail closed).

**Kiểm chứng sau khi deploy:**

```bash
node scripts/e2e-rate-limit.mjs https://caroduo.com     # 2 lớp: player + quota phòng mời
node scripts/load-200.mjs https://caroduo.com wss://caroduo.com/ws 200
```

---

### Màn hình kết quả — SSE thay polling

Tab đang chờ "Đấu lại" **không poll** nữa. Nó mở `GET /api/rooms/<code>/events`
(Server-Sent Events) và server đẩy sự kiện `room_changed` khi có ván mới. Đang chờ
tốn 0 request thay vì 30 request/phút.

**Trần kết nối (quan trọng):** mỗi stream SSE là MỘT request rồi giữ mở, nên rate
limit "100 request/phút" **không** chặn được việc mở nhiều kết nối — đo 2026-12-02
một cookie mở được **98 stream** cùng lúc. Vì vậy có trần riêng:

| Trần | Giá trị | Lý do |
|---|---|---|
| Mỗi người chơi | 3 stream | Người thật cần 1; 3 cho trường hợp mở nhiều tab |
| Toàn server | 500 stream | ~vài chục KB/stream, an toàn cho VPS 2GB |

Vượt trần ⇒ `429` + `Retry-After: 60`. Client hiểu 429 là "đừng SSE nữa" và lùi
ngay về poll chậm 30s, nên người dùng không thấy lỗi.

Nếu proxy/CDN đệm hoặc cắt stream (một số corporate proxy, Cloudflare Quick Tunnel),
client tự phát hiện: im lặng > 60s (server ping mỗi 25s) hoặc `EventSource` đóng hẳn
⇒ chuyển sang **poll chậm 30s** (2 request/phút). Hạ tầng tốt thì gần 0 request, hạ
tầng xấu vẫn hoạt động.

**Suất stream được trả bằng 3 lớp — đừng bỏ lớp nào:**

| Lớp | Bắt được khi nào | Thời gian |
|---|---|---|
| `request.signal` abort | Proxy **có** lan truyền abort (Caddy, nginx thường) | ~ngay |
| Heartbeat 25s ghi vào stream đã chết ⇒ `enqueue` throw | Proxy **không** lan truyền abort nhưng vẫn đóng kết nối | ~30s (đo 2026-12-02 qua Quick Tunnel: 32s) |
| `STREAM_MAX_LIFETIME_MS` = 3 phút | Chốt cuối: write vẫn "thành công" vì dữ liệu nằm trong buffer của proxy | 180s |

Đo 2026-12-02: **Cloudflare Quick Tunnel KHÔNG lan truyền abort** — client abort
không tới được server nên suất bị giữ. Không có heartbeat/TTL thì người chơi đóng
tab 3 lần là **vĩnh viễn** không mở lại được (hỏng im lặng, chỉ đúng người đó thấy).
Vì vậy đừng bỏ heartbeat hay TTL khi "tối ưu".

**Heartbeat phải là named event, không phải comment.** `: ping` chỉ giữ TCP sống
nhưng **không dispatch** sự kiện nào tới JS — `EventSource` bỏ qua hoàn toàn. Bản
đầu dùng comment nên client không bao giờ thấy nhịp tim và tự lùi về poll chậm dù
hạ tầng tốt. Nay server phát `event: ping` và `event: ready`.

**Cảnh báo về proxy đệm response.** Đo bằng `curl -N` qua Cloudflare Quick Tunnel:

```
HTTP/1.1 200 OK
Content-Type: text/event-stream
(rồi 0 byte body trong 30–40 giây, chỉ nhận khi stream đóng ở TTL)
```

Header về ngay nhưng body rỗng ⇒ `EventSource` coi là sống (`readyState=OPEN`,
`onopen` đã bắn), nên không thể chỉ chờ sự kiện `error`. Client có **watchdog hai
ngưỡng**:

| Ngưỡng | Giá trị | Ý nghĩa |
|---|---|---|
| `firstByteMs` | 8s | Chưa có byte nào ⇒ proxy đệm, lùi sang poll ngay |
| `silenceMs` | 60s | Đã có frame rồi mới im ⇒ stream chết giữa chừng |

Đo lại sau khi sửa: **Caddy (localhost) stream byte đầu sau 90ms**; Quick Tunnel
**0 byte trong 30s**. Nghĩa là Quick Tunnel **không dùng được để kiểm SSE** — chỉ
`https://localhost` hoặc hạ tầng thật mới kiểm được. Trên tunnel, `e2e-rematch-sse`
báo SKIP chứ không đỏ (app đúng, hạ tầng đệm).

Trước khi gắn domain thật, chạy lệnh dưới để biết proxy của bạn thuộc nhóm nào:

```bash
node scripts/probe-abort-propagation.mjs https://caroduo.com
node scripts/probe-sse-headers.mjs https://caroduo.com     # byte đầu tiên tới sau bao lâu
```

Nếu thấy log Caddy nhiều `GET /api/rooms/.../events` bị đóng sớm, kiểm tra proxy có
buffer response không — cần `X-Accel-Buffering: no` (app đã set) và tắt buffer ở CDN.

**Kiểm chứng:**

```bash
node scripts/e2e-rematch-sse.mjs https://caroduo.com wss://caroduo.com/ws
node scripts/e2e-sse-limit.mjs https://caroduo.com     # trần + trả suất
node scripts/e2e-sse-ttl.mjs https://caroduo.com 240   # chờ TTL/heartbeat trả suất
node scripts/probe-sse-limit.mjs https://caroduo.com 200
```

Toàn bộ bộ E2E chạy một lượt:

```bash
node scripts/e2e-all.mjs https://caroduo.com wss://caroduo.com/ws
node scripts/e2e-all.mjs https://caroduo.com wss://caroduo.com/ws --full   # + load 200, capacity, RTT
```

---

## 8. Rollback

**Code xấu (app lỗi sau deploy):**

```bash
cd /opt/caroduo
git log --oneline -5          # tìm commit tốt trước đó
git checkout <commit-tốt>
docker compose --profile tools build && docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

**Dữ liệu hỏng (migration sai):**

```bash
/opt/caroduo/scripts/restore.sh /opt/caroduo/backups/<file-trước-sự-cố>.dump
```

**Kiểm chứng sau rollback:** `node scripts/health-check.mjs https://caroduo.com`
in `4/4 tầng ok`.

---

## Checklist sau mỗi lần deploy

```bash
pnpm preflight                                   # .env + DNS, phải 0 lỗi chặn
node scripts/health-check.mjs https://caroduo.com
```

- [ ] `preflight` OK — 0 lỗi chặn
- [ ] `4/4 tầng ok`
- [ ] Mở https://caroduo.com trên điện thoại thật, tạo phòng, chơi 3 nước
- [ ] `docker compose logs --tail=50 app` không có lỗi lặp lại
- [ ] Backup đêm qua tồn tại và > 1KB

---

## Ghi chú vận hành

- **Log** đã giới hạn bởi Docker (`json-file`); nếu đầy đĩa, thêm
  `logging: { driver: json-file, options: { max-size: '10m', max-file: '3' } }`
  cho từng service.
- **Nâng cấp Postgres major version** không tự động — phải dump/restore, không
  chỉ đổi tag image.
- **Đổi `COOKIE_HMAC_SECRET`** làm mọi người chơi mất danh tính ẩn danh (cookie
  cũ không verify được). Chỉ làm khi thật cần, và chấp nhận mất leaderboard cũ.
- **Không commit `.env`**. Nếu lỡ commit, đổi TOÀN BỘ secret trong đó.
