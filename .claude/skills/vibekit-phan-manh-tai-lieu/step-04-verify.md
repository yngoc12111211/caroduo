# Bước 4: Verify Output

## Mục Tiêu

Kiểm folder có file shard + index.md.

## Quy Tắc Thực Thi Bắt Buộc

- 🚫 Không tự sửa artifact ở stage này; chỉ phát hiện và ghi nhận.
- 📐 Mọi đánh giá phải dựa trên bằng chứng trích dẫn từ artifact, không cảm tính.
- ⚖️ Khi nghi ngờ Pass vs Partial, chọn Partial – bảo thủ hơn dễ dãi.

## Ranh Giới Ngữ Cảnh

- Không sửa artifact gốc ở step này – chỉ ghi finding.
- Đánh giá ở step này có giới hạn theo chiều đã khai báo, không lan sang chiều khác.

## Trình Tự Hành Động

### 1. Check

List file trong target folder.
Verify `index.md` tồn tại.
Đếm số shard file.

### 2. Lỗi

Không có file → DỪNG: 'Sharding không tạo output.'

## Tiêu Chí Hoàn Tất Bước

- [ ] ≥ 1 shard + index.
- [ ] Score đã được ghi vào runtime state cho step tổng hợp dùng.
- [ ] Mọi finding có vị trí cụ thể (file:line hoặc section) trong artifact gốc.

<!-- vbk-wm: 717a6f0475080977 · 451665cd -->
