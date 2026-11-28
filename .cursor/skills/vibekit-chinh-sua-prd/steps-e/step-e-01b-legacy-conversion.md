# Bước E-1b: Chuyển Đổi Legacy → VIBEKIT

## Mục Tiêu

Convert PRD legacy sang chuẩn VIBEKIT trước khi edit. Đảm bảo cấu trúc đồng bộ.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Chỉ chạy nếu `prd_format == legacy`.
- 📋 KHÔNG xoá nội dung – chỉ ánh xạ + bổ sung section thiếu.

## Trình Tự Hành Động

### 1. Backup file gốc

Copy PRD gốc thành `<original>.legacy-backup.md` trước khi sửa.

### 2. Ánh xạ section legacy → VIBEKIT

Mục tiêu / Goals → `## Tầm nhìn & Mục tiêu`.
Đối tượng / Personas → `## User Journeys & Personas`.
Tính năng → `## Functional Requirements` (kèm AC nếu có).
Yêu cầu kỹ thuật → `## Non-functional Requirements`.
Phạm vi → `## Scope`.
Section nào không match: giữ tên cũ + đặt vào `## Bổ sung từ Legacy`.

### 3. Bổ sung frontmatter VIBEKIT

Thêm `stepsCompleted: ['legacy-converted']`, `inputDocuments: []`, `workflowType: 'prd'`.

### 4. Đánh dấu các phần thiếu

Section bắt buộc còn thiếu: thêm placeholder `<!-- TODO(legacy-conversion): bổ sung ở step-e-02 -->`.
Lưu danh sách section thiếu vào `gaps_after_conversion`.

### 5. Ghi changelog

Thêm entry: `vX.0-{date}: Convert từ legacy sang VIBEKIT format.`

## Cập Nhật Frontmatter Artifact

- PRD file: thêm `stepsCompleted: ['legacy-converted']`, `inputDocuments`, `workflowType`.

## Tiêu Chí Hoàn Tất Bước

- [ ] PRD đã có cấu trúc VIBEKIT chuẩn.
- [ ] Backup `.legacy-backup.md` đã tạo.
- [ ] `gaps_after_conversion` đã liệt kê.

<!-- vbk-wm: 717a6f0475080977 · c79d3732 -->
