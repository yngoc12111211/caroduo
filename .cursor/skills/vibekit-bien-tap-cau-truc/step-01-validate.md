# Bước 1: Validate Inputs

## Mục Tiêu

Xác minh content + đọc style_guide nếu có.

## Quy Tắc Thực Thi Bắt Buộc

- 🔍 Mọi giả định về dữ liệu đầu vào phải được xác nhận bằng đối thoại, không tự suy ra.
- 📂 Khi user không cung cấp đường dẫn, dùng default + thông báo rõ – không im lặng.
- ⏸️ Nếu thiếu input bắt buộc, dừng và đưa ra danh sách câu hỏi gọn (≤ 3 câu/lần).

## Ranh Giới Ngữ Cảnh

- Không tự đoán trường còn thiếu; nếu thiếu, ghi vào danh sách hỏi user.
- Step này CHỈ thu thập input – không bắt đầu thực thi nội dung skill.

## Trình Tự Hành Động

### 1. Inputs

**content** (bắt buộc): markdown / plain text / structured.
**style_guide** (tuỳ chọn): nếu có → ghi đè mọi nguyên tắc chung (trừ NỘI DUNG BẤT KHẢ XÂM PHẠM).
**purpose** (tuỳ chọn): vd 'API reference', 'tutorial'.
**target_audience** (tuỳ chọn).
**reader_type** (mặc định humans; hoặc llm).
**length_target** (tuỳ chọn): vd 'ngắn hơn 30%'.

### 2. Validate

Content rỗng → DỪNG: 'Content empty.'
reader_type không hợp lệ → DỪNG: 'reader_type phải là humans hoặc llm.'

## Tiêu Chí Hoàn Tất Bước

- [ ] Inputs valid + style_guide loaded nếu có.
- [ ] Default đã được áp dụng cho input tuỳ chọn nếu user không cung cấp.
- [ ] Mọi input bắt buộc đã được xác nhận hoặc đánh dấu cần hỏi.

<!-- vbk-wm: 717a6f0475080977 · f6349b51 -->
