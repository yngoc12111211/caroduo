# Bước 2: Tải Project Context & Story

## Mục Tiêu

Tải toàn bộ ngữ cảnh phục vụ triển khai – chuẩn coding, pattern, đặc tả kỹ thuật.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG triển khai code khi chưa nạp xong context.
- 📂 Khi user không cung cấp đường dẫn, dùng default + thông báo rõ – không im lặng.

## Ranh Giới Ngữ Cảnh

- Step này CHỈ thu thập input – không bắt đầu thực thi nội dung skill.
- Không tự đoán trường còn thiếu; nếu thiếu, ghi vào danh sách hỏi user.

## Trình Tự Hành Động

### 1. Tải project-context.md

Tìm `**/project-context.md` (nếu có) – chứa chuẩn coding + pattern toàn dự án.
Nếu không có: ghi nhận 'không có project-context, dùng pattern nội tại của repo'.

### 2. Phân tích story file

Tải Dev Notes đầy đủ – đây là 'kim chỉ nam' kỹ thuật.
Trích: yêu cầu kiến trúc, bài học story trước, đặc tả thư viện + version, edge case dự kiến.

### 3. Báo cáo trạng thái

Output: '✅ Đã Tải Ngữ Cảnh – Story và project context sẵn sàng.'

## Cập Nhật Frontmatter Artifact

- Không cập nhật frontmatter.

## Tiêu Chí Hoàn Tất Bước

- [ ] Project-context đã đọc (hoặc đã ghi nhận thiếu).
- [ ] Dev Notes đã trích các phần quan trọng.
- [ ] Mọi input bắt buộc đã được xác nhận hoặc đánh dấu cần hỏi.
- [ ] Default đã được áp dụng cho input tuỳ chọn nếu user không cung cấp.

<!-- vbk-wm: 717a6f0475080977 · acfb6250 -->
