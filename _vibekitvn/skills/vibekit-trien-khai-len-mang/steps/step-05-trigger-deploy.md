# Bước 5: Trigger First Deploy

## Mục Tiêu

Trigger deploy đầu tiên + theo dõi build log realtime. Nếu build pass → đi step 6 verify. Nếu fail → đọc log, đoán nguyên nhân, đề xuất fix hoặc gọi `vibekit-go-roi` để chẩn đoán sâu.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Nếu deploy fail 2 lần liên tiếp với cùng error → DỪNG, gọi `vibekit-go-roi` chẩn đoán.
- 🛑 KHÔNG retry deploy nếu chưa hiểu vì sao fail – đoán mò = mất thời gian.
- 📂 Capture build log đầy đủ vào deploy-log để sau này tra cứu.

## Trình Tự Hành Động

### 1. Trigger deploy (theo platform)

Vercel: `vercel --prod` (hoặc auto-deploy on push từ main).
Railway: `railway up`.
Render: dashboard tự deploy khi link xong + push, hoặc click 'Manual Deploy' → 'Deploy latest commit'.
Cloudflare Pages: tự deploy on push từ branch chính.

### 2. Theo dõi build log

Stream log realtime từ CLI (Vercel/Railway) hoặc dashboard (Render/Cloudflare).
Đếm thời gian deploy – nếu vượt 5 phút bất thường, có thể có vấn đề (network, lockfile, Node version).

### 3. Xử lý kết quả

Build PASS → URL được generate, đi step 6.
Build FAIL → đọc 50 dòng log cuối, tìm error message rõ nhất.
Common errors: missing env var, Node version mismatch, dependency install fail, build script error, output dir sai.

### 4. Đề xuất fix

Missing env var → quay lại step 4 thêm env.
Node version sai → cập nhật `engines.node` + commit + redeploy.
Dependency error → check lockfile, có thể cần xoá `package-lock.json` rồi push lại.
Build script lỗi → quay về local debug, dùng `vibekit-go-roi`.
Output dir sai → quay step 4 set lại.

### 5. Retry hoặc escalate

Sau khi fix, trigger deploy lại.
Nếu fix lần 1 không ăn → fix lần 2.
Fail lần 3 → BẮT BUỘC gọi `vibekit-go-roi` mode deep-debug.

## Cập Nhật Frontmatter Artifact

- Cập nhật `deploy-log` section 'Deploy attempts': mỗi attempt có timestamp, status (success/fail), build duration, error excerpt nếu fail.

## Tiêu Chí Hoàn Tất Bước

- [ ] Có ít nhất 1 deploy success.
- [ ] URL public đã được generate.
- [ ] Build log đã capture.

## Bước Tiếp Theo

Tải `steps/step-06-verify-url.md`.

<!-- vbk-wm: 717a6f0475080977 · 21879c1b -->
