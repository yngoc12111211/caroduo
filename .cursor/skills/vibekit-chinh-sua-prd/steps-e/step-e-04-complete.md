# Bước E-4: Complete & Handoff

## Mục Tiêu

Tóm tắt thay đổi + đề xuất next step.

## Trình Tự Hành Động

### 1. Tóm tắt thay đổi

Số mục đã sửa (high/med/low).
Section ảnh hưởng nhiều nhất.
Diff tóm tắt (mô tả ngắn gọn, không dump full diff).

### 2. Báo cáo trạng thái PRD

Format hiện tại (VIBEKIT).
Coverage prd-purpose: {n}/{total} tiêu chí pass.
Còn TODO/gap nào cần xử lý vòng sau.

### 3. Đề xuất next step

Nếu PRD đã sạch + đầy đủ: chạy `vibekit-tao-kien-truc` để xây kiến trúc.
Nếu cần break thành story: chạy skill tạo story.
Nếu validation report còn finding chưa xử lý: lên kế hoạch vòng edit kế tiếp.
Nếu cần feedback stakeholder: gợi ý chia sẻ link PRD.

### 4. Đóng workflow

Lưu file lần cuối.
Thông báo user đường dẫn PRD updated.

## Cập Nhật Frontmatter Artifact

- PRD file: thêm `'complete-edit-{date}'` vào `stepsCompleted`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Tóm tắt rõ ràng cho user.
- [ ] Đã đề xuất next step phù hợp với context.
- [ ] PRD file đã đóng đúng trạng thái.

<!-- vbk-wm: 717a6f0475080977 · abeac576 -->
