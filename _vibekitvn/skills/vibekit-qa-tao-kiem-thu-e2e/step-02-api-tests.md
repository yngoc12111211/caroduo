# Bước 2: Generate API Tests

## Mục Tiêu

Sinh test cho API endpoint/service nếu áp dụng.

## Quy Tắc Thực Thi Bắt Buộc

- 📄 Output phải có frontmatter đầy đủ + đường dẫn lưu chính xác.
- ✅ Mọi field trong template phải được điền hoặc đánh dấu N/A có lý do – không bỏ trống lặng lẽ.
- 🛑 Nếu thiếu input bắt buộc cho artifact, dừng và yêu cầu user bổ sung trước khi viết.

## Ranh Giới Ngữ Cảnh

- Step này không thay đổi runtime state, chỉ ghi file ra đĩa.
- Không gộp nhiều artifact vào một file trừ khi schema đã khai báo gộp.

## Trình Tự Hành Động

### 1. Test cases per endpoint

Status code 200 + response structure validation.
Status code 400 (bad request) + error message.
Status code 404 (not found).
Status code 500 (server error) – mock nếu cần.
Edge case: empty body, oversize, special characters.

### 2. Pattern follow

Dùng pattern + framework đã detect ở Bước 0.

## Tiêu Chí Hoàn Tất Bước

- [ ] Test files API tạo + lưu.
- [ ] File đã ghi tại đường dẫn đúng + có frontmatter đủ field.
- [ ] User đã được thông báo đường dẫn artifact + cấu trúc nội dung.

<!-- vbk-wm: 717a6f0475080977 · 6d81cc3f -->
