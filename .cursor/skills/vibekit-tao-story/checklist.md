---
title: Checklist Tạo Story – Quality Gate
validation_target: Story file ({{story_path}})
validation_criticality: HIGH
---

# ✅ Checklist Tạo Story

**Mục đích:** đảm bảo story file đủ context cho dev triển khai mà không phải hỏi lại.

## Discovery & Validation

- [ ] story_key match pattern `<epic>-<story>-<slug>`.
- [ ] Epic chứa story này tồn tại.
- [ ] PRD có functional requirement liên quan.
- [ ] Architecture decision đã quyết tech stack + pattern.
- [ ] UX spec có (nếu story UI-heavy).
- [ ] Project-context.md có cho convention.

## Acceptance Criteria

- [ ] 3-7 AC.
- [ ] Mỗi AC format Given-When-Then.
- [ ] Mỗi AC đo được (có metric / state cụ thể).
- [ ] Cover happy path + edge case + error path.
- [ ] Cover NFR nếu liên quan (perf, security, a11y).

## Tasks/Subtasks

- [ ] 5-10 task chính.
- [ ] Mỗi task ≤ 1 ngày work.
- [ ] Mỗi task map ≥ 1 AC.
- [ ] Order TDD-friendly (test trước implementation core).
- [ ] Subtask checkbox `[ ]` ready cho dev tick.

## Dev Notes

- [ ] Architecture pattern + module boundary.
- [ ] Tech stack + version cụ thể.
- [ ] Pattern dự án dùng + reference file mẫu.
- [ ] Test framework + convention.
- [ ] Bài học story trước (nếu có).
- [ ] Cross-cutting concerns (logging / tracing / error).

## File Structure

- [ ] Frontmatter có status / story_key / epic_key / created / created_by.
- [ ] Story user format (Là / Tôi muốn / Để).
- [ ] Section: AC / Tasks / Dev Notes / Dev Agent Record / File List / Change Log.
- [ ] Status = `ready-for-dev`.

## Sprint State Sync

- [ ] sprint-status.yaml updated với story_key + status.
- [ ] last_updated = today.
- [ ] Cross-reference đến epic_key tồn tại.

<!-- vbk-wm: 717a6f0475080977 · ecd19764 -->
