# Workflow: Tài Liệu Hóa Dự Án Brownfield

## Mục Tiêu Workflow

Router phát hiện trạng thái tài liệu, hỏi mode, uỷ thác cho sub-workflow phù hợp; sau đó giám sát điều kiện đóng workflow.

## Biến Vận Hành

- `{user_name}`
- `{communication_language}`
- `{document_output_language}`
- `{project_knowledge}`
- `{planning_artifacts}`
- `{workflow_mode}`
- `{scan_level}`
- `{autonomous}`
- `{resume_mode}`

## Cầu Nối Theo Chế Độ

- Chế độ `initial_scan` → instructions.md → workflows/full-scan-workflow.md (resume_mode=false)
- Chế độ `full_rescan` → instructions.md → workflows/full-scan-workflow.md (archive cũ trước)
- Chế độ `deep_dive` → instructions.md → workflows/deep-dive-workflow.md (yêu cầu target_path)
- Chế độ `resume` → instructions.md → tải lại state → uỷ thác workflow cũ

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Router Setup

**Mục đích:** Load config, kiểm tra report file, quyết định mode.

**Tệp liên quan:**
- `instructions.md`
- `templates/project-scan-report-schema.json`

**Điều kiện thoát:** Đã xác định mode + scan_level + đã ghi state ban đầu.

### Giai đoạn 2: Full Scan

**Mục đích:** Quét toàn dự án + sinh tài liệu core + phụ thuộc loại.

**Tệp liên quan:**
- `workflows/full-scan-workflow.md`
- `documentation-requirements.csv`
- `templates/project-overview-template.md`
- `templates/source-tree-template.md`
- `templates/index-template.md`

**Điều kiện thoát:** Đã sinh đủ index/overview/source-tree + tài liệu phụ thuộc loại.

### Giai đoạn 3: Deep Dive

**Mục đích:** Quét sâu phân vùng + sinh deep-dive + cập nhật index.

**Tệp liên quan:**
- `workflows/deep-dive-workflow.md`
- `templates/deep-dive-template.md`

**Điều kiện thoát:** Đã sinh deep-dive-<target>.md + cập nhật index.md.

## Xử Lý Lỗi Trong Workflow

- **Không tìm thấy config.yaml** → Báo lỗi rõ ràng, hướng dẫn chạy installer trước; KHÔNG tự đoán đường dẫn.
- **scan_level không hợp lệ** → Default về `deep`, log cảnh báo cho user.

## Đầu Ra Workflow

- Bộ tài liệu markdown trong `{project_knowledge}/`.
- State file `project-scan-report.json` để hỗ trợ resume.

<!-- vbk-wm: 717a6f0475080977 · 2e33d80c -->
