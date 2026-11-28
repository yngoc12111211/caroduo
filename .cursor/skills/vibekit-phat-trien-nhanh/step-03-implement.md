# Bước 3: Implement

## Mục Tiêu

Viết code + test theo plan.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG implement gì ngoài plan đã duyệt.
- 📋 Test trước core implementation (TDD).
- 🛑 Code phải chạy được – không pseudocode.

## Trình Tự Hành Động

### 1. TDD cycle (cho mỗi step)

**Red:** viết test fail.
**Green:** code tối thiểu để pass.
**Refactor:** cải structure giữ test xanh.

### 2. Bám project-context

Naming convention.
Error handling pattern.
Logging pattern.
Anti-pattern cần tránh.

### 3. Bám architecture

Module boundary đúng.
Pattern dùng đúng (vd repository, service layer).
Cross-cutting concerns (logging, tracing) áp dụng.

### 4. Track File List

Mỗi file touch: ghi vào memory state.
Lúc Bước 5 dùng để generate File List section.

### 5. Pause point khi cần

Gặp ambiguity bất ngờ → DỪNG hỏi user.
Cần dependency mới ngoài plan → DỪNG hỏi.
Test fail không sửa được sau 3 attempt → DỪNG.

## Cập Nhật Frontmatter Artifact

- Runtime: file_list, test_results.

## Tiêu Chí Hoàn Tất Bước

- [ ] Tất cả step plan implement xong.
- [ ] Test mới + test cũ đều xanh.
- [ ] File List tracked.

<!-- vbk-wm: 717a6f0475080977 · c3a2f488 -->
