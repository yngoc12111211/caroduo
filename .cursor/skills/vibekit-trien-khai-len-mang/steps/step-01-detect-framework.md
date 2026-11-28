# Bước 1: Detect Framework + Đề Xuất Platform

## Mục Tiêu

Đọc `package.json` + cấu trúc thư mục để xác định framework chính + đặc điểm app (FE-only / BE / full-stack / static), từ đó đề xuất platform phù hợp nhất hoặc dùng platform user đã chọn ở `{deploy_platform}`.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG đoán framework dựa vào tên project – BẮT BUỘC đọc `package.json` dependencies.
- 🛑 KHÔNG ép user chuyển platform nếu họ đã có sẵn account/billing ở platform khác.
- 📂 Nếu detect được nhiều framework (vd monorepo) hỏi user app nào trong các app sẽ deploy.

## Trình Tự Hành Động

### 1. Đọc package.json

Mở `{implementation_artifacts}/package.json`.
Detect framework theo dependencies key: `next` → Next.js, `astro` → Astro, `vite` → Vite, `@sveltejs/kit` → SvelteKit, `nuxt` → Nuxt, `@remix-run/*` → Remix, `express`/`fastify`/`hono` → backend Node API.
Nếu chỉ có HTML/CSS/JS thuần (không `package.json` hoặc `package.json` không có framework dependency) → static site.

### 2. Đọc cấu trúc thư mục

Tìm các marker: `Dockerfile` → containerized, `Procfile` → Heroku-style, `pages/` hoặc `app/` → có route, `public/` → static asset.
Detect FE/BE: nếu có `pages/api/*` (Next.js) hoặc `routes/api/*` → full-stack. Nếu chỉ có UI route → FE-only.

### 3. Đề xuất platform

Nếu user đã set `{deploy_platform}` → dùng luôn, skip đề xuất.
Nếu Next.js / Astro / Vite / SvelteKit / Nuxt / Remix → đề xuất Vercel (default cho non-tech).
Nếu Node API + cần persistent process / cần Postgres → đề xuất Railway.
Nếu cần cron / worker / free generous → đề xuất Render.
Nếu static site / blog / muốn tốc độ VN tối ưu → đề xuất Cloudflare Pages.

### 4. Confirm với user

Show: 'Framework: <X>. Platform đề xuất: <Y>. Đồng ý dùng <Y> hay chọn khác? (vercel/railway/render/cloudflare-pages)'
DỪNG, đợi user xác nhận.

### 5. Ghi info vào deploy-log

Tạo `deploy-log/<project>-<env>.md` với section: Framework, Platform chọn, Loại app (FE/BE/full-stack/static).

## Cập Nhật Frontmatter Artifact

- Tạo file `deploy-log/<project>-<env>.md` với section đầu: Framework, Platform, Loại app, Mode.

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã detect framework chính.
- [ ] Đã chọn platform (user confirm hoặc dùng default).
- [ ] Đã tạo file deploy-log.
- [ ] Đã chọn mode tương ứng platform.

## Bước Tiếp Theo

Tải `steps/step-02-pre-deploy-checklist.md`.

<!-- vbk-wm: 717a6f0475080977 · 9528644e -->
