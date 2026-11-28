# Bước 5: Present – Handoff

## Mục Tiêu

Tóm tắt + commit message + sprint-status sync (nếu liên quan).

## Trình Tự Hành Động

### 1. Tóm tắt

Intent: 1-2 câu task đã làm.
File List: liệt kê đầy đủ.
Test: count unit / integration / E2E.
Risk + follow-up: issue defer.

### 2. Commit message gợi ý

Format conventional commit (`fix:`, `feat:`, `refactor:`, `docs:`).
Subject ≤ 72 ký tự.
Body 1-3 câu giải thích why.
Footer: `Refs: <story-key>` nếu liên quan story.

### 3. Sprint status sync

Nếu task liên quan story tracked: chạy logic `sync-sprint-status.md`.
Update story file File List + Change Log.
Update sprint-status.yaml `last_updated`.

### 4. Đề xuất next

Run `vibekit-danh-gia-ma-nguon` cho automated review.
Run `vibekit-xem-truoc-checkpoint` nếu cần human walkthrough.
Nếu issue defer: tạo task tracker hoặc story mới.

## Cập Nhật Frontmatter Artifact

- Story file (nếu liên quan): File List + Change Log + Dev Agent Record updated.

## Tiêu Chí Hoàn Tất Bước

- [ ] Summary + commit message.
- [ ] Sprint state synced (nếu áp dụng).
- [ ] Next-step suggestion.

<!-- vbk-wm: 717a6f0475080977 · 482afe38 -->
