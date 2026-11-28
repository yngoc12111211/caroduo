# Bước 1: Receive Content

## Mục Tiêu

Load + identify type.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Empty content → DỪNG yêu cầu clarify.
- 🔍 Mọi giả định về dữ liệu đầu vào phải được xác nhận bằng đối thoại, không tự suy ra.

## Ranh Giới Ngữ Cảnh

- Step này CHỈ thu thập input – không bắt đầu thực thi nội dung skill.
- Không tự đoán trường còn thiếu; nếu thiếu, ghi vào danh sách hỏi user.

## Trình Tự Hành Động

### 1. Inputs

**content** (bắt buộc): diff / spec / story / doc / artifact.
**also_consider** (tuỳ chọn): areas thêm cần lưu ý.

### 2. Identify type

Diff / branch / uncommitted change / document / spec.

### 3. Empty

Content rỗng → DỪNG: 'Yêu cầu clarify nội dung cần review.'

## Tiêu Chí Hoàn Tất Bước

- [ ] Content + type rõ.
- [ ] Mọi input bắt buộc đã được xác nhận hoặc đánh dấu cần hỏi.
- [ ] Default đã được áp dụng cho input tuỳ chọn nếu user không cung cấp.

<!-- vbk-wm: 717a6f0475080977 · fbf874d2 -->
