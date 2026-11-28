# Bước 3: Execute Sharding

## Mục Tiêu

Run npx explode + capture output.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Nếu thiếu input bắt buộc cho artifact, dừng và yêu cầu user bổ sung trước khi viết.
- 📄 Output phải có frontmatter đầy đủ + đường dẫn lưu chính xác.
- ✅ Mọi field trong template phải được điền hoặc đánh dấu N/A có lý do – không bỏ trống lặng lẽ.

## Ranh Giới Ngữ Cảnh

- Step này không thay đổi runtime state, chỉ ghi file ra đĩa.
- Không gộp nhiều artifact vào một file trừ khi schema đã khai báo gộp.

## Trình Tự Hành Động

### 1. Notify start

Báo user 'Bắt đầu phân mảnh...'

### 2. Run command

```bash
npx @kayvan/markdown-tree-parser explode <source> <target>
```

### 3. Capture output

Stdout + stderr.
Exit code.
Lỗi → DỪNG hiển thị lỗi cho user.

## Tiêu Chí Hoàn Tất Bước

- [ ] Command success.
- [ ] File đã ghi tại đường dẫn đúng + có frontmatter đủ field.
- [ ] User đã được thông báo đường dẫn artifact + cấu trúc nội dung.

<!-- vbk-wm: 717a6f0475080977 · 84d4297c -->
