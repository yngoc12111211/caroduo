# Bước 5: Domain Analysis

## Mục Tiêu

Phát hiện domain complexity + key concern + required knowledge từ `data/domain-complexity.csv`.

## Quy Tắc Thực Thi Bắt Buộc

- ⚖️ Cân bằng critique và recognition – nêu cả điểm mạnh khi xứng đáng.
- 🚫 Không thay user quyết định cuối cùng; chỉ cung cấp đánh giá + lựa chọn.
- 🔬 Đưa ra phản biện cụ thể (file:line + đề xuất sửa), tránh nhận xét chung chung.

## Ranh Giới Ngữ Cảnh

- Không thay user quyết định accept/reject – chỉ cung cấp dữ liệu để user quyết.
- Step này không sửa code/artifact – chỉ phản biện và đề xuất.

## Trình Tự Hành Động

### 1. Match domain

Đọc `data/domain-complexity.csv`.
Match `signals` với keyword trong brief/research.
Chọn 1 domain (hoặc 'general' nếu không match strong).

### 2. Áp dụng concern + knowledge

Liệt kê `key_concerns` cần đối mặt.
Liệt kê `required_knowledge` để build.
Nếu domain `redirect` (vd gaming): cảnh báo + gợi ý module phù hợp.

### 3. Đề xuất research bổ sung

Theo `suggested_workflow` của domain (vd 'domain-research'): chạy `vibekit-nghien-cuu-linh-vuc` trước nếu chưa có nền.

> Bạn đã có nền kiến thức domain này chưa? Nếu chưa, có muốn pause và chạy domain research không?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted` thêm `'step-05'`, `domain`, `domain_complexity`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Domain xác định + complexity + concern.
- [ ] User confirm có nền knowledge hoặc đồng ý chạy research bổ sung.
- [ ] User có đủ dữ liệu để quyết định chấp nhận / từ chối từng finding.
- [ ] Mỗi phản biện có đề xuất cụ thể kèm theo, không chỉ phê phán.

<!-- vbk-wm: 717a6f0475080977 · ca38fa2b -->
