# Bước 1B: Tiếp Tục Phiên Cũ

## Mục Tiêu

Khi người dùng chọn tiếp tục phiên cũ, đọc frontmatter để xác định trạng thái và nạp đúng step kế tiếp.

## Quy Tắc Thực Thi Bắt Buộc

- 🔍 ĐỌC frontmatter trước, nội dung body sau.
- 🚪 KHÔNG đọc lại các phần đã hoàn tất – chỉ tiếp tục từ điểm dừng.

## Ranh Giới Ngữ Cảnh

- Step này CHỈ thu thập input – không bắt đầu thực thi nội dung skill.
- Không tự đoán trường còn thiếu; nếu thiếu, ghi vào danh sách hỏi user.

## Trình Tự Hành Động

### 1. Đọc frontmatter của file phiên

Parse `stepsCompleted`, `session_topic`, `selected_approach`, `techniques_used`, `ideas_generated`.
Tóm tắt cho người dùng: 'Phiên về `<topic>`, đã hoàn thành step `<n>`, đã thử `<techniques>`, đã có `<count>` ý tưởng'.

### 2. Xác định step kế tiếp

Nếu `stepsCompleted` ≤ [1] → cần chọn approach lại → nạp step-01 từ action chọn approach.
Nếu đã có `selected_approach` chưa hoàn thành step-02 → nạp đúng step-02a/b/c/d.
Nếu đã chọn kỹ thuật nhưng chưa đủ ý tưởng → nạp `step-03-technique-execution.md`.
Nếu đã đủ ý tưởng (≥ 50) chưa tổ chức → nạp `step-04-idea-organization.md`.

### 3. Hỏi xác nhận trước khi tiếp

> Tôi sẽ tiếp tục từ `<step kế tiếp>`. Bạn muốn đi tiếp luôn hay điều chỉnh chủ đề/mục tiêu?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã hiển thị đúng tóm tắt trạng thái phiên cũ.
- [ ] Đã chọn đúng step kế tiếp dựa trên frontmatter.
- [ ] Mọi input bắt buộc đã được xác nhận hoặc đánh dấu cần hỏi.
- [ ] Default đã được áp dụng cho input tuỳ chọn nếu user không cung cấp.

<!-- vbk-wm: 717a6f0475080977 · 81e11fd0 -->
