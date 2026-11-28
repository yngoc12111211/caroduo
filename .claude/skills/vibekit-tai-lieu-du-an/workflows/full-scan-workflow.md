# Sub-Workflow: Full Project Scan

**Mục đích:** Sinh bộ tài liệu core (`index.md`, `project-overview.md`, `source-tree-analysis.md`) và tài liệu phụ thuộc loại project.

**Vai trò:** Full Project Scan Documentation Specialist.

## Setup – Nạp cấu hình

Nạp từ `{project-root}/_vibekitvn/vbk/config.yaml`: `user_name`, `communication_language`, `document_output_language`, `project_knowledge`, `planning_artifacts`.
Đặt `date = now()`.
Runtime params nhận từ router: `workflow_mode`, `scan_level`, `resume_mode`, `autonomous` (default false).

## Bước 1 – Quét cấu trúc thư mục thô

1. List toàn bộ thư mục từ root, depth tối đa = scan_level (quick=2, deep=4, exhaustive=∞).
2. Loại trừ: `node_modules/`, `.git/`, `dist/`, `build/`, `target/`, `vendor/`, `.next/`, `.cache/`, `*.lock`, `.DS_Store`.
3. Lưu cây thư mục vào `project-scan-report.json → raw_tree`.

## Bước 2 – Phân loại project type

1. Đọc `./documentation-requirements.csv`.
2. Với mỗi `project_type_id`, dùng `key_file_patterns` + `critical_directories` để chấm điểm match.
3. Chọn 1 hoặc nhiều `project_type_id` (multi-part khi monorepo): xác nhận với user trước khi đi tiếp.
4. Lưu `cached_project_types` vào `project-scan-report.json`.

## Bước 3 – Đọc dependency & config

Theo `key_file_patterns` của type đã chọn, đọc package.json/composer.json/requirements.txt/go.mod/Cargo.toml/etc.
Trích: framework + version, runtime + version, danh sách dependency với purpose.
Đọc `config_patterns` để liệt kê config file + secret file (note **không đọc nội dung secret**).

## Bước 4 – Quét pattern theo flag CSV

Nếu `requires_api_scan`: scan `integration_scan_patterns` → liệt kê API client/server, route entry.
Nếu `requires_data_models`: scan `schema_migration_patterns` → liệt kê migration + schema.
Nếu `requires_state_management`: scan store/context/atom file.
Nếu `requires_ui_components`: scan component folder + đếm theo loại.
Nếu `requires_deployment_config`: scan `ci_cd_patterns` + Dockerfile + IaC.
Mỗi mục: ghi đường dẫn file + mô tả ngắn (lấy từ doc-comment hoặc tên file).

## Bước 5 – Sinh tài liệu core

1. Render `templates/project-overview-template.md` → `{project_knowledge}/project-overview.md`.
2. Render `templates/source-tree-template.md` → `{project_knowledge}/source-tree-analysis.md`.
3. Render `templates/index-template.md` → `{project_knowledge}/index.md`.
Trong mỗi template: thay placeholder bằng dữ liệu thực; những placeholder không có dữ liệu thì viết `chưa xác minh`.

## Bước 6 – Sinh tài liệu phụ thuộc loại

Nếu type cần thêm: tạo `architecture.md`, `component-inventory.md`, `api-contracts.md`, `data-models.md`, `development-guide.md`, `deployment-guide.md`.
Multi-part: thêm hậu tố `-{part_id}` cho mỗi file.
Cập nhật `index.md` để link tới các file phụ.

## Bước 7 – Đóng workflow

Cập nhật `project-scan-report.json`: `status: complete`, `completed_steps`, `last_updated`.
Báo cáo người dùng: tổng số file đã sinh, đường dẫn `index.md`.
Đề xuất bước tiếp: chạy deep-dive cho từng phân vùng quan trọng.

## Lỗi thường gặp

- **Không match được project type nào**: hỏi user nhập type thủ công.
- **Repo quá lớn (>5000 file)**: đề xuất hạ scan_level + chạy deep-dive cho phân vùng quan trọng sau.
- **Không có dependency manifest**: đánh dấu type 'unknown', kết quả sẽ thiếu mảng tech stack.

<!-- vbk-wm: 717a6f0475080977 · 5305ca95 -->
