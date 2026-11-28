# Bước 5: Tasks Decomposition

## Mục Tiêu

Chia story thành task/subtask ≤ 1 ngày để dev TDD red-green-refactor.

## Quy Tắc Thực Thi Bắt Buộc

- 📋 Task ≤ 1 ngày work – task lớn hơn → split thành subtask.
- 📋 Mỗi task map tới ≥ 1 AC.

## Trình Tự Hành Động

### 1. Identify task chính

Setup (file, scaffolding).
Implementation core logic.
Implementation edge case + error.
Test (unit + integration + E2E nếu cần).
Refactor + cleanup.
Documentation update (changelog, README).

### 2. Mỗi task

1 dòng tóm tắt.
Subtask checkbox `[ ]` (3-7 subtask phổ biến).
AC reference (vd 'maps to AC 1, 3').
Estimate: half-day / day / 2-day.

### 3. Order matters

Setup trước implementation.
Test trước implementation core (TDD).
Refactor sau khi test xanh.

> Task plan này ổn? Có gì cần re-order hay split?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Runtime: tasks (array).

## Tiêu Chí Hoàn Tất Bước

- [ ] 5-10 task ≤ 1 ngày.
- [ ] Mỗi task map AC.
- [ ] Order TDD-friendly.

<!-- vbk-wm: 717a6f0475080977 · 7c16c386 -->
