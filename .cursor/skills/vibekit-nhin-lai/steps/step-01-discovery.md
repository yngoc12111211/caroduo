# Bước 1: Discovery – Epic Context

## Mục Tiêu

Xác định epic + scope retro + nạp data.

## Trình Tự Hành Động

### 1. Hỏi epic

Epic key (vd Epic 2 hoặc 'Catalog & Search').
Date range (start / end).
Sprint count epic kéo dài.

> Epic nào bạn muốn retro?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 2. Nạp data

Đọc `{planning_artifacts}/epics-and-stories.md` lấy epic-level AC + story list.
Đọc `{implementation_artifacts}/sprint-status.yaml` lấy story status (done / cut / deferred / in-progress).
Đọc story files của epic – trích Completion Notes + Change Log + Dev Agent Record.
Đọc validation/readiness reports nếu có cho epic.
Đọc sprint change proposals (từ `vibekit-dieu-chinh-huong-di`) trong period.

### 3. Tóm tắt context

Story count: done / cut / deferred.
Sprint change proposal count.
Major incident / outage trong period (nếu có).

> Đây là context epic. Đi tiếp Outcome Assessment?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Runtime: epic_key, date_range, story_inventory.

## Tiêu Chí Hoàn Tất Bước

- [ ] Context loaded.
- [ ] User xác nhận đi tiếp.

<!-- vbk-wm: 717a6f0475080977 · d23b8e67 -->
