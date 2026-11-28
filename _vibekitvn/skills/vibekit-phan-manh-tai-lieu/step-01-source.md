# Bước 1: Lấy Source Document

## Mục Tiêu

Verify file path + readable + markdown.

## Quy Tắc Thực Thi Bắt Buộc

- ✅ Mọi field trong template phải được điền hoặc đánh dấu N/A có lý do – không bỏ trống lặng lẽ.
- 🛑 Nếu thiếu input bắt buộc cho artifact, dừng và yêu cầu user bổ sung trước khi viết.
- 📄 Output phải có frontmatter đầy đủ + đường dẫn lưu chính xác.

## Ranh Giới Ngữ Cảnh

- Step này không thay đổi runtime state, chỉ ghi file ra đĩa.
- Không gộp nhiều artifact vào một file trừ khi schema đã khai báo gộp.

## Trình Tự Hành Động

### 1. Hỏi user

Path tài liệu nguồn (nếu chưa truyền).

### 2. Verify

File tồn tại + readable.
Extension `.md`.
Lỗi → DỪNG với message rõ.

## Tiêu Chí Hoàn Tất Bước

- [ ] Source path valid.
- [ ] File đã ghi tại đường dẫn đúng + có frontmatter đủ field.
- [ ] User đã được thông báo đường dẫn artifact + cấu trúc nội dung.

<!-- vbk-wm: 717a6f0475080977 · 5c730447 -->
