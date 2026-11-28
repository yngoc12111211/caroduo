# Bước 1: Document Discovery

## Mục Tiêu

Tìm + verify tất cả artifact trong workspace.

## Trình Tự Hành Động

### 1. Tìm artifact

PRD: `{planning_artifacts}/prd.md`.
Architecture: `{planning_artifacts}/architecture-decision.md`.
UX: `{planning_artifacts}/ux-design-specification.md`.
Epics: `{planning_artifacts}/epics-and-stories.md`.
Project context: `**/project-context.md`.

### 2. Verify completeness của file

Mỗi file: tồn tại + readable + status `complete` (không phải `draft`)?
Note artifact thiếu hoặc draft.

### 3. Cross-reference

Artifact reference đúng đường dẫn?
Cập nhật last_updated rõ?

### 4. Báo cáo

Bảng artifact × status.
Decision: artifact thiếu critical → DỪNG đề xuất tạo.

> Đây là tóm tắt artifact. Đi tiếp PRD analysis?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Runtime: artifacts_inventory.

## Tiêu Chí Hoàn Tất Bước

- [ ] Inventory đầy đủ.
- [ ] Critical thiếu được note.

<!-- vbk-wm: 717a6f0475080977 · af18bbda -->
