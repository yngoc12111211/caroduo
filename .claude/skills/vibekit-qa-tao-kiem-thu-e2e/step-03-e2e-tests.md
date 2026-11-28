# Bước 3: Generate E2E Tests

## Mục Tiêu

Sinh test cho user workflow nếu có UI.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Nếu thiếu input bắt buộc cho artifact, dừng và yêu cầu user bổ sung trước khi viết.
- 📄 Output phải có frontmatter đầy đủ + đường dẫn lưu chính xác.
- ✅ Mọi field trong template phải được điền hoặc đánh dấu N/A có lý do – không bỏ trống lặng lẽ.

## Ranh Giới Ngữ Cảnh

- Không gộp nhiều artifact vào một file trừ khi schema đã khai báo gộp.
- Step này không thay đổi runtime state, chỉ ghi file ra đĩa.

## Trình Tự Hành Động

### 1. Test scenarios

Happy path workflow: user click + form fill + navigation.
Critical error path: invalid input + network error.
1-2 edge case theo Dev Notes story (nếu có).

### 2. Best practice

Semantic locator (role/label/text) – tránh CSS dễ fail.
Assert kết quả hiển thị (visible text, URL, state).
Linear + simple test – không nested setup phức tạp.
Follow pattern dự án.

## Tiêu Chí Hoàn Tất Bước

- [ ] E2E test files tạo + lưu.
- [ ] User đã được thông báo đường dẫn artifact + cấu trúc nội dung.
- [ ] File đã ghi tại đường dẫn đúng + có frontmatter đủ field.

<!-- vbk-wm: 717a6f0475080977 · 5335736e -->
