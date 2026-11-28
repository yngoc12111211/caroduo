# Bước 4: Configure Platform

## Mục Tiêu

Tạo project trên platform đã chọn, link với GitHub repo, khai env vars, set build command + output directory. Đây là bước nhiều click nhất – beginner mode hướng dẫn từng click.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Env vars sensitive user TỰ paste giá trị vào dashboard platform, AI KHÔNG đọc/ghi giá trị.
- 🛑 KHÔNG bật 'auto-deploy from main' nếu user chưa hiểu hậu quả (mỗi push = deploy production).
- 📂 Lưu project ID + organization slug vào deploy-log để lần deploy sau dùng lại.

## Trình Tự Hành Động

### 1. Cài CLI platform (nếu cần)

Vercel: `npm i -g vercel` rồi `vercel login`.
Railway: `npm i -g @railway/cli` rồi `railway login`.
Render: chủ yếu dùng dashboard, không bắt buộc CLI.
Cloudflare: `npm i -g wrangler` rồi `wrangler login`.
Confirm với user trước khi cài (nếu chưa có).

### 2. Tạo project + link repo (mode vercel)

Trong project root: `vercel link` → chọn org → tạo project mới name = `{project_name}`.
Hoặc dashboard: vercel.com/new → import GitHub repo → đặt name.
Vercel tự detect framework + build command. Confirm với user.

### 3. Tạo project + link repo (mode railway)

`railway login` rồi `railway init` trong project root.
`railway link` chọn project.
Add service: `railway add` chọn template hoặc empty.
Nếu cần Postgres: `railway add postgres` → tự sinh DATABASE_URL.

### 4. Tạo project + link repo (mode render)

Vào dashboard.render.com → New → Web Service.
Chọn 'Build and deploy from a Git repository' → connect GitHub → chọn repo.
Set: Name = `{project_name}`, Build Command = command từ bước 2, Start Command = `npm start` hoặc tương đương.
Free plan: chọn Free tier (cảnh báo cold start 15 phút).

### 5. Tạo project + link repo (mode cloudflare-pages)

Vào dash.cloudflare.com → Pages → Create a project → Connect to Git → chọn repo.
Project name = `{project_name}`.
Framework preset: tự detect, confirm.
Build command + output dir: Cloudflare gợi ý theo framework.

### 6. Khai env vars

Show user list env vars cần khai (từ deploy-log bước 2).
Hướng dẫn user paste từng biến vào dashboard platform: Settings → Environment Variables.
AI KHÔNG đọc giá trị, chỉ confirm tên biến đã được paste.
Beginner mode: hướng dẫn chụp ảnh dashboard để verify đã khai đủ.

> **Nếu bạn mới bắt đầu (chế độ Giải thích kỹ):**
> - ENV var (biến môi trường) = các thông số cấu hình để bên ngoài code, ví dụ mật khẩu database, API key. Để ngoài để khỏi lộ trong code và đổi được mà không sửa code.
> - Vì sao bạn TỰ paste mà AI không làm hộ? Vì đây là giá trị bí mật — AI cố ý không đọc/ghi để bảo vệ bạn. Bạn dán thẳng vào dashboard của platform.
> - Build command = lệnh để platform 'đóng gói' app trước khi chạy (vd `npm run build`). Thường platform tự nhận đúng, mình chỉ cần xác nhận.
> - Nếu bạn không chắc đang ở đúng chỗ trên dashboard, cứ chụp màn hình, mình chỉ tiếp.

## Cập Nhật Frontmatter Artifact

- Cập nhật `deploy-log` section 'Platform config': platform, project ID/slug, build command, env vars list (tên, đã khai chưa), CLI version.

## Tiêu Chí Hoàn Tất Bước

- [ ] Project đã tạo trên platform.
- [ ] Đã link GitHub repo.
- [ ] Build command đã set.
- [ ] Tất cả env vars cần thiết đã được user paste vào platform.

## Bước Tiếp Theo

Tải `steps/step-05-trigger-deploy.md`.

<!-- vbk-wm: 717a6f0475080977 · b9f04713 -->
