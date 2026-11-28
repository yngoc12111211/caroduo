# Bước 1: Identify Feature

## Mục Tiêu

User chỉ định feature/scope cần test.

## Quy Tắc Thực Thi Bắt Buộc

- 🔍 Mọi giả định về dữ liệu đầu vào phải được xác nhận bằng đối thoại, không tự suy ra.
- 📂 Khi user không cung cấp đường dẫn, dùng default + thông báo rõ – không im lặng.
- ⏸️ Nếu thiếu input bắt buộc, dừng và đưa ra danh sách câu hỏi gọn (≤ 3 câu/lần).

## Ranh Giới Ngữ Cảnh

- Không tự đoán trường còn thiếu; nếu thiếu, ghi vào danh sách hỏi user.
- Step này CHỈ thu thập input – không bắt đầu thực thi nội dung skill.

## Trình Tự Hành Động

### 1. Hỏi

Tên feature/component cụ thể?
Folder cần quét (vd `src/components/`)?
Hoặc auto-discover trong codebase?

### 2. Auto-discover

Quét recent git changes nếu user không rõ.
Hoặc folder source mới.

## Tiêu Chí Hoàn Tất Bước

- [ ] Feature/scope rõ.
- [ ] Default đã được áp dụng cho input tuỳ chọn nếu user không cung cấp.
- [ ] Mọi input bắt buộc đã được xác nhận hoặc đánh dấu cần hỏi.

<!-- vbk-wm: 717a6f0475080977 · 857a1358 -->
