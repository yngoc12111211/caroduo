# Domain miễn phí + hai lỗi SEO ẩn — 2026-12-02

## Câu hỏi: có domain miễn phí không?

**Không có TLD `.com`/`.vn` nào miễn phí vĩnh viễn.** Cái miễn phí là **subdomain**.
Ba lựa chọn thực tế, và cả ba đều có bẫy riêng:

| Cách | Được gì | Cái giá |
|---|---|---|
| **is-a.dev** (khuyến nghị) | `caroduo.is-a.dev`, A record trỏ VPS, Let's Encrypt chạy bình thường | Duyệt qua GitHub PR, 12h–vài ngày. Bắt buộc liên quan "software development" |
| **DuckDNS** | `caroduo.duckdns.org`, cập nhật IP bằng 1 dòng cron | **Không có TXT record** ⇒ không verify được Google Search Console. Bị nhiều firewall/ad-blocker chặn |
| **FreeDNS (afraid.org)** | Hàng nghìn domain chia sẻ, đủ loại record | Domain gốc thuộc người khác, **họ xoá bất cứ lúc nào** |

Riêng ngrok free có dev domain **tĩnh** (`xxx.ngrok-free.dev`, không đổi khi
restart) nhưng chỉ **20.000 request/tháng** và có trang interstitial — đủ để demo,
không đủ để chạy thật.

**Khuyến nghị:** is-a.dev để chạy thử với $0, mua `.com` (~$10/năm) trước khi mở
cho người lạ. Subdomain miễn phí có thể bị thu hồi — không xây sản phẩm thu tiền
lên đó.

## Nhưng câu hỏi thật là: code có chạy được trên domain khác không?

Đây mới là phần đáng nói. Em kiểm tra bằng cách **đổi domain trên hệ thống thật**
rồi đọc HTML/XML trả về. Tìm được **hai lỗi** — cả hai chỉ lộ ra khi domain khác
`caroduo.com`, và cả hai đều **hỏng hoàn toàn im lặng**.

### Lỗi 1 — `og:url` của mọi trang đều trỏ về trang chủ

`ogMetadata()` đặt cứng `openGraph.url = '/'`. Đo trên build thật:

```
/rules       → <meta property="og:url" content="https://caroduo.com">
/how-to-play → <meta property="og:url" content="https://caroduo.com">
/privacy     → <meta property="og:url" content="https://caroduo.com">
```

Dán link hướng dẫn vào Zalo/Telegram/Facebook ⇒ crawler coi đó là **trang chủ**.
Preview vẫn có tiêu đề đúng (`og:title` riêng) nên **không ai thấy sai bằng mắt**.
Thẻ preview trỏ nhầm địa chỉ, và share-count dồn hết về `/`.

Với sản phẩm mà USP là "chơi bằng link", thẻ preview khi dán link là **toàn bộ
marketing**. Trỏ sai chỗ là mất đúng thứ mình dựa vào.

**Sửa:** `ogMetadata(page, path)` — path tương đối, Next ghép với `metadataBase`.
Truyền tương đối (không phải `${SITE_URL}/rules`) để **một chỗ duy nhất** quyết
định origin; đổi domain không phải sửa từng trang.

### Lỗi 2 — origin bị "nướng" vào lúc build

`.dockerignore` loại `.env` khỏi build context — đúng, secret không được nằm
trong layer. Nhưng `SITE_URL` được đọc **lúc `next build`** cho route prerender.
Không có build arg ⇒ lúc build không thấy `PUBLIC_ORIGIN` ⇒ rơi về mặc định.

Đo trên image thật:

```
container env : PUBLIC_ORIGIN=https://adaptive-improvements-flag-launched.trycloudflare.com
/sitemap.xml  : <loc>https://caroduo.com/</loc>        ← SAI
/rules        : canonical=https://caroduo.com/rules    ← SAI
```

Chạy trên domain free / staging / VPS riêng ⇒ **sitemap nộp cho Google toàn URL
của domain mình không sở hữu**. Google báo "Couldn't fetch", không index trang
nào. Trang vẫn 200, XML vẫn đúng cú pháp — không có gì để nhìn.

**Sửa:** `docker-compose.yml` truyền `PUBLIC_ORIGIN` + `NEXT_PUBLIC_SITE_URL` qua
`build.args`; `Dockerfile` khai `ARG`/`ENV` ở stage builder (không sang runner
nên không rò gì vào production image).

**Sau khi sửa, đo lại cùng lệnh:**

```
how-to-play.html: canonical=https://adaptive-...trycloudflare.com/how-to-play
                  og:url   =https://adaptive-...trycloudflare.com/how-to-play
rules.html      : canonical=https://adaptive-...trycloudflare.com/rules
robots Sitemap  : https://adaptive-...trycloudflare.com/sitemap.xml
sitemap first   : https://adaptive-...trycloudflare.com/
```

## Vì sao KHÔNG dùng `force-dynamic` cho sitemap

Đã cân nhắc: cho route đọc env lúc request thì đổi domain chỉ cần restart.
Nhưng canonical/og:url của trang tĩnh **vẫn** là giá trị lúc build ⇒ mâu thuẫn:
sitemap nói domain mới, trang khai canonical là domain cũ ⇒ Google coi domain cũ
là bản chính và **không bao giờ** index domain mới.

Thà nhất quán cả hai cùng một origin (dù phải rebuild) hơn là lệch nhau theo kiểu
tệ nhất. Đổi domain ⇒ `docker compose build` (một lệnh, đã ghi trong runbook).

## Một lỗi phụ bắt được khi sửa

`docker compose` truyền build arg dạng `PUBLIC_ORIGIN: ${PUBLIC_ORIGIN:-}` ⇒ biến
chưa đặt thì thành **chuỗi rỗng**, không phải "không tồn tại". Mà `'' ?? x` trả
về `''`. Kết quả: `SITE_URL = ''` ⇒ `new URL('')` **ném lỗi giữa `next build`**
với thông báo chẳng liên quan tới nguyên nhân thật.

Đúng kiểu lỗi chỉ xuất hiện khi có người cấu hình nửa vời — tức đúng lúc đang
gấp để đổi domain. Sửa: `firstNonEmpty()` lọc chuỗi rỗng + bỏ `/` cuối.

## Test

`tests/unit/seo-origin.test.ts` — 10 test, khoá cả hai lỗi:

| Test | Bắt được gì |
|---|---|
| `og:url` đổi theo `path` | Lỗi 1 |
| `og:url` là tương đối, không lặp origin | Đổi domain không phải sửa từng trang |
| Mọi trang gọi `ogMetadata(key, path)` | Ai thêm trang mới mà quên path ⇒ đỏ |
| `Dockerfile` có `ARG` cho cả 2 biến, trước `RUN pnpm build` | Lỗi 2 |
| `compose` truyền `build.args` | Lỗi 2 |
| `.dockerignore` vẫn loại `.env` | Lý do gốc phải dùng build arg |
| `SITE_URL` chịu được biến rỗng | Lỗi phụ `new URL('')` |

Mutation-check cả hai (đã chạy):
- `url: path` → `url: '/'` ⇒ **2 test đỏ**
- xoá `PUBLIC_ORIGIN` khỏi `build.args` ⇒ **1 test đỏ**

## Đo được

```
pnpm verify        → 114 file / 1417 test pass, coverage 100%
e2e-seo-origin     → 26 pass / 0 fail (mới)
e2e-all            → 15/17 suite, 248 assert pass / 0 fail
tunnel thật        → sitemap 6/6 URL đúng host tunnel
```

## File liên quan

| File | Vai trò |
|---|---|
| `src/shared/og-meta.ts` | `ogMetadata(page, path)` + `firstNonEmpty` cho SITE_URL |
| `src/app/rules/page.tsx`, `privacy/page.tsx`, `how-to-play/page.tsx` | Truyền path thật |
| `Dockerfile` | `ARG`/`ENV` origin ở stage builder |
| `docker-compose.yml` | `build.args` cho service app |
| `scripts/e2e-seo-origin.mjs` | Kiểm 4 chỗ cùng một origin (mới) |
| `scripts/e2e-all.mjs` | Thêm suite `seo-origin` |
| `tests/unit/seo-origin.test.ts` | 10 test khoá hai lỗi |
| `docs/deploy.md` §1.1, §2.1 | Domain miễn phí + quy tắc build lại |
| `.env.production.example` | Cảnh báo hai biến đọc lúc build |
