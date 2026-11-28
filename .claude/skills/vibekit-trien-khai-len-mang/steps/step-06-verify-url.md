# Bước 6: Verify URL + Smoke Test

## Mục Tiêu

Mở URL public, kiểm tra trang chính render đúng, HTTPS xanh, các flow quan trọng nhất hoạt động (login, gọi API, load data từ DB) – đảm bảo deploy không chỉ "build pass" mà còn "actually working".

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Build pass KHÔNG đồng nghĩa app chạy đúng – luôn smoke test trước khi tuyên bố thành công.
- 🛑 Nếu trang chính 500/404 → quay step 5 đọc log runtime.
- 📂 Smoke test ít nhất 3 flow trang chủ, 1 trang sâu, 1 action có gọi API/DB.

## Trình Tự Hành Động

### 1. Mở URL public

Lấy URL từ output của bước 5 (vd `https://abc.vercel.app`).
Mở trong browser. Beginner mode: hướng dẫn copy-paste vào browser.

### 2. Verify HTTPS

Confirm browser hiển thị ổ khoá xanh (HTTPS).
Nếu HTTP only hoặc warning về cert → cảnh báo, có thể domain config chưa xong, đợi 5-10 phút.

### 3. Smoke test trang chính

Load homepage → có render không, có lỗi console không.
Beginner mode: hướng dẫn mở DevTools (F12) tab Console xem error đỏ.

### 4. Smoke test flow quan trọng

Hỏi user: 3 luồng quan trọng nhất app này là gì? (vd login, tạo bài, xem dashboard)
Test thủ công từng luồng. Ghi pass/fail cho từng cái.
Nếu có flow fail → ghi rõ flow nào, error gì → có thể là env var thiếu hoặc DB chưa migrate trên prod.

### 5. Check runtime log

Vercel: `vercel logs` hoặc dashboard → Runtime Logs.
Railway: dashboard → Deployments → Logs.
Render: dashboard → service → Logs.
Cloudflare: dashboard → Pages → project → Functions → Logs.
Tìm error đỏ (status 500, exceptions). Nếu có → quay step 5 fix.

## Cập Nhật Frontmatter Artifact

- Cập nhật `deploy-log` section 'Verification': URL, HTTPS status, 3 smoke test result (pass/fail), runtime log issues.

## Tiêu Chí Hoàn Tất Bước

- [ ] Trang chủ render đúng + HTTPS xanh.
- [ ] 3 smoke test PASS (hoặc đã ghi rõ flow fail + fix).
- [ ] Runtime log không có error nghiêm trọng.

## Bước Tiếp Theo

Tải `steps/step-07-custom-domain.md`.

<!-- vbk-wm: 717a6f0475080977 · 85bf7053 -->
