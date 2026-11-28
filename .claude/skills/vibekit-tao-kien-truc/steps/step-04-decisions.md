# Bước 4: Quyết Định Trục

## Mục Tiêu

Quyết định 5-7 trục cốt lõi: auth, storage, integration, deployment, observability, error handling, secrets.

## Trình Tự Hành Động

### 1. Cho mỗi trục

Liệt kê 2-3 lựa chọn phổ biến.
Bảng trade-off (cost, complexity, scalability, maintainability).
Đề xuất + lý do dẫn từ NFR + project_type.

> Duyệt trục này hay muốn thảo luận thêm? (tuỳ trục lớn)

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 2. Cross-cutting concerns

Logging strategy (structured / centralized / sampling).
Tracing (distributed tracing nếu microservice).
Error handling philosophy (Result type / exception / fallback).

### 3. Cập nhật artifact

Section `## Quyết Định Trục` chứa table + rationale.
Section `## Cross-Cutting Concerns` riêng.

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted` thêm `'step-04'`, `core_decisions` (object key→value).

## Tiêu Chí Hoàn Tất Bước

- [ ] 5-7 trục đã có quyết định + rationale.
- [ ] User đã duyệt từng quyết định.

<!-- vbk-wm: 717a6f0475080977 · db60ba7b -->
