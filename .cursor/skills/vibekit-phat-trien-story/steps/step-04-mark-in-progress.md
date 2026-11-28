# Bước 4: Đánh Dấu Story In-Progress

## Mục Tiêu

Đồng bộ trạng thái story trong sprint-status.yaml = `in-progress`.

## Quy Tắc Thực Thi Bắt Buộc

- 🔄 Khi blocker xuất hiện, ghi nhận ngay vào sprint status thay vì chờ retro.
- 📏 Estimate dùng đơn vị nhất quán trong toàn sprint (story point hoặc giờ).
- 📅 Mọi item phải có owner + estimate + AC rõ – không có 'TBD' lặng lẽ.

## Ranh Giới Ngữ Cảnh

- Không tự đóng story khi AC chưa đủ; phải hỏi user xác nhận.
- Step này không sửa story content – chỉ điều phối trạng thái.

## Trình Tự Hành Động

### 1. Nếu sprint-status.yaml tồn tại

Đọc development_status[story_key].
Nếu hiện tại là `ready-for-dev` HOẶC `review_continuation == true`: cập nhật → `in-progress`, set `last_updated = today`.
Nếu đã là `in-progress`: chỉ output 'Tiếp tục story X'.
Nếu khác cả 2: cảnh báo 'trạng thái không như kỳ vọng', vẫn tiếp tục.

### 2. Nếu sprint-status.yaml KHÔNG tồn tại

Output: 'ℹ️ Không có sprint-status – tiến độ chỉ track trong story file.'
Đặt `current_sprint_status = no-sprint-tracking`.

## Cập Nhật Frontmatter Artifact

- Sprint-status.yaml: `development_status[<story_key>]: in-progress`, `last_updated: <today>`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Trạng thái sprint đã đồng bộ (hoặc đã ghi nhận no-sprint-tracking).
- [ ] Trạng thái sprint đã sync vào artifact tracking.
- [ ] Mọi story trong sprint có owner + estimate + AC rõ.

<!-- vbk-wm: 717a6f0475080977 · 4a6ff299 -->
