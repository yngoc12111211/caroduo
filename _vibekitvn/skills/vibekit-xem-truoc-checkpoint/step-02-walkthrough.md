# Bước 2: Walkthrough High-Level

## Mục Tiêu

Đi qua thay đổi ở mức flow – module nào → module nào → kết quả.

## Trình Tự Hành Động

### 1. Phân nhóm file

Group file theo module/concern (vd 'auth changes', 'db migration', 'ui form').
Mỗi nhóm: 1-2 dòng tóm tắt thay đổi.

### 2. Vẽ flow

ASCII diagram hoặc Mermaid nếu thay đổi có flow rõ (request → handler → service → db).
Highlight chỗ thay đổi với `[CHANGED]` marker.

### 3. Note interactions

Module A thay đổi → ảnh hưởng module B/C ra sao?
API contract thay đổi không?
Database schema thay đổi không?

### 4. Pause point

Hỏi user: 'High-level flow rõ chưa? Có module nào cần đào sâu trước?'

## Cập Nhật Frontmatter Artifact

- Không tạo file.

## Tiêu Chí Hoàn Tất Bước

- [ ] File grouped theo module.
- [ ] Flow diagram + interaction note.
- [ ] User xác nhận đi tiếp + chọn priority.

<!-- vbk-wm: 717a6f0475080977 · 4c8bda75 -->
