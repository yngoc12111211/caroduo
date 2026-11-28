# Checklist Tài Liệu Hóa Dự Án

**Mục đích:** đảm bảo bộ tài liệu sinh ra đạt chuẩn tối thiểu trước khi đóng workflow.

## Trước khi bắt đầu

- [ ] Đã xác định `workflow_mode` và `scan_level`.
- [ ] Đã xác định `project_knowledge` và `planning_artifacts` từ config.yaml.
- [ ] Đã hỏi người dùng về `autonomous` mode.

## Sau khi quét cấu trúc

- [ ] Đã loại trừ thư mục build/cache/vendor.
- [ ] Đã chấm điểm match với `documentation-requirements.csv` và xác nhận project type với user.
- [ ] Đã ghi `cached_project_types` vào `project-scan-report.json`.

## Sau khi sinh tài liệu core

- [ ] `index.md` có frontmatter + link tới mọi file phụ.
- [ ] `project-overview.md` có executive summary ≥ 100 ký tự.
- [ ] `source-tree-analysis.md` có cây thư mục đầy đủ + critical folders.
- [ ] Mọi placeholder không có data đã thay bằng `chưa xác minh`.

## Sau khi sinh tài liệu phụ thuộc loại

- [ ] Tài liệu API: liệt kê đủ route + method + auth + schema.
- [ ] Tài liệu data model: liệt kê đủ bảng + quan hệ + migration mới nhất.
- [ ] Tài liệu UI component: liệt kê component + props + state approach.
- [ ] Tài liệu deployment: ghi platform + CI/CD pipeline + environment.

## Deep-dive checklist

- [ ] target_path đã verify tồn tại.
- [ ] Quét toàn bộ file trong scope, không sampling.
- [ ] Vẽ được dataflow + dependency graph.
- [ ] Đã trích TODO + technical debt + circular dependency.

## Đóng workflow

- [ ] `project-scan-report.json` đã update `status: complete`.
- [ ] Đã thông báo người dùng đường dẫn `index.md`.
- [ ] Đã đề xuất next-skill (ví dụ deep-dive cho phân vùng quan trọng, hoặc `vibekit-tao-kien-truc`).

<!-- vbk-wm: 717a6f0475080977 · 8fe93221 -->
