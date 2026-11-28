# Bước 4: Final Validation

## Mục Tiêu

Coverage + dependency + sprint-fit + viết file final.

## Trình Tự Hành Động

### 1. Coverage matrix

Bảng: PRD functional req × story – check mark có story cover.
Phát hiện req không có story → bổ sung.
Phát hiện story không match req nào → review (có thể là technical story hợp lý).

### 2. Dependency graph

Vẽ ASCII / Mermaid graph dependency giữa story.
Phát hiện circular dep → DỪNG, đề xuất sửa.

### 3. Sprint-fit estimate

Velocity giả định (vd 20 story point / sprint).
Đề xuất phân bổ epic vào sprint.
Note: chỉ guide, sprint planning chính thức là job khác.

### 4. Tạo file final

Path: `{planning_artifacts}/epics-and-stories.md`.
Render từ `templates/epics-template.md`.
Frontmatter: epic_count, story_count, last_updated.

### 5. Đề xuất next

`vibekit-tao-story` để tạo story file chi tiết cho story đầu tiên.
`vibekit-lap-ke-hoach-sprint` (nếu có) để xếp story vào sprint.
`vibekit-kiem-tra-san-sang-trien-khai` để verify epic đầu tiên ready.

## Cập Nhật Frontmatter Artifact

- epics-and-stories.md created.

## Tiêu Chí Hoàn Tất Bước

- [ ] Coverage 100% PRD req.
- [ ] Dependency không circular.
- [ ] Sprint-fit estimate.
- [ ] File saved.

<!-- vbk-wm: 717a6f0475080977 · d6e51f70 -->
