# Bước 3: Generate Descriptions

## Mục Tiêu

Đọc nội dung file để sinh mô tả 3-10 từ chính xác.

## Quy Tắc Thực Thi Bắt Buộc

- 📋 ĐỌC nội dung – không đoán từ tên file.
- 📄 Output phải có frontmatter đầy đủ + đường dẫn lưu chính xác.

## Ranh Giới Ngữ Cảnh

- Step này không thay đổi runtime state, chỉ ghi file ra đĩa.
- Không gộp nhiều artifact vào một file trừ khi schema đã khai báo gộp.

## Trình Tự Hành Động

### 1. Mỗi file

Đọc 100-200 dòng đầu (đủ để hiểu mục đích).
Trích từ frontmatter `description` nếu có.
Hoặc trích từ heading H1 + 1-2 câu đầu.
Sinh mô tả 3-10 từ specific.

### 2. Examples

GOOD: 'Hướng dẫn cài đặt API client.'
BAD: 'File markdown' (quá generic).

## Tiêu Chí Hoàn Tất Bước

- [ ] Mọi file có description specific.
- [ ] File đã ghi tại đường dẫn đúng + có frontmatter đủ field.
- [ ] User đã được thông báo đường dẫn artifact + cấu trúc nội dung.

<!-- vbk-wm: 717a6f0475080977 · d3f0a675 -->
