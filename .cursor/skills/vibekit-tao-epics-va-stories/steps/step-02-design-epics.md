# Bước 2: Design Epics

## Mục Tiêu

Thiết kế 3-7 epic theme từ PRD với epic-level AC.

## Trình Tự Hành Động

### 1. Identify theme

Đọc PRD Functional Requirements.
Group thành theme tự nhiên (vd 'User Authentication', 'Catalog & Search', 'Order & Payment', 'Notifications').
Số lượng: 3-7 epic. Quá ít → epic quá lớn. Quá nhiều → epic quá nhỏ.

### 2. Mỗi epic

**Epic ID:** số thứ tự (1, 2, 3, …).
**Epic name:** ≤ 5 từ.
**Mục đích:** 2-3 câu epic này deliver gì.
**Epic-level AC:** 3-5 tiêu chí xác định epic done (đo được).
**Estimated sprint:** 1 / 2 / 3 sprint.
**Priority:** P0 (must) / P1 (should) / P2 (nice).
**Dependency:** epic khác cần xong trước (vd 'Epic 3 depends on Epic 1').

### 3. Epic ordering

Sắp theo dependency + priority.
Foundational epic (auth, infra) trước feature epic.

> Đây là 3-7 epic phác thảo. Bạn duyệt hay cần re-group?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Runtime: epics (array).

## Tiêu Chí Hoàn Tất Bước

- [ ] 3-7 epic với metadata đầy đủ.
- [ ] Dependency mapped.
- [ ] User duyệt grouping.

<!-- vbk-wm: 717a6f0475080977 · c03a6778 -->
