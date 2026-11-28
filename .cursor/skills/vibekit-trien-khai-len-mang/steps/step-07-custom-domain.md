# Bước 7: Domain Custom + HTTPS

## Mục Tiêu

Trỏ domain riêng (vd `abc.com`) về platform, đợi DNS propagate, verify HTTPS được cấp tự động. Skip step này nếu user không có/không muốn domain custom – đi thẳng step 8.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Skip toàn bộ nếu `{custom_domain}` không có.
- 🛑 KHÔNG yêu cầu user mua domain – chỉ hướng dẫn nếu họ đã có.
- ⏱️ DNS propagate có thể mất 5 phút – 24h. Cảnh báo trước.

## Trình Tự Hành Động

### 1. Add domain trên platform

Vercel: dashboard project → Domains → Add → nhập `abc.com`.
Railway: project → Settings → Domains → Add Custom Domain.
Render: service → Settings → Custom Domains → Add.
Cloudflare Pages: project → Custom domains → Set up a custom domain.

### 2. Lấy DNS record cần khai

Platform sẽ show DNS record (A, CNAME, hoặc cả hai) cần khai ở provider domain.
Vercel cho apex (`abc.com`): A record trỏ về 76.76.21.21. Cho subdomain (`www.abc.com`): CNAME trỏ về `cname.vercel-dns.com`.
Capture exact record value vào deploy-log → user paste vào provider DNS.

### 3. Cấu hình DNS ở provider

Provider phổ biến VN: Tenten, Mắt Bão, P.A Việt Nam, Z.com. Quốc tế: Namecheap, Cloudflare, GoDaddy.
Hướng dẫn user vào provider DNS panel → add record A/CNAME đúng giá trị platform yêu cầu.
Beginner mode: vẽ sơ đồ text 'domain → DNS record → platform → app' để giải thích đường đi.

### 4. Verify DNS propagate

Chạy `nslookup abc.com` hoặc dùng dnschecker.org để xem record đã propagate chưa.
Đợi 5-30 phút (Vercel + Cloudflare thường nhanh; Render đôi khi lâu hơn).
Sau khi propagate: platform tự cấp HTTPS qua Let's Encrypt (vài phút).

### 5. Verify HTTPS

Mở `https://abc.com` → confirm ổ khoá xanh.
Nếu vẫn HTTP/cert warning sau 1h → check lại record, có thể trỏ sai.

## Cập Nhật Frontmatter Artifact

- Cập nhật `deploy-log` section 'Custom domain': domain, DNS records đã khai, propagate status, HTTPS issued at.
- Tạo file `dns-config.md` trong cùng folder ghi DNS records để lần sau migrate dễ.

## Tiêu Chí Hoàn Tất Bước

- [ ] Domain custom trỏ về platform.
- [ ] HTTPS đã issue + ổ khoá xanh.
- [ ] File `dns-config.md` đã tạo.

## Bước Tiếp Theo

Tải `steps/step-08-setup-analytics.md`.

<!-- vbk-wm: 717a6f0475080977 · 8697bb01 -->
