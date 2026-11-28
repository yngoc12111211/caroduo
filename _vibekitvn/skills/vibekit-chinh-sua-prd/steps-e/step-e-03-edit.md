# Bước E-3: Apply Edits

## Mục Tiêu

Thực hiện từng thay đổi theo plan đã duyệt + ghi changelog chi tiết.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Chỉ áp dụng đúng các thay đổi đã được user duyệt – không 'tiện tay' sửa thêm.
- 💾 Mỗi thay đổi đều ghi vào changelog.

## Trình Tự Hành Động

### 1. Áp dụng từng thay đổi theo thứ tự ưu tiên

High priority trước, Medium, Low sau.
Mỗi thay đổi: edit nội dung, giữ nguyên cấu trúc các section khác.
Nếu thêm section mới: đặt đúng vị trí theo template VIBEKIT.

### 2. Cập nhật cross-references

Nếu sửa AC: kiểm tra section khác có reference đến AC đó không, sync nội dung.
Nếu sửa scope: kiểm tra functional + NFR có còn nhất quán không.

### 3. Ghi Changelog

Thêm entry vào section `## Changelog` (tạo mới nếu chưa có):
  • `v{X.Y}-{date} – {user_name}`: 1 dòng tóm tắt mỗi thay đổi quan trọng.
  • Nếu thay đổi nhỏ: gộp thành 'Refine wording các section X, Y, Z'.

### 4. Cập nhật frontmatter

Thêm `'edit-{date}'` vào `stepsCompleted`.
Cập nhật `last_edited: {date}`.

### 5. Lưu file

Ghi đè PRD file.
Nếu user muốn diff: hiển thị diff giữa version cũ và mới.

## Cập Nhật Frontmatter Artifact

- PRD file: `stepsCompleted` thêm `'edit-{date}'`, `last_edited` cập nhật.

## Tiêu Chí Hoàn Tất Bước

- [ ] Mọi thay đổi trong plan đã áp dụng.
- [ ] Changelog đã ghi đầy đủ.
- [ ] Cross-references đã sync.

<!-- vbk-wm: 717a6f0475080977 · 22ed0058 -->
