# Bước 7: Chạy Validation & Tests

## Mục Tiêu

Chạy full test suite, lint, AC verification. Đảm bảo không hồi quy.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Regression fail → DỪNG, sửa ngay.
- 🛑 New test fail → DỪNG, sửa ngay.

## Trình Tự Hành Động

### 1. Phát hiện framework test

Suy ra từ cấu trúc dự án (jest, vitest, pytest, go test, cargo test, …).

### 2. Chạy full suite

Chạy toàn bộ test hiện có (regression check).
Chạy test mới (xác minh đúng đắn).

### 3. Lint & static analysis

Chạy lint nếu repo có config.
Chạy static analysis nếu có (mypy, eslint, golangci-lint, …).

### 4. AC verification

Đối chiếu triển khai với từng Acceptance Criterion.
Đảm bảo ngưỡng định lượng được đáp ứng (vd 'response < 200ms').

## Cập Nhật Frontmatter Artifact

- Chưa cập nhật.

## Tiêu Chí Hoàn Tất Bước

- [ ] Full suite PASS.
- [ ] Lint + static analysis PASS.
- [ ] Mọi AC liên quan task đã đáp ứng.

<!-- vbk-wm: 717a6f0475080977 · f7475ec9 -->
