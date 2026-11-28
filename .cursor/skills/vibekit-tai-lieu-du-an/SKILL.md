---
name: vibekit-tai-lieu-du-an
description: "Quét và tạo tài liệu tổng quan cho dự án có sẵn (brownfield), giúp AI và thành viên mới hiểu nhanh cấu trúc thư mục, công nghệ, module chính, dataflow và tích hợp. Dùng khi cần on-board codebase chưa có tài liệu hoặc tài liệu đã lỗi thời."
category: analysis
module: vbk
version: 1.0.0
trigger_keywords:
  - phân tích tài liệu dự án
  - tạo tài liệu dự án
  - document-project
  - brownfield documentation
  - codebase analysis
source_inspiration: structural-only
---

# Tài Liệu Hóa Dự Án Brownfield

## Tổng Quan

Skill này chạy theo router pattern: phát hiện trạng thái tài liệu hiện có, hỏi người dùng chế độ (initial scan / full rescan / deep dive / resume), rồi uỷ thác cho sub-workflow tương ứng.

Đầu ra cốt lõi gồm: `index.md`, `project-overview.md`, `source-tree-analysis.md`, và (cho deep-dive) tài liệu chuyên sâu cho từng phân vùng được chọn.

**Nguyên tắc:** không tự đoán code không đọc – mỗi tuyên bố về thư mục, file, dependency, API phải xuất phát từ scan thật. Thiếu data thì ghi "chưa xác minh", không bịa.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích thuật ngữ brownfield/legacy/source-tree khi gặp lần đầu. Mặc định scan_level=quick.

### Đi nhanh (cho người đã rành)

- Hỏi thẳng workflow_mode + scan_level + autonomous flag.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Quét code + cấu trúc dự án sẵn có, tạo bộ tài liệu tổng quan và phân tích sâu để AI và người mới có 'bản đồ' hệ thống.

**Khi nào dùng:**

- Tiếp quản dự án cũ thiếu/lỗi thời tài liệu.
- Cần AI hiểu codebase để hỗ trợ phát triển.
- Onboarding member mới cho dự án phức tạp.
- Chuẩn bị refactor hoặc nâng cấp lớn.

**Ví dụ đơn giản:**

**Bạn nói:** "Phân tích codebase Laravel cũ trong /legacy-shop"

**Hệ thống sẽ làm:**

1. Quét cấu trúc thư mục, phát hiện framework + version.
2. Đọc dependency manifest (composer.json, package.json, …).
3. Phân loại project type theo `documentation-requirements.csv`.
4. Áp dụng pattern phù hợp: API scan, data model scan, UI scan, …
5. Sinh `index.md` + `project-overview.md` + `source-tree-analysis.md`.
6. Nếu cần đào sâu một phân vùng → chạy deep-dive workflow.

**Bạn nhận được:**

- Bộ tài liệu markdown tại `{project_knowledge}/`.
- Sơ đồ thư mục + entry point + tích hợp giữa parts.
- Liệt kê dependency, API, data model, technical debt.

**Thuật ngữ quan trọng:**

- **brownfield:** Dự án có sẵn code, khác greenfield (làm từ đầu).
- **scan_level:** quick / deep / exhaustive – mức độ chi tiết quét.
- **project_type:** Phân loại dự án (web, mobile, backend, cli, library, …) – quy định pattern quét.
- **deep-dive:** Quét chuyên sâu một phân vùng cụ thể (folder, module, feature).

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ initial_scan**: Lần quét đầu tiên – chưa có tài liệu trong `{project_knowledge}/`.
   - Tạo từ đầu `index.md`, `project-overview.md`, `source-tree-analysis.md`.
   - Mặc định scan_level=deep, có thể đổi qua flag.
   - Định tuyến → `instructions.md → step 3 → workflows/full-scan-workflow.md` với `{mode}=initial_scan`

2. **Chế độ full_rescan**: Đã có tài liệu cũ, quét lại toàn bộ và overwrite.
   - Archive bộ tài liệu cũ vào `{project_knowledge}/.archive/`.
   - Sinh lại toàn bộ tài liệu core.
   - Định tuyến → `instructions.md → step 3 → workflows/full-scan-workflow.md` với `{mode}=full_rescan`

3. **Chế độ deep_dive**: Quét sâu một phân vùng cụ thể đã được chỉ định.
   - Bắt buộc người dùng cung cấp phạm vi (folder/module).
   - scan_level=exhaustive.
   - Sinh file `deep-dive-<target>.md` riêng.
   - Định tuyến → `instructions.md → step 3 → workflows/deep-dive-workflow.md` với `{mode}=deep_dive`

4. **Chế độ resume**: Tiếp tục một lần quét bị gián đoạn.
   - Đọc `project-scan-report.json` để khôi phục `current_step`.
   - Tải lại CSV pattern theo `cached_project_types`.
   - Tự động detect file >24h cũ và đề xuất reset.
   - Định tuyến → `instructions.md → step 1 (resume branch)` với `{mode}=resume`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` để cá nhân hoá hội thoại.
   - Dùng `{communication_language}` cho mọi câu thoại.
   - Dùng `{document_output_language}` cho tài liệu kết xuất.
   - Dùng `{planning_artifacts}` vùng quét và lưu trữ artifact phụ trợ.
   - Dùng `{project_knowledge}` thư mục đích chứa bộ tài liệu sinh ra.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Router – Phát hiện trạng thái + chọn mode** → `instructions.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Router – Phát hiện trạng thái + chọn mode | Đọc `project-scan-report.json` (nếu có) hoặc `index.md` để xác định resume / full / deep-dive. | `instructions.md` |
| 2 | Full Scan – Quét toàn bộ | Phân loại project type + áp dụng pattern + sinh 3 tài liệu core. | `workflows/full-scan-workflow.md` |
| 3 | Deep Dive – Quét sâu phân vùng | Phân tích chuyên sâu folder/module được chọn + sinh `deep-dive-<target>.md`. | `workflows/deep-dive-workflow.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{project_knowledge}`.
- Index: `index.md`
- Overview: `project-overview.md`
- Source tree: `source-tree-analysis.md`
- Tài liệu phụ thuộc loại + deep-dive theo nhu cầu.
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **project-scan-report.json bị corrupt**: Backup vào `.archive/` với tên kèm timestamp, treat như chưa có report → reset workflow.
- **Repository không có dependency manifest**: Đặt project_type=unknown, dùng pattern tối thiểu, ghi rõ giới hạn trong overview.
- **Repository quá lớn (>5000 file)**: Đề xuất hạ scan_level xuống quick + chạy deep-dive nhiều vòng cho từng phân vùng quan trọng.
- **User cancel giữa chừng**: Cập nhật `status: cancelled` vào report file, không xoá file đã sinh, giữ nguyên trạng `.archive/` nếu đã tạo.
- **Phạm vi deep-dive không tồn tại**: Yêu cầu nhập lại target_path, KHÔNG tự suy luận folder gần giống.
- **File binary hoặc encoding lạ**: Skip file, ghi vào `quality_observations` của deep-dive, không treat là lỗi nghiêm trọng.

## Gợi ý chuyển tiếp

- `vibekit-tao-kien-truc`
- `vibekit-tao-prd`
- `vibekit-nghien-cuu-ky-thuat`
- `vibekit-tom-tat-san-pham`

## Liên Kết Skill (Mesh)

**Ghi ra (artifact tạo ra):**
- `project-knowledge/index.md`
- Sau khi tạo, cập nhật `_vibekitvn/project-state.yaml` (artifacts + completed_skills + decisions).

<!-- vbk-wm: 717a6f0475080977 · 5a0f3374 -->
