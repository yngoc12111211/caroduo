# Bước 1: Nhận và Parse Diff

## Mục Tiêu

Nhận diff input từ user, validate format, và chuẩn bị cho review. **Không đọc bất kỳ file nào khác trong project.**

## Quy Tắc Thực Thi Bắt Buộc

- 🚫 **TUYỆT ĐỐI không đọc file project** — không đọc source file gốc, không đọc spec, không đọc commit message, không đọc PR description.
- 📋 Chỉ làm việc với nội dung diff được cung cấp.
- ✅ Validate diff có đúng format không trước khi tiếp tục.

## Ranh Giới Ngữ Cảnh

- Bước này CHỈ đọc diff input từ user — không đọc filesystem.
- "Không biết context" là đặc tính, không phải hạn chế.

## Trình Tự Hành Động

### 1. Nhận diff

User cung cấp diff theo một trong các cách:
- Paste trực tiếp vào chat (unified diff format)
- Cung cấp output của `git diff HEAD~1`, `git diff main`, hoặc tương đương

Nếu user chưa cung cấp diff:
```
Paste diff cần review vào đây.
Dùng: git diff HEAD~1  hoặc  git diff main..branch
```

### 2. Validate format

Kiểm tra diff có chứa các marker chuẩn:
- `--- a/...` / `+++ b/...` (file paths)
- `@@` hunk headers
- Dòng `+` (thêm) và `-` (xóa)

Nếu format không hợp lệ:
```
Diff không đúng format. Cần unified diff format.
Chạy: git diff --unified=3 HEAD~1
```

### 3. Parse thống kê

Từ diff, extract:
- **files_changed[]**: danh sách file bị thay đổi
- **total_additions**: số dòng thêm
- **total_deletions**: số dòng xóa
- **hunk_count**: số hunk

In summary ngắn:
```
📋 Diff nhận được: [N] file, +[X] -[Y] dòng
   Files: [list]
   Bắt đầu blind review...
```

## Tiêu Chí Hoàn Tất Bước

- [ ] Diff đã nhận và format hợp lệ.
- [ ] files_changed[], total_additions, total_deletions đã xác định.
- [ ] Chưa đọc bất kỳ file project nào.

<!-- vbk-wm: 717a6f0475080977 · fe5f2fef -->
