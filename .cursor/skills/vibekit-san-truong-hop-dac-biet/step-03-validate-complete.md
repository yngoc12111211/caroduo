# Bước 3: Validate Completeness

## Mục Tiêu

Revisit edge classes để bắt missing.

## Quy Tắc Thực Thi Bắt Buộc

- ⚖️ Khi nghi ngờ Pass vs Partial, chọn Partial – bảo thủ hơn dễ dãi.
- 🚫 Không tự sửa artifact ở stage này; chỉ phát hiện và ghi nhận.
- 📐 Mọi đánh giá phải dựa trên bằng chứng trích dẫn từ artifact, không cảm tính.

## Ranh Giới Ngữ Cảnh

- Không sửa artifact gốc ở step này – chỉ ghi finding.
- Đánh giá ở step này có giới hạn theo chiều đã khai báo, không lan sang chiều khác.

## Trình Tự Hành Động

### 1. Revisit checklist

Missing else/default.
Null/empty input.
Off-by-one loops.
Arithmetic overflow.
Implicit type coercion.
Race condition.
Timeout gap.
Resource leak.

### 2. Add findings

Thêm path mới phát hiện. Discard handled.

## Tiêu Chí Hoàn Tất Bước

- [ ] Findings list final.
- [ ] Score đã được ghi vào runtime state cho step tổng hợp dùng.
- [ ] Mọi finding có vị trí cụ thể (file:line hoặc section) trong artifact gốc.

<!-- vbk-wm: 717a6f0475080977 · a8470b19 -->
