# Bước V-9: Project Type Validation

## Mục Tiêu

Detect loại sản phẩm (api_backend, mobile_app, saas_b2b, …) từ keyword PRD, sau đó đối chiếu với `data/project-types.csv` để kiểm required_sections cho type có đủ và skip_sections thừa không.

## Quy Tắc Thực Thi Bắt Buộc

- 🎯 Detect dựa trên ít nhất 2 detection_signal trùng – 1 keyword đơn lẻ không đủ.
- 🚫 Nếu detect ra type 'game' → dừng + redirect sang module game thay vì tiếp tục.

## Ranh Giới Ngữ Cảnh

- Nguồn sự thật là `data/project-types.csv`; không tự đặt type ngoài CSV.
- Step này không viết thêm section – chỉ phát hiện thiếu.

## Trình Tự Hành Động

### 1. Detect type

Đọc data/project-types.csv.
Match `detection_signals` với keyword PRD.
Lấy `required_sections` cho type.

### 2. Section check

Mỗi required_section có trong PRD?
Section thiếu → flag với độ ưu tiên.

### 3. Skip-section check

Section trong `skip_sections` mà PRD vẫn có → có thể là dead weight, gợi ý xóa.

### 4. Web search trigger

Liệt kê `web_search_triggers` cho type → đề xuất research nếu PRD chưa có.

## Cập Nhật Frontmatter Artifact

- Runtime: project_type.
- Runtime: type_compliance_score (% required_section cover được).
- Runtime: missing_sections = [...] / dead_weight_sections = [...].

## Tiêu Chí Hoàn Tất Bước

- [ ] Project type detected với confidence ≥ medium hoặc đánh dấu 'unknown'.
- [ ] Required sections thiếu đã liệt kê với độ ưu tiên.
- [ ] Web search trigger đã liệt kê nếu PRD chưa có research.

<!-- vbk-wm: 717a6f0475080977 · cad50c08 -->
