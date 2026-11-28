# Bộ Phân Tuyến Lệnh – Router Tài Liệu Dự Án

**Mục đích:** Phân nhánh giữa initial-scan / full-rescan / deep-dive / resume dựa trên trạng thái hiện hành của `{project_knowledge}/`.

**Quy tắc giao tiếp:** mọi phản hồi dùng `{communication_language}`; tài liệu kết xuất dùng `{document_output_language}`.

## Bước 1 – Kiểm tra trạng thái phục hồi

1. Đọc `{project_knowledge}/project-scan-report.json` nếu tồn tại.
2. Trích các trường: `mode`, `scan_level`, `current_step`, `completed_steps`, `cached_project_types`, `last_updated`.
3. Tính tuổi báo cáo (now - last_updated).
4. Nếu báo cáo tồn tại VÀ tuổi < 24h: hỏi người dùng [Resume / Start fresh / Cancel].
5. Nếu tuổi ≥ 24h: tự động archive về `{project_knowledge}/.archive/project-scan-report-<timestamp>.json`, đặt `resume_mode=false`, đi tiếp Bước 2.
6. Nếu chọn Resume: nạp lại `project_type_id` đã cache, chỉ đọc các dòng tương ứng từ `documentation-requirements.csv`, sau đó nhảy thẳng sang sub-workflow tương ứng (`full-scan` hoặc `deep-dive`).

## Bước 2 – Phát hiện tài liệu hiện hữu (chỉ khi resume_mode=false)

1. Kiểm tra `{project_knowledge}/index.md`.
2. Nếu tồn tại: đọc frontmatter để lấy `last_scan_date`, `parts_count`, `project_types`.
3. Hỏi người dùng [Full rescan (overwrite) / Deep-dive a section / Cancel].
4. Nếu Full rescan: archive folder hiện tại sang `.archive/<timestamp>/`, đặt `workflow_mode=full_rescan`.
5. Nếu Deep-dive: yêu cầu user cung cấp `target_path` cụ thể (folder hoặc file pattern), đặt `workflow_mode=deep_dive`.
6. Nếu không tồn tại `index.md`: đặt `workflow_mode=initial_scan`, hỏi `scan_level` ([quick / deep / exhaustive], mặc định deep).

## Bước 3 – Uỷ thác sub-workflow

Đặt `workflow_mode` và `scan_level` xong, ghi `project-scan-report.json` initial state, sau đó:
- Nếu `workflow_mode ∈ {initial_scan, full_rescan}` → load `./workflows/full-scan-workflow.md`.
- Nếu `workflow_mode == deep_dive` → load `./workflows/deep-dive-workflow.md`.
Sub-workflow nhận đầy đủ context (resume state, scan params, project_types nếu đã cache).

## Hằng số quan trọng

- File trạng thái: `{project_knowledge}/project-scan-report.json`.
- File entry: `{project_knowledge}/index.md`.
- CSV pattern: `./documentation-requirements.csv`.
- Vùng archive: `{project_knowledge}/.archive/`.
- 3 file core sinh ra: `index.md`, `project-overview.md`, `source-tree-analysis.md`.

## Lỗi thường gặp

- **`project-scan-report.json` lỗi format**: backup về `.archive/`, treat như không tồn tại.
- **Người dùng cancel giữa chừng**: ghi `project-scan-report.json` với `status: cancelled`, không xoá file đã sinh.
- **Phạm vi deep-dive không tồn tại**: yêu cầu nhập lại, không tự suy luận folder gần giống.

<!-- vbk-wm: 717a6f0475080977 · 21e743f3 -->
