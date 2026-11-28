# {{project_name}} – Documentation Index

**Loại:** {{repository_type}}
**Ngôn ngữ chính:** {{primary_language}}
**Kiến trúc:** {{architecture_type}}
**Cập nhật lần cuối:** {{date}}

## Giới thiệu dự án

{{project_description}}

## Cấu trúc dự án (multi-part nếu có)

Liệt kê mỗi part: `part_name`, `part_id`, `project_type`, `root_path`, `tech_stack_summary`, `entry_point`.
Tích hợp giữa các part: `{{integration_summary}}`.

## Quick Reference

- **Tech Stack:** `{{tech_stack_summary}}`
- **Entry Point:** `{{entry_point}}`
- **Architecture Pattern:** `{{architecture_pattern}}`
- **Database:** `{{database}}`
- **Deployment:** `{{deployment_platform}}`

## Tài Liệu Đã Sinh

Core: `project-overview.md`, `source-tree-analysis.md`.
Tuỳ loại: `architecture.md`, `component-inventory.md`, `development-guide.md`, `api-contracts.md`, `data-models.md`.
Optional: `deployment-guide.md`, `contribution-guide.md`.
Multi-part: dùng hậu tố `-{part_id}`.

## Tài Liệu Có Sẵn (Existing)

Nếu đã có README/CONTRIBUTING/CHANGELOG, liệt kê + link.
Nếu không có: ghi 'không phát hiện tài liệu sẵn có'.

## Bắt Đầu

**Tiền điều kiện:** {{prerequisites}}
**Setup:** ```{{setup_commands}}```
**Run local:** ```{{run_commands}}```
**Run tests:** ```{{test_commands}}```

## Hướng Dẫn AI-Assisted

**UI-only:** tham khảo `architecture.md`, `component-inventory.md`.
**Backend:** tham khảo `architecture.md`, `api-contracts.md`, `data-models.md`.
**Full-stack:** tham khảo toàn bộ + `integration-architecture.md` (nếu multi-part).
**Deployment:** tham khảo `deployment-guide.md`.

<!-- vbk-wm: 717a6f0475080977 · 714af85c -->
