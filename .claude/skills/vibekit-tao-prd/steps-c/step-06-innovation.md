# Bước 6: Innovation Signal

## Mục Tiêu

Phát hiện điểm sáng tạo / disrupt khả thi cho sản phẩm.

## Quy Tắc Thực Thi Bắt Buộc

- ✅ Mọi field trong template phải được điền hoặc đánh dấu N/A có lý do – không bỏ trống lặng lẽ.
- 🛑 Nếu thiếu input bắt buộc cho artifact, dừng và yêu cầu user bổ sung trước khi viết.
- 📄 Output phải có frontmatter đầy đủ + đường dẫn lưu chính xác.

## Ranh Giới Ngữ Cảnh

- Không gộp nhiều artifact vào một file trừ khi schema đã khai báo gộp.
- Step này không thay đổi runtime state, chỉ ghi file ra đĩa.

## Trình Tự Hành Động

### 1. Innovation matrix

Trục 1: thị trường (existing / adjacent / new).
Trục 2: công nghệ (existing / new).
Sản phẩm rơi vào quadrant nào?

### 2. Differentiation

3 điểm đặc thù sản phẩm có (so với đối thủ + thay thế).
Mỗi điểm: dẫn chứng từ research / domain knowledge.

### 3. Innovation signal từ project type

Đọc cột `innovation_signals` của `data/project-types.csv` cho type tương ứng.
Áp dụng vào sản phẩm này nếu phù hợp.

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted` thêm `'step-06'`, `innovation_quadrant`, `differentiation`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Quadrant + 3 differentiation.
- [ ] Innovation signal có cân nhắc.
- [ ] User đã được thông báo đường dẫn artifact + cấu trúc nội dung.
- [ ] File đã ghi tại đường dẫn đúng + có frontmatter đủ field.

<!-- vbk-wm: 717a6f0475080977 · d62fb2b9 -->
