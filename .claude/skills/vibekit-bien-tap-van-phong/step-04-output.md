# Bước 4: Output Bảng 3 Cột

## Mục Tiêu

Output bảng | Văn bản gốc | Văn bản sửa | Thay đổi |.

## Quy Tắc Thực Thi Bắt Buộc

- 📄 Output phải có frontmatter đầy đủ + đường dẫn lưu chính xác.
- ✅ Mọi field trong template phải được điền hoặc đánh dấu N/A có lý do – không bỏ trống lặng lẽ.
- 🛑 Nếu thiếu input bắt buộc cho artifact, dừng và yêu cầu user bổ sung trước khi viết.

## Ranh Giới Ngữ Cảnh

- Không gộp nhiều artifact vào một file trừ khi schema đã khai báo gộp.
- Step này không thay đổi runtime state, chỉ ghi file ra đĩa.

## Trình Tự Hành Động

### 1. Format

```markdown
| Văn bản Gốc | Văn bản Sửa đổi | Thay đổi |
|---|---|---|
| <gốc> | <sửa> | <giải thích> |
```

### 2. Trường hợp clean

Nếu không có vấn đề: output 'Không phát hiện vấn đề biên tập.'

### 3. Quy tắc

User quyết định áp gợi ý nào – KHÔNG tự sửa.
Mỗi gợi ý phải có lý do specific.

## Tiêu Chí Hoàn Tất Bước

- [ ] Bảng output hoặc 'không phát hiện vấn đề'.
- [ ] User đã được thông báo đường dẫn artifact + cấu trúc nội dung.
- [ ] File đã ghi tại đường dẫn đúng + có frontmatter đủ field.

<!-- vbk-wm: 717a6f0475080977 · c96cf740 -->
