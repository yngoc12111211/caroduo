# Bước 4: Phân Tích Root Cause

## Mục Tiêu

Hình thành 1-3 hypothesis về nguyên nhân gốc, MỖI hypothesis phải có bằng chứng cụ thể từ ngữ cảnh đã đọc (log, file, diff). Hypothesis không có bằng chứng = đoán mò = bị loại.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Mỗi hypothesis phải kèm bằng chứng cụ thể (file:line hoặc log line).
- 🛑 KHÔNG đề xuất hypothesis "chắc là do bug random / cache". Cache vấn đề = phải có bằng chứng cache cũ thật.
- 🛑 Skip step này nếu mode = recovery.

## Trình Tự Hành Động

### 1. Lập danh sách hypothesis

Dựa trên ngữ cảnh + tái hiện, brainstorm 1-5 nguyên nhân tiềm năng.
Loại bỏ ngay những nguyên nhân không có bằng chứng.
Còn lại 1-3 hypothesis → xếp hạng theo độ tự tin (high/medium/low).

### 2. Bisect nếu là regression

Nếu user xác nhận 'trước đây chạy được, gần đây mới hỏng': dùng `git bisect` ngầm – tìm commit đầu tiên gây hỏng.
Quy trình bisect: pick 1 commit giữa good-bad, checkout, test. Lặp lại cho đến khi tìm ra.

### 3. Inspect log

Nếu có log application/server: tìm dòng error/warning sát thời điểm lỗi.
Look for pattern: thiếu file, permission denied, timeout, undefined, null reference.

### 4. Verify hypothesis hàng đầu

Hypothesis có confidence cao nhất: viết câu test 'nếu đúng, ta sẽ thấy X tại Y'.
Đi check X tại Y. Nếu khớp → confidence tăng. Không khớp → loại.

## Cập Nhật Frontmatter Artifact

- Cập nhật `debug-session.md` section 'Hypothesis': mỗi hypothesis ghi (a) câu mô tả, (b) bằng chứng, (c) confidence.

## Tiêu Chí Hoàn Tất Bước

- [ ] Có 1-3 hypothesis có bằng chứng.
- [ ] Mỗi hypothesis có confidence rating.
- [ ] Hypothesis hàng đầu đã được verify ngầm.

## Bước Tiếp Theo

Tải `steps/step-05-de-xuat-3-fix.md`.

<!-- vbk-wm: 717a6f0475080977 · ad1823c2 -->
