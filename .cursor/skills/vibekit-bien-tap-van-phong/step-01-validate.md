# Bước 1: Validate Inputs

## Mục Tiêu

Verify content + reader_type + load style_guide nếu có.

## Quy Tắc Thực Thi Bắt Buộc

- 🔍 Mọi giả định về dữ liệu đầu vào phải được xác nhận bằng đối thoại, không tự suy ra.
- 📂 Khi user không cung cấp đường dẫn, dùng default + thông báo rõ – không im lặng.
- ⏸️ Nếu thiếu input bắt buộc, dừng và đưa ra danh sách câu hỏi gọn (≤ 3 câu/lần).

## Ranh Giới Ngữ Cảnh

- Không tự đoán trường còn thiếu; nếu thiếu, ghi vào danh sách hỏi user.
- Step này CHỈ thu thập input – không bắt đầu thực thi nội dung skill.

## Trình Tự Hành Động

### 1. Inputs

**content** (bắt buộc).
**style_guide** (tuỳ chọn) – ghi đè rule chung trừ NỘI DUNG BẤT KHẢ XÂM PHẠM.
**reader_type** (humans / llm, default humans).

### 2. Validate

Content < 3 từ → DỪNG: 'Content quá ngắn (≥ 3 từ).'
reader_type lạ → DỪNG: 'Phải humans hoặc llm.'
Note code blocks / frontmatter / structural markup để skip.

## Tiêu Chí Hoàn Tất Bước

- [ ] Inputs valid + skip list.
- [ ] Default đã được áp dụng cho input tuỳ chọn nếu user không cung cấp.
- [ ] Mọi input bắt buộc đã được xác nhận hoặc đánh dấu cần hỏi.

<!-- vbk-wm: 717a6f0475080977 · 55bfc048 -->
