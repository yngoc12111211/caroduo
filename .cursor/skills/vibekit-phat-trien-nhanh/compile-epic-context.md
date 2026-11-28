# Helper: Compile Epic Context

**Mục đích:** gom context cấp epic khi task touch nhiều story trong cùng một epic, giúp dev tránh dẫm chân lên pattern đã chốt ở story trước.
**Khi dùng:** khởi động ở Bước 1 khi user chọn mode `epic_context` hoặc khi planner phát hiện task liên quan ≥ 2 story trong cùng epic.

## Điều kiện tiên quyết

Đã có file `{planning_artifacts}/epics-and-stories.md` hoặc artifact tương đương.
Đã xác định được epic_key của task từ branch name / commit message / mô tả user.

## Quy Trình 5 bước

1. Xác định epic_key liên quan task (hỏi user nếu không suạy đoán được).
2. Đọc `{planning_artifacts}/epics-and-stories.md` lấy epic-level AC + story list đầy đủ của epic.
3. Đọc story file của các story đã `done` trong epic – trích bài học, pattern đã dùng, anti-pattern đã tránh.
4. Đọc story file của story đang `in-progress` / `ready-for-dev` – để biết dependency và để tránh xung đột.
5. Compile thành epic-context summary 5-10 bullet, không dài hơn 1 trang.

## Output Format

**Epic:** name + AC cấp epic + business goal mapping.
**Story đã done:** count + 3-5 pattern phổ biến nhất đã dùng + lý do chọn.
**Story in-progress:** dependency cần coordinate (vd 'story 2-3 đang dovi shared util X').
**Pattern phải bám:** liệt kê 3-5 pattern đã được team thống nhất ở story trước.
**Anti-pattern:** liệt kê điều tránh, kèm lý do ngắn.
**Risk hội trụ:** điểm mà task này có thể va chạm với công việc đang chạy của story khác.

## Edge case

Epic chưa có story `done` nào → bỏ phần 'story đã done', note 'epic mới bắt đầu'.
Epic chỉ có 1 story → fallback xuống full mode, không cần epic-context.
Story file thiếu → warn 'epic không đồng bộ, cần cleanup trước'.

<!-- vbk-wm: 717a6f0475080977 · 38fe1e4d -->
