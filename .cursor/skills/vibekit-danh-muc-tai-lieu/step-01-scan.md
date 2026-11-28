# Bước 1: Scan Folder

## Mục Tiêu

List file + subfolder trong target.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Nếu thiếu input bắt buộc cho artifact, dừng và yêu cầu user bổ sung trước khi viết.
- 📄 Output phải có frontmatter đầy đủ + đường dẫn lưu chính xác.
- ✅ Mọi field trong template phải được điền hoặc đánh dấu N/A có lý do – không bỏ trống lặng lẽ.

## Ranh Giới Ngữ Cảnh

- Step này không thay đổi runtime state, chỉ ghi file ra đĩa.
- Không gộp nhiều artifact vào một file trừ khi schema đã khai báo gộp.

## Trình Tự Hành Động

### 1. Hỏi target

Path folder cần index (nếu chưa truyền).

### 2. Verify

Folder tồn tại + accessible.
Write permission để tạo index.md.
Lỗi → DỪNG.

### 3. List

Tất cả file + subfolder.
Skip hidden (`.` prefix) trừ khi user request.

## Tiêu Chí Hoàn Tất Bước

- [ ] File + subfolder list.
- [ ] File đã ghi tại đường dẫn đúng + có frontmatter đủ field.
- [ ] User đã được thông báo đường dẫn artifact + cấu trúc nội dung.

<!-- vbk-wm: 717a6f0475080977 · 1ca01a75 -->
