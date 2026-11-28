# Bước 1: Discovery – story_key + Sources

## Mục Tiêu

Xác định story_key + nguồn input (epic / PRD / architecture / UX).

## Trình Tự Hành Động

### 1. Tìm story_key

Nếu user cung cấp identifier: dùng trực tiếp.
Nếu không: đọc `{implementation_artifacts}/sprint-status.yaml`, tìm story_key đầu tiên status = `pending` hoặc chưa có file.
Verify story_key match pattern `<epic>-<story>-<slug>` (vd `1-2-user-auth`).

### 2. Xác định nguồn input

Epic file: `{planning_artifacts}/epics-and-stories.md` hoặc tương tự.
PRD: `{planning_artifacts}/prd.md`.
Architecture: `{planning_artifacts}/architecture-decision.md`.
UX: `{planning_artifacts}/ux-design-specification.md`.
Project context: `**/project-context.md`.
Story trước (cùng epic): `{implementation_artifacts}/<prev-story-key>.md` để lấy bài học.

### 3. Báo cáo

Tóm tắt: story_key + danh sách input đã tìm thấy / chưa.

> Đây là story sẽ tạo + nguồn input. Đi tiếp validation?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Runtime: story_key, source_paths.

## Tiêu Chí Hoàn Tất Bước

- [ ] story_key xác định.
- [ ] Nguồn input mapped (có hoặc thiếu được note).

<!-- vbk-wm: 717a6f0475080977 · 673c49a5 -->
