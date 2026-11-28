# Bước 4: Review – Self-Check

## Mục Tiêu

Self-check architecture + test + edge case + project-context compliance.

## Trình Tự Hành Động

### 1. Architecture compliance

Pattern + module boundary đúng?
Cross-cutting concerns áp dụng đầy đủ?
Không bypass abstraction cần có?

### 2. Project-context compliance

Naming + error handling + logging đúng convention?
Không vi phạm anti-pattern?

### 3. Test quality

Test cover happy path + edge case + error?
Test có meaningful assertion (không chỉ 'expect.toBeDefined')?
Coverage hợp lý?

### 4. Edge case quick scan

Null / empty / boundary / concurrent đã cover?
Permission / auth check áp dụng?
Performance (loop / query) hợp lý?

### 5. Issue list

Liệt kê issue tự phát hiện → fix ngay nếu nhanh, hoặc đề xuất follow-up.

> Self-review tìm thấy {n} issue. Fix ngay hay defer?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Runtime: review_findings.

## Tiêu Chí Hoàn Tất Bước

- [ ] Architecture + context + test compliance.
- [ ] Edge case scanned.
- [ ] Issue list + decision.

<!-- vbk-wm: 717a6f0475080977 · c1aade69 -->
