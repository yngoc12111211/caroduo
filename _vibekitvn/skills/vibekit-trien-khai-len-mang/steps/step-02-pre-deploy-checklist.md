# Bước 2: Pre-Deploy Checklist

## Mục Tiêu

Kiểm tra trước khi deploy: env vars cần khai, build script có chạy được không, Node version đủ, `.gitignore` có chặn secret không, có dirty commit chưa push không. Mục đích là tránh deploy fail vì lý do đơn giản.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG đi tiếp nếu phát hiện secret leak (`.env` không có trong .gitignore + đã commit).
- 🛑 KHÔNG đi tiếp nếu build local không chạy được – fix trước (gọi `vibekit-go-roi` nếu cần).
- 📂 Đọc thật `.env`, `.env.local`, `.env.production` để liệt kê env vars cần khai trên platform.

## Trình Tự Hành Động

### 1. Liệt kê env vars

Đọc `.env`, `.env.local`, `.env.production` (nếu tồn tại).
Liệt kê tên biến (KHÔNG ghi giá trị vào output).
Phân loại: PUBLIC (NEXT_PUBLIC_*, VITE_*, PUBLIC_*) – an toàn để bundle vào FE; SECRET – chỉ dùng BE.
Đọc code grep để check biến nào thực sự được dùng – cảnh báo nếu khai trong .env mà code không dùng (lãng phí).

### 2. Kiểm tra build script

Xem `package.json scripts.build`.
Chạy `npm run build` (hoặc tương đương) ở local để confirm build local pass.
Nếu build local fail: STOP, đề xuất gọi `vibekit-go-roi` trước. Không đi tiếp.
Nếu build pass: ghi nhận build command vào deploy-log.

### 3. Kiểm tra Node version

Đọc `package.json engines.node` (nếu có) hoặc `.nvmrc`.
Nếu thiếu: đề xuất thêm `engines: { node: '>=20' }` để platform pick đúng version.
Cảnh báo nếu version local khác version sẽ chạy trên platform.

### 4. Check .gitignore + secret leak

Đọc `.gitignore`, confirm có chặn `.env*` (trừ `.env.example`), `node_modules`, `.next/`, `dist/`, `build/`.
Chạy `git ls-files | grep -E '\.env(\.|$)' | grep -v example` – nếu có file env nào đã commit → CẢNH BÁO ĐỎ + đề xuất rotate key + xoá history (gợi ý `git filter-repo`).

### 5. Check dirty state

Chạy `git status`.
Nếu có thay đổi chưa commit: đề xuất commit/stash trước khi deploy để đảm bảo platform deploy đúng version.

## Cập Nhật Frontmatter Artifact

- Cập nhật `deploy-log` section 'Pre-deploy checklist': env vars list, build command, Node version, gitignore status, dirty state.

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã liệt kê env vars + phân loại public/secret.
- [ ] Đã chạy `npm run build` local thành công.
- [ ] Đã xác nhận `engines.node` hoặc `.nvmrc`.
- [ ] Đã verify .gitignore không leak secret.
- [ ] Đã giải quyết dirty state.

## Bước Tiếp Theo

Tải `steps/step-03-repo-setup.md`.

<!-- vbk-wm: 717a6f0475080977 · 0b67514c -->
