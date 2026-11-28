# Bước 3: Phát Hiện Review Continuation

## Mục Tiêu

Xác định đây là dev mới hay tiếp tục sau code review.

## Quy Tắc Thực Thi Bắt Buộc

- 📂 Khi user không cung cấp đường dẫn, dùng default + thông báo rõ – không im lặng.
- ⏸️ Nếu thiếu input bắt buộc, dừng và đưa ra danh sách câu hỏi gọn (≤ 3 câu/lần).
- 🔍 Mọi giả định về dữ liệu đầu vào phải được xác nhận bằng đối thoại, không tự suy ra.

## Ranh Giới Ngữ Cảnh

- Không tự đoán trường còn thiếu; nếu thiếu, ghi vào danh sách hỏi user.
- Step này CHỈ thu thập input – không bắt đầu thực thi nội dung skill.

## Trình Tự Hành Động

### 1. Tìm section 'Senior Developer Review (AI)'

Nếu có: đặt `review_continuation = true`.
Trích outcome (Phê duyệt / Yêu cầu thay đổi / Bị chặn), ngày review, danh sách action item kèm severity (High/Med/Low).

### 2. Tìm section con 'Review Follow-ups (AI)'

Đếm action item có checkbox `[ ]` chưa tick.
Lưu vào `pending_review_items`.

### 3. Output trạng thái

Continuation: '⏯️ Tiếp Tục Sau Code Review (ngày X) – {n} mục cần xử lý, {High}H/{Med}M/{Low}L.'
Mới: '🚀 Bắt Đầu Triển Khai Mới – story_key + first task.'

## Cập Nhật Frontmatter Artifact

- Chưa cập nhật.

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã quyết định `review_continuation` true/false.
- [ ] Đã có `pending_review_items` (rỗng nếu mới).
- [ ] Default đã được áp dụng cho input tuỳ chọn nếu user không cung cấp.
- [ ] Mọi input bắt buộc đã được xác nhận hoặc đánh dấu cần hỏi.

<!-- vbk-wm: 717a6f0475080977 · 8dcee11f -->
