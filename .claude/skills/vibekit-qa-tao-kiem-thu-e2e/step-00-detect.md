# Bước 0: Detect Test Framework

## Mục Tiêu

Phát hiện framework hiện có hoặc đề xuất framework.

## Quy Tắc Thực Thi Bắt Buộc

- 📐 Mọi đánh giá phải dựa trên bằng chứng trích dẫn từ artifact, không cảm tính.
- ⚖️ Khi nghi ngờ Pass vs Partial, chọn Partial – bảo thủ hơn dễ dãi.
- 🚫 Không tự sửa artifact ở stage này; chỉ phát hiện và ghi nhận.

## Ranh Giới Ngữ Cảnh

- Không sửa artifact gốc ở step này – chỉ ghi finding.
- Đánh giá ở step này có giới hạn theo chiều đã khai báo, không lan sang chiều khác.

## Trình Tự Hành Động

### 1. Check package.json

Tìm: playwright / jest / vitest / cypress / @testing-library / mocha.
Tìm: pytest / unittest (Python) / go test / cargo test.

### 2. Check existing test files

Pattern + structure để follow.
Naming convention (`*.test.*` / `*.spec.*` / `tests/`).

### 3. Nếu chưa có

Phân tích loại dự án (React / Vue / Node API / Go / Python).
Search online / suggest framework hiện đại cho stack.
Đề xuất + hỏi user xác nhận.

## Tiêu Chí Hoàn Tất Bước

- [ ] Framework xác định.
- [ ] Score đã được ghi vào runtime state cho step tổng hợp dùng.
- [ ] Mọi finding có vị trí cụ thể (file:line hoặc section) trong artifact gốc.

<!-- vbk-wm: 717a6f0475080977 · 0747c254 -->
