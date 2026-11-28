# Bước 1b: Resume Workflow UX

## Mục Tiêu

Tiếp tục workflow đã có – nạp trạng thái, xác định step kế.

## Quy Tắc Thực Thi Bắt Buộc

- ⏸️ Nếu thiếu input bắt buộc, dừng và đưa ra danh sách câu hỏi gọn (≤ 3 câu/lần).
- 🔍 Mọi giả định về dữ liệu đầu vào phải được xác nhận bằng đối thoại, không tự suy ra.
- 📂 Khi user không cung cấp đường dẫn, dùng default + thông báo rõ – không im lặng.

## Ranh Giới Ngữ Cảnh

- Step này CHỈ thu thập input – không bắt đầu thực thi nội dung skill.
- Không tự đoán trường còn thiếu; nếu thiếu, ghi vào danh sách hỏi user.

## Trình Tự Hành Động

### 1. Đọc artifact

Trích `stepsCompleted` để biết step nào đã xong.

### 2. Tóm tắt cho user

Đã làm xong: liệt kê step + 1 dòng kết quả mỗi step.
Step kế: chỉ rõ tên + mục tiêu.

> Tiếp tục step kế hay sửa quyết định cũ trước? Phản hồi 'C' để tiếp tục.

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Không update `stepsCompleted`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã xác định step kế + user xác nhận.
- [ ] Mọi input bắt buộc đã được xác nhận hoặc đánh dấu cần hỏi.
- [ ] Default đã được áp dụng cho input tuỳ chọn nếu user không cung cấp.

<!-- vbk-wm: 717a6f0475080977 · f7dcfa89 -->
