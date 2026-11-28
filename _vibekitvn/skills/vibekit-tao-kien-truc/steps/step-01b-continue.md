# Bước 1b: Resume Workflow

## Mục Tiêu

Tiếp tục workflow đã có – nạp lại trạng thái, xác định step kế tiếp.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Chỉ chạy nếu artifact đã có frontmatter `stepsCompleted` chưa đầy đủ.

## Trình Tự Hành Động

### 1. Đọc artifact hiện hành

Đọc HOÀN CHỈNH frontmatter + body.
Trích `stepsCompleted` để biết step nào đã xong.

### 2. Tóm tắt cho user

Đã hoàn thành: liệt kê các step + tóm tắt 1 dòng kết quả mỗi step.
Step kế tiếp: chỉ rõ step số mấy + tên.

> Bạn muốn tiếp tục từ step kế tiếp hay sửa quyết định cũ trước? Phản hồi 'C' để tiếp tục.

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 3. Nhảy đến step phù hợp

Nếu user 'C': load step kế tiếp dựa trên `stepsCompleted`.
Nếu user muốn sửa: hỏi step nào, set state 'edit-mode' rồi load lại step đó.

## Cập Nhật Frontmatter Artifact

- Không thêm gì vào `stepsCompleted` ở bước này.

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã xác định step kế.
- [ ] User đã được thông báo trạng thái.

<!-- vbk-wm: 717a6f0475080977 · 0e4b298b -->
