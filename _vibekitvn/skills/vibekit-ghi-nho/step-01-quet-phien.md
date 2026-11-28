# Bước 1: Quét Phiên Làm Việc

## Mục Tiêu

Thu thập toàn bộ thông tin về những gì đã xảy ra trong phiên làm việc này.

## Quy Tắc Thực Thi Bắt Buộc

- 📋 Đọc session.log nếu tồn tại — đây là ground truth về files đã chạm.
- 🔍 Recall từ conversation context: task, files, decisions, next steps.
- 🚫 Không ghi file ở bước này — chỉ thu thập thông tin nội bộ.

## Trình Tự Hành Động

### 1. Đọc session.log

Check `{planning_artifacts}/session.log` tồn tại không.
Nếu có: parse JSONL, extract list files đã Write/Edit và commands đã Bash.
Nếu không có: tiếp tục với conversation context.

### 2. Recall từ conversation context

Tổng hợp: đang làm task/story/feature gì?
Những gì đã hoàn thành trong phiên này.
Những gì đang dở, chưa xong, đang giữa chừng.
Quyết định quan trọng đã đưa ra (với lý do nếu có).
Bước tiếp theo logic nhất theo thứ tự ưu tiên.

## Tiêu Chí Hoàn Tất Bước

- [ ] done_items[] đã xác định (có thể rỗng nếu phiên mới).
- [ ] in_progress[] đã xác định.
- [ ] active_files[] đã xác định (từ session.log hoặc context).
- [ ] key_decisions[] đã xác định (có thể rỗng).
- [ ] next_steps[] đã xác định theo thứ tự ưu tiên.

<!-- vbk-wm: 717a6f0475080977 · 278c3efd -->
