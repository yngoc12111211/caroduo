# Bước E-2: Review & Improvement Plan

## Mục Tiêu

Đối chiếu PRD với prd-purpose + ý định sửa của user, đề xuất kế hoạch thay đổi có ưu tiên.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG áp dụng thay đổi ở bước này.
- 📋 Mọi đề xuất phải có lý do dẫn từ prd-purpose hoặc ý định user.

## Trình Tự Hành Động

### 1. Đối chiếu prd-purpose

Với mỗi tiêu chí trong `data/prd-purpose.md`: chấm `pass` / `partial` / `fail`.
Trích đoạn cụ thể trong PRD chứng minh mỗi đánh giá.

### 2. Map ý định user → section cần sửa

Liệt kê section sẽ ảnh hưởng + loại tác động (thêm / sửa / xoá).
Đánh dấu phần đụng tới scope (cảnh báo scope creep nếu mở rộng > 30% phạm vi cũ).

### 3. Tích hợp validation report (nếu có)

Trích các findings có severity High/Medium từ report.
Map vào section tương ứng trong PRD.

### 4. Đề xuất plan thay đổi

Liệt kê 5-15 thay đổi cụ thể.
Mỗi thay đổi: section, mô tả 1-2 câu, lý do (purpose hoặc user intent), ưu tiên (high/med/low), risk.
Cảnh báo nếu thay đổi mâu thuẫn với section khác.

### 5. Xác nhận với user

Hiển thị plan đầy đủ.
Hỏi: chấp nhận toàn bộ / chọn lọc / yêu cầu sửa plan?

> Plan này ổn? Phản hồi 'C' (Continue) để áp dụng, hoặc liệt kê các mục muốn bỏ/giữ.

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Chưa cập nhật PRD file.

## Tiêu Chí Hoàn Tất Bước

- [ ] Có scoresheet đối chiếu prd-purpose.
- [ ] Có plan thay đổi 5-15 mục được user duyệt.
- [ ] Đã ghi nhận risk + warning scope creep nếu có.

<!-- vbk-wm: 717a6f0475080977 · c2d27035 -->
