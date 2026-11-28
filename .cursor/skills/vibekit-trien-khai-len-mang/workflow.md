# Workflow: Triển Khai Lên Mạng – Đưa App Từ Localhost Ra Public URL

## Mục Tiêu Workflow

Đưa app non-tech vibe coder từ localhost lên public URL có HTTPS + domain custom + analytics trong < 30 phút, với 4 platform option theo nhu cầu app.

## Biến Vận Hành

- `{project_name}`
- `{user_name}`
- `{communication_language}`
- `{document_output_language}`
- `{user_skill_level}`
- `{output_folder}`
- `{implementation_artifacts}`
- `{deploy_platform}`
- `{custom_domain}`

## Cầu Nối Theo Chế Độ

- Chế độ `vercel` → step-01 detect Next/Astro/Vite → step-02..08 dùng Vercel CLI/dashboard
- Chế độ `railway` → step-01 detect backend persistent → step-02..08 dùng Railway CLI
- Chế độ `render` → step-01 detect cron/worker need → step-02..08 dùng Render dashboard
- Chế độ `cloudflare-pages` → step-01 detect static/edge → step-02..08 dùng Wrangler/dashboard

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Detect framework + đề xuất platform

**Mục đích:** Đọc package.json + thư mục để chọn platform phù hợp.

**Tệp liên quan:**
- `steps/step-01-detect-framework.md`

**Điều kiện thoát:** Framework xác định + platform chọn + mode set.

### Giai đoạn 2: Pre-deploy checklist

**Mục đích:** Env vars, build script, Node version, gitignore, dirty state.

**Tệp liên quan:**
- `steps/step-02-pre-deploy-checklist.md`

**Điều kiện thoát:** Build local pass + checklist hoàn tất.

### Giai đoạn 3: Repo setup

**Mục đích:** Init git, push GitHub.

**Tệp liên quan:**
- `steps/step-03-repo-setup.md`

**Điều kiện thoát:** Code đã ở GitHub + .env không leak.

### Giai đoạn 4: Configure platform

**Mục đích:** Tạo project, link repo, khai env vars, set build command.

**Tệp liên quan:**
- `steps/step-04-configure-platform.md`

**Điều kiện thoát:** Project đã ready trên platform.

### Giai đoạn 5: Trigger first deploy

**Mục đích:** Deploy + theo dõi log + xử lý fail.

**Tệp liên quan:**
- `steps/step-05-trigger-deploy.md`

**Điều kiện thoát:** Có ít nhất 1 deploy success + URL được generate.

### Giai đoạn 6: Verify URL + smoke test

**Mục đích:** Mở URL, smoke test, check runtime log.

**Tệp liên quan:**
- `steps/step-06-verify-url.md`

**Điều kiện thoát:** HTTPS xanh + 3 smoke test pass.

### Giai đoạn 7: Domain custom + HTTPS

**Mục đích:** Trỏ domain, đợi DNS, verify HTTPS.

**Tệp liên quan:**
- `steps/step-07-custom-domain.md`

**Điều kiện thoát:** Domain custom hoạt động (hoặc skip nếu không có).

### Giai đoạn 8: Setup analytics tối thiểu

**Mục đích:** Bật analytics free + tổng kết.

**Tệp liên quan:**
- `steps/step-08-setup-analytics.md`

**Điều kiện thoát:** Analytics có data + deploy-log đầy đủ.

## Xử Lý Lỗi Trong Workflow

- **Build local fail** → Gọi `vibekit-go-roi` trước khi deploy.
- **.env leak** → Rotate key + xoá history.
- **Deploy fail 2 lần** → Gọi `vibekit-go-roi` deep-debug.
- **DNS không propagate** → Check TTL + dnschecker.org.

## Đầu Ra Workflow

- {output_folder}/deploy-log/<project>-<env>.md
- {output_folder}/deploy-log/dns-config.md (nếu có domain custom)
- URL public + HTTPS
- Analytics dashboard active

<!-- vbk-wm: 717a6f0475080977 · 5e7c6073 -->
