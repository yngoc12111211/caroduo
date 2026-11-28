# Bước 2: Tải Ngữ Cảnh

## Mục Tiêu

Đọc các file + lịch sử git có liên quan đến vùng lỗi. Mục đích là hiểu code state hiện tại + thay đổi gần nhất, để bước sau đoán hypothesis có cơ sở.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG đề xuất fix khi chưa đọc file thật. Đoán mò là cấm.
- 📂 Ưu tiên đọc các file xuất hiện trong stack trace + 3 commit gần nhất.
- 🔍 Nếu là dependency error → đọc cả `package.json`, lockfile, và `node_modules/<package>/package.json`.

## Trình Tự Hành Động

### 1. Trích file từ stack trace

Đọc các path file xuất hiện trong stack trace (lọc bỏ path từ node_modules trừ khi cần).
Mở các file đó, đọc đoạn code quanh dòng lỗi (±20 dòng).

### 2. Xem git log gần nhất

Chạy `git log --oneline -20` xem 20 commit gần nhất.
Chạy `git diff HEAD~3..HEAD` xem thay đổi 3 commit gần nhất – đây là nơi 80% lỗi sinh ra.
Nếu user xác nhận 'lỗi mới có sau commit X' → đọc kỹ diff của commit đó.

### 3. Kiểm tra dirty state

Chạy `git status` – nếu có file dirty chưa commit, ghi nhận vào debug session.
Nếu dirty → cảnh báo user: 'có thay đổi chưa save, lỗi có thể do code chưa commit'.

### 4. Quét môi trường liên quan

Nếu lỗi liên quan dependency: đọc `package.json` + `package-lock.json` (hoặc `yarn.lock`/`pnpm-lock.yaml`).
Nếu lỗi liên quan env: đọc `.env` (KHÔNG ghi giá trị vào debug-session, chỉ ghi tên biến).
Nếu lỗi build: đọc `next.config.js` / `vite.config.js` / `tsconfig.json` tuỳ stack.

## Cập Nhật Frontmatter Artifact

- Cập nhật `debug-session.md` section 'Ngữ cảnh': danh sách file đã đọc, commit gần nhất, dirty state, summary.

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã đọc file thật trong stack trace.
- [ ] Đã xem git log + diff gần nhất.
- [ ] Đã ghi nhận dirty state nếu có.
- [ ] Đã đọc config file liên quan loại lỗi.

## Bước Tiếp Theo

Tải `steps/step-03-tai-hien-loi.md`.

<!-- vbk-wm: 717a6f0475080977 · fa1e2cb3 -->
