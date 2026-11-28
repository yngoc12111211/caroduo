# Bước 1: Nạp Registry Phương Pháp & Phân Tích Ngữ Cảnh

## Mục Tiêu

Nạp methods.csv + agent-manifest, phân tích context (loại nội dung / độ phức tạp / nhu cầu / rủi ro / sáng tạo) để chọn 5 phương pháp phù hợp nhất.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG bịa method ngoài CSV.
- 📖 Đọc HOÀN CHỈNH methods.csv trước khi đề xuất.

## Trình Tự Hành Động

### 1. Nạp registry

Đọc `./methods.csv` – các cột: num, category, method_name, description, output_pattern.
Đọc `{project-root}/_vibekitvn/_config/agent-manifest.csv` (nếu có) cho party mode.

### 2. Phân tích ngữ cảnh

Loại nội dung (PRD / kiến trúc / brainstorm / story / báo cáo).
Độ phức tạp (đơn giản / trung bình / phức tạp / hệ thống lớn).
Nhu cầu stakeholder (1 người / nhiều bên có lợi ích khác nhau).
Mức rủi ro (thấp / trung / cao – ảnh hưởng tài chính/an toàn).
Tiềm năng sáng tạo (đã có khung / cần đột phá).

### 3. Lựa chọn 5 phương pháp

Match category phù hợp với context (vd risk → category=risk; brainstorm → creative; PRD review → core+research).
Cân bằng nền tảng + chuyên sâu: 1-2 method 'core' + 2-3 method category đặc thù.
Đọc description chi tiết để đảm bảo phù hợp purpose section đang xử lý.

### 4. Lưu state

`current_section_content`, `selected_methods` (5 đề xuất), `applied_methods` (rỗng ban đầu).

## Cập Nhật Frontmatter Artifact

- Không update file – chỉ in-memory state.

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã có 5 method đề xuất + lý do match context.
- [ ] Đã có agent-manifest nếu party mode.

<!-- vbk-wm: 717a6f0475080977 · 2df9a0dc -->
