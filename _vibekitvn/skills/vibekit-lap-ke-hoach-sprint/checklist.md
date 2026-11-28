# Checklist Sprint Planning

**Mục đích:** đảm bảo `sprint-status.yaml` đầy đủ và hợp lệ trước khi bàn giao cho đội ngũ dev.
**Khi dùng:** chạy sau Bước 5 (validate + report) của sprint planner; nếu có ít nhất 1 mục không tick → quay lại fix trước khi save.

## Coverage epic + story

- [ ] Mọi epic có trong file epics-and-stories đều xuất hiện trong sprint-status.yaml.
- [ ] Mọi story được liệt kê với key, title, status.
- [ ] Mỗi epic có ít nhất 1 entry retrospective placeholder (kể cả chưa có nội dung).
- [ ] Không có entry mồ côi (story không trói về epic, epic không trói về PRD).

## Tính hợp lệ dữ liệu

- [ ] Mọi `status` thuộc whitelist: `backlog`, `ready-for-dev`, `in-progress`, `review`, `done`, `blocked`.
- [ ] YAML parse được bằng `js-yaml` không lỗi (kiểm bằng tải thử).
- [ ] Indent thống nhất (2 spaces, không tab).
- [ ] Tất cả string có ký tự đặc biệt đã được quote.

## Trạng thái liên tục

- [ ] Detected status mới KHÔNG bị hạ thấp hơn status đã có ở bản cũ (vd `done` → `in-progress` là dấu hiệu sai).
- [ ] Nếu có thay đổi status, mỗi thay đổi đã ghi nhận trong change_log section của file.
- [ ] `last_updated` field đã set theo ngày hiện tại.

## Gắn kết với artifact khác

- [ ] Mỗi story_key trùng khớp với tên file story trong `{implementation_artifacts}/stories/`.
- [ ] Mỗi epic_key trùng khớp với epic trong `{planning_artifacts}/epics-and-stories.md`.
- [ ] PRD reference (nếu có) trỏ đúng version PRD mới nhất.

<!-- vbk-wm: 717a6f0475080977 · 3cd3cf5b -->
