# Bước 1: Clarify & Route

## Mục Tiêu

Hiểu intent user + chọn mode + nạp project-context.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG implement khi chưa clarify scope.
- 📋 Mọi code mới phải tuân project-context.md + architecture.

## Trình Tự Hành Động

### 1. Hỏi clarify

Task type: bug fix / feature add / refactor / tweak / config change?
Scope: file nào / module nào ảnh hưởng?
Acceptance: làm sao biết task done?
Constraint: không break gì? Backward compatible?

> Tóm tắt 3-5 câu intent + acceptance.

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 2. Chọn mode

Trivial (typo, comment, format) → oneshot mode.
Touch 1 module, có test cần → full mode.
Touch nhiều story / epic → epic_context mode.

### 3. Nạp project-context

Đọc `**/project-context.md` nếu có.
Lưu rule + pattern liên quan vào memory.
Đặc biệt: anti-pattern cần tránh.

### 4. Nạp architecture nếu cần

Task touch architectural pattern → đọc architecture-decision.md.
Verify pattern dùng đúng module boundary.

### 5. Nạp epic context (epic_context mode)

Chạy logic trong `compile-epic-context.md`.
Gom story file liên quan + AC + dependency.

### 6. Decision route

Oneshot → đi thẳng `step-oneshot.md`.
Full / epic_context → step-02-plan.md.

## Cập Nhật Frontmatter Artifact

- Runtime: intent, scope, mode.

## Tiêu Chí Hoàn Tất Bước

- [ ] Intent + scope + acceptance rõ.
- [ ] Mode chọn.
- [ ] Project-context nạp.

<!-- vbk-wm: 717a6f0475080977 · 4ee64c1b -->
