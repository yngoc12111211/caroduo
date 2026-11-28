# Bước 6: Quality Check + Sprint State

## Mục Tiêu

DoD checklist + sprint-status update + story file finalize.

## Trình Tự Hành Động

### 1. DoD checklist (xem `checklist.md`)

Story_key match pattern.
Status = `ready-for-dev`.
AC đo được.
Tasks ≤ 1 ngày.
Dev Notes đủ context.
File List section + Change Log + Dev Agent Record sẵn (rỗng – để dev điền).

### 2. Tạo file story

Path: `{implementation_artifacts}/<story-key>.md`.
Render từ `template.md`.
Frontmatter: status, story_key, epic_key, created, created_by.

### 3. Cập nhật sprint-status.yaml

`development_status[story_key] = ready-for-dev`.
`last_updated = today`.

### 4. Thông báo

Path story file.
Tóm tắt: AC count + task count.
Đề xuất `vibekit-phat-trien-story` để dev.

## Cập Nhật Frontmatter Artifact

- Story file: `status: ready-for-dev`.
- Sprint-status updated.

## Tiêu Chí Hoàn Tất Bước

- [ ] DoD checklist pass.
- [ ] Story file tạo.
- [ ] Sprint state synced.

<!-- vbk-wm: 717a6f0475080977 · 16f7d887 -->
