---
name: vibekit-trien-khai-len-mang
description: "Đưa app từ máy local lên public URL có domain riêng, có HTTPS, có analytics cơ bản trong 30 phút. Dẫn dắt 8 giai đoạn: detect framework → pre-deploy checklist → repo setup → cấu hình platform → trigger deploy → verify URL → domain custom → analytics. Hỗ trợ 4 nền tảng: Vercel, Railway, Render, Cloudflare Pages. Dùng khi user nói 'deploy app này', 'đưa lên Vercel', 'có URL public', hoặc 'host app'."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - trien khai
  - triển khai
  - deploy
  - host app
  - lên mạng
  - public URL
  - vercel
  - railway
  - render
  - cloudflare pages
source_inspiration: structural-only
---

# Triển Khai Lên Mạng – Đưa App Từ Localhost Ra Public URL

## Tổng Quan

Skill này là 'người dắt deploy' cho non-tech vibe coder – KHÔNG bao giờ deploy mò khi env vars chưa đủ, KHÔNG push code chứa secret, KHÔNG cài CLI ngầm mà không xin phép. Mọi thông tin nhạy cảm (API key, DB URL) chỉ ghi tên biến vào artifact, không bao giờ ghi giá trị.

Đầu ra: app đã có public URL truy cập được, HTTPS tự động, env vars đã cấu hình đầy đủ ở platform, file `deploy-log.md` ghi lại platform + URL + env vars + build command để lần deploy sau dùng lại. Nếu user yêu cầu, còn có domain custom + analytics free.

**Nguyên tắc:** mỗi env var sensitive đều phải confirm với user; mỗi action push code lên GitHub đều phải hiển thị diff trước; mỗi command CLI cần cài đều phải xin phép; nếu deploy fail 2 lần liên tiếp, dừng và gọi `vibekit-go-roi` để chẩn đoán build error trước khi thử tiếp.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải nghĩa thuật ngữ trước khi dùng (deployment, ENV var, DNS, HTTPS, build command, framework) bằng lời thường + ví dụ.
- Hỏi xác nhận trước MỌI hành động tốn tiền hoặc khó undo (deploy production, mua/gắn custom domain).
- Khi gặp DNS / domain phức tạp, vẽ sơ đồ bằng chữ + hướng dẫn bấm từng bước trên dashboard của platform.

### Đi nhanh (cho người đã rành)

- Đi vào ngay flow: detect → checklist → deploy. Output gọn dạng bullet + lệnh.
- Vẫn xác nhận trước hành động phá hủy (xóa project, force deploy).
- Không dạy lại căn bản, tóm tắt mỗi stage 2-3 câu.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Đưa app đang chạy ở máy bạn lên một địa chỉ web mà cả thế giới truy cập được, có HTTPS (ổ khoá xanh), có domain đẹp, có analytics đếm lượt truy cập – tất cả trong khoảng 30 phút. Hỗ trợ 4 platform free phổ biến nhất.

**Khi nào dùng:**

- Đã có app chạy local, muốn share link demo cho khách hàng / nhà đầu tư.
- Muốn ship MVP lên production để có user thật dùng.
- Đã build xong nhưng chưa biết deploy ở đâu / cách nào.
- Muốn đổi platform deploy (vd từ Vercel sang Railway vì cần backend persistent).

**Ví dụ đơn giản:**

**Bạn nói:** "deploy app Next.js này lên Vercel với domain abc.com"

**Hệ thống sẽ làm:**

1. Quét `package.json` xác nhận là Next.js → đề xuất Vercel làm platform.
2. Pre-deploy checklist xem env vars cần khai (NEXT_PUBLIC_*, DATABASE_URL...), build script có không, Node version đủ.
3. Init git nếu chưa, đẩy code lên GitHub.
4. Tạo project Vercel qua CLI hoặc dashboard, link với repo GitHub.
5. Khai env vars (chỉ tên, user paste giá trị).
6. Trigger deploy đầu tiên + xem log.
7. Verify URL live, smoke test trang chính.
8. Cấu hình DNS cho `abc.com` trỏ về Vercel, đợi HTTPS.
9. Bật Vercel Analytics free.

**Bạn nhận được:**

- URL public truy cập được, có HTTPS.
- File `deploy-log.md` ghi đầy đủ platform, project ID, URL, env vars list (chỉ tên), build command.
- Domain custom đã trỏ + có ổ khoá xanh.
- Analytics đã bật, có thể vào dashboard xem lượt truy cập.

**Thuật ngữ quan trọng:**

- **deployment / deploy:** Hành động đưa code từ máy bạn lên một server công cộng để mọi người truy cập được qua URL. Mỗi lần bạn sửa code và muốn cập nhật bản online, gọi là 'deploy lại'.
- **ENV variable (biến môi trường):** Các giá trị bí mật (API key, DB URL, secret) không nên viết thẳng vào code mà khai riêng để mỗi môi trường (dev/staging/prod) có giá trị khác nhau. Trên platform, vào project → Settings → Environment Variables.
- **build command:** Lệnh chạy lúc deploy để biên dịch code thành bản tối ưu. Vd Next.js dùng `next build`, Vite dùng `vite build`. Platform tự đoán nhưng đôi khi phải khai tay.
- **domain custom:** Domain bạn mua riêng (vd `abc.com`) thay cho URL mặc định của platform (`abc.vercel.app`). Cần trỏ DNS từ nhà cung cấp domain (Namecheap, Cloudflare, Tenten...) về platform.
- **DNS:** Dịch tên domain (`abc.com`) thành địa chỉ IP server. Khi đổi DNS, mất 5 phút – 24 giờ để toàn cầu cập nhật.
- **HTTPS / SSL:** Lớp mã hoá giúp browser hiển thị 'ổ khoá xanh', dữ liệu gửi đi không bị nghe trộm. 4 platform trong skill này đều tự cấp HTTPS free qua Let's Encrypt.
- **framework:** Bộ thư viện chuẩn để build app. Skill này hỗ trợ Next.js, Astro, Vite (React/Vue/Svelte), SvelteKit, Remix, Nuxt, plain Node.js, plain static HTML.
- **production / preview:** Production = bản chính thức user dùng. Preview = bản nháp mỗi PR/branch để xem thử trước khi merge. Vercel tự tạo preview URL cho mỗi branch.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ vercel**: Default cho frontend / fullstack JS (Next.js, Astro, Vite, SvelteKit, Nuxt, Remix, static).
   - Dùng Vercel CLI (`vercel`) hoặc dashboard.
   - Tự detect framework, build command tự gợi ý.
   - Edge function + serverless function tự kích hoạt cho `/api` route.
   - Domain custom + HTTPS tự động.
   - Định tuyến → `steps/step-01-detect-framework.md` với `{mode}=vercel`

2. **Chế độ railway**: App có backend persistent cần process running 24/7 (Node API, worker, Discord bot) hoặc cần Postgres/Redis built-in.
   - Dùng Railway CLI (`railway`) hoặc dashboard.
   - Detect Dockerfile / Procfile để chọn build strategy.
   - Plugin Postgres / Redis / MongoDB add-on dễ.
   - Domain mặc định `*.up.railway.app`, custom domain qua DNS CNAME.
   - Định tuyến → `steps/step-01-detect-framework.md` với `{mode}=railway`

3. **Chế độ render**: Free tier rộng + cron job + worker. Phù hợp side project, học cloud cơ bản, app cần background job.
   - Dùng Render dashboard (CLI ít phổ biến hơn).
   - Tạo Web Service (HTTP) hoặc Background Worker hoặc Static Site theo loại app.
   - Free tier có cold start nếu không có request 15 phút – cảnh báo user.
   - Cron job + auto-deploy on push miễn phí.
   - Định tuyến → `steps/step-01-detect-framework.md` với `{mode}=render`

4. **Chế độ cloudflare-pages**: Static + edge function cực nhanh ở Việt Nam (PoP HCM/HN). Phù hợp landing page, blog, app static, JAMstack.
   - Dùng Wrangler CLI hoặc dashboard.
   - Build qua GitHub integration (auto-deploy on push).
   - Edge function qua `_worker.js` hoặc Pages Functions.
   - Tốc độ load Việt Nam là tốt nhất trong 4 platform.
   - Định tuyến → `steps/step-01-detect-framework.md` với `{mode}=cloudflare-pages`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{project_name}` tên dự án dùng đặt tên project trên platform.
   - Dùng `{user_name}` để cá nhân hoá hội thoại.
   - Dùng `{communication_language}` cho mọi câu thoại.
   - Dùng `{document_output_language}` cho `deploy-log.md` xuất ra.
   - Dùng `{user_skill_level}` ảnh hưởng độ chi tiết giải thích, mặc định intermediate.
   - Dùng `{output_folder}` nơi lưu `deploy-log/` (mặc định `_vibekitvn-output/deploy-log/`).
   - Dùng `{implementation_artifacts}` đường dẫn project gốc để đọc package.json, .env, code.
   - Dùng `{deploy_platform}` platform ưu tiên (vercel | railway | render | cloudflare-pages), mặc định vercel.
   - Dùng `{custom_domain}` domain user muốn dùng (tuỳ chọn). Nếu không có thì dùng default URL platform.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Detect framework + đề xuất platform** → `steps/step-01-detect-framework.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Detect framework + đề xuất platform | Quét project xác định framework + đặc điểm (FE/BE/static/full-stack), từ đó đề xuất platform phù hợp nhất. | `steps/step-01-detect-framework.md` |
| 2 | Pre-deploy checklist | Kiểm tra env vars, build script, Node version, .gitignore, secret leak trước khi deploy. | `steps/step-02-pre-deploy-checklist.md` |
| 3 | Repo setup | Init git nếu chưa, push lên GitHub – tiền đề để platform integrate qua webhook. | `steps/step-03-repo-setup.md` |
| 4 | Configure platform | Tạo project trên platform, link với GitHub repo, khai env vars, set build command. | `steps/step-04-configure-platform.md` |
| 5 | Trigger first deploy | Trigger deploy đầu tiên + theo dõi build log, debug nếu fail. | `steps/step-05-trigger-deploy.md` |
| 6 | Verify URL + smoke test | Mở URL public, kiểm tra trang chính + flow quan trọng nhất, đảm bảo HTTPS xanh. | `steps/step-06-verify-url.md` |
| 7 | Domain custom + HTTPS | Trỏ domain riêng về platform, đợi HTTPS, verify. | `steps/step-07-custom-domain.md` |
| 8 | Setup analytics tối thiểu | Bật analytics free (Vercel Analytics / Plausible / GA4) để đo traffic thật. | `steps/step-08-setup-analytics.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{output_folder}/deploy-log/`.
- <project>-<env>.md – nhật ký deploy: platform, project ID, URL, env vars (tên), build command, lần deploy gần nhất.
- (tùy chọn) dns-config.md – nếu có domain custom: DNS record cần khai + status.
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Build local fail trước khi deploy**: STOP – gọi `vibekit-go-roi` chẩn đoán build error trước.
- **.env file đã commit lên GitHub**: CẢNH BÁO ĐỎ – đề xuất rotate ngay tất cả secret + xoá history file (`git filter-repo --path .env --invert-paths`).
- **Deploy fail 2 lần liên tiếp cùng error**: BẮT BUỘC gọi `vibekit-go-roi` mode deep-debug, không retry mò.
- **DNS không propagate sau 24h**: Kiểm tra TTL của record, dùng dnschecker.org check global propagation, có thể provider DNS bị cache.
- **HTTPS không issue sau khi DNS propagate**: Verify domain ownership trên platform, đôi khi cần delete + re-add domain.
- **User không có account platform**: Hướng dẫn đăng ký free, KHÔNG yêu cầu thẻ tín dụng cho 4 platform trong scope skill này.
- **Free tier vượt quota**: Cảnh báo trước, gợi ý upgrade plan hoặc switch sang platform khác phù hợp hơn.

## Gợi ý chuyển tiếp

- `vibekit-tich-hop-database`
- `vibekit-tich-hop-auth`
- `vibekit-go-roi`

## Liên Kết Skill (Mesh)

**Gợi ý dùng skill khác (cùng cụm):**
- `@vibekit-go-roi` — khi: Deploy fail, cần điều tra lỗi build/config
- **Cách làm (handoff minh bạch)**: KHÔNG tự chạy ngầm skill khác. Khi gặp tình huống trên, NÓI cho user biết và đề nghị họ gõ `@<tên-skill>` để mở skill đó, rồi quay lại tiếp tục. AI chỉ gợi ý, user là người kích hoạt.

**Bước tiếp theo sang việc khác (gõ để mở):**
- `@vibekit-video-ugc` [cụm marketing] — khi: App đã deploy live, muốn tạo video quảng bá sản phẩm
- `@vibekit-tao-pitch-deck` [cụm marketing] — khi: App đã chạy, cần pitch deck gọi vốn/giới thiệu
- Đề nghị user gõ `@<tên-skill>` khi muốn chuyển sang bước này. Không tự chạy.

<!-- vbk-wm: 717a6f0475080977 · edd67ebc -->
