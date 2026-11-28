# Bước 1: Nhận Diff và Đọc Context

## Mục Tiêu

Nhận diff, sau đó đọc các file liên quan để hiểu đủ context. Mục tiêu đọc context **không phải để bào chữa** cho code mới — mà để biết hệ thống kỳ vọng gì, từ đó tìm được những gì code mới có thể phá vỡ.

## Quy Tắc Thực Thi Bắt Buộc

- 📋 Đọc diff trước, sau đó mới đọc context — không ngược lại.
- 🎯 Đọc có chọn lọc: chỉ đọc file liên quan trực tiếp đến code đã thay đổi.
- 🔍 Tư duy adversarial: đọc để tìm cách phá, không phải để hiểu ý định.

## Trình Tự Hành Động

### 1. Nhận và parse diff

Nhận diff từ user (unified format). Extract:
- `files_changed[]`: danh sách file bị sửa
- `functions_modified[]`: tên function/method đã thay đổi (từ hunk headers)
- `new_dependencies[]`: import/require mới được thêm

### 2. Xác định context cần đọc

Từ `files_changed[]`, xác định:

**Đọc bắt buộc:**
- Các file được import bởi code mới thêm
- Interface/type definition của các type được dùng trong diff
- Schema database nếu diff chứa query

**Đọc nếu có:**
- Test file hiện tại của file bị sửa (để biết test đang cover gì)
- Config file liên quan (auth config, DB config nếu diff động vào connection)

**Không đọc:**
- File không liên quan trực tiếp
- Spec/PRD (không muốn bị bias bởi "ý định")
- Commit history

### 3. Build mental model

Từ diff + context vừa đọc, xác định:

- **Invariants**: Điều gì phải luôn đúng trong system trước khi diff này?
- **Assumptions**: Code mới giả định điều gì về input, state, environment?
- **Boundaries**: Code mới thay đổi API contract, DB schema, hay event format không?

## Tiêu Chí Hoàn Tất Bước

- [ ] Diff đã parse, files_changed[] và functions_modified[] đã xác định.
- [ ] Context files liên quan đã đọc.
- [ ] invariants[], assumptions[], boundaries[] đã xác định sơ bộ.

<!-- vbk-wm: 717a6f0475080977 · fe6610ee -->
