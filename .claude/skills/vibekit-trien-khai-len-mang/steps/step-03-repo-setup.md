# Bước 3: Repo Setup

## Mục Tiêu

Đảm bảo code đã ở trên GitHub (tiền đề để platform tích hợp qua webhook + auto-deploy on push). Init git nếu chưa, tạo remote nếu chưa, push lên.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 BẮT BUỘC verify .gitignore từ bước 2 trước khi push lần đầu.
- 🛑 KHÔNG force push lên remote đã có code mà không xác nhận user.
- ⚠️ Repo nên public hoặc private – hỏi user lựa chọn theo nhu cầu.

## Trình Tự Hành Động

### 1. Init git nếu chưa

Chạy `git status` – nếu báo 'not a git repository' → `git init`.
Confirm branch chính: `git branch -M main`.
Add + commit ban đầu: `git add . && git commit -m 'chore: initial commit before deploy'`.

### 2. Tạo GitHub repo

Hỏi user: tên repo (default = `{project_name}`), public hay private.
Nếu user có GitHub CLI (`gh`): `gh repo create <name> --<public|private> --source=. --push`.
Nếu không: hướng dẫn user vào github.com/new, tạo empty repo, copy URL, rồi `git remote add origin <url> && git push -u origin main`.

### 3. Verify push thành công

Mở URL repo trên GitHub, confirm code đã lên.
Confirm `.env*` (trừ example) KHÔNG xuất hiện trong file list.

### 4. Setup branch protection (optional)

Beginner mode: skip step này.
Intermediate+: gợi ý branch protection cho `main` để force PR review trước merge.

## Cập Nhật Frontmatter Artifact

- Cập nhật `deploy-log` section 'Repo': URL repo, branch chính, public/private, latest commit SHA.

## Tiêu Chí Hoàn Tất Bước

- [ ] Code đã trên GitHub (URL valid, có thể truy cập).
- [ ] Branch chính = `main` (hoặc branch user chọn).
- [ ] .env không leak.

## Bước Tiếp Theo

Tải `steps/step-04-configure-platform.md`.

<!-- vbk-wm: 717a6f0475080977 · ae5b5db1 -->
