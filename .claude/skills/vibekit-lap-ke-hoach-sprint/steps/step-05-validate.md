# Bước 5: Validate + Report

## Mục Tiêu

Kiểm coverage + báo cáo tóm tắt cho user.

## Quy Tắc Thực Thi Bắt Buộc

- ⚖️ Khi nghi ngờ Pass vs Partial, chọn Partial – bảo thủ hơn dễ dãi.
- 🚫 Không tự sửa artifact ở stage này; chỉ phát hiện và ghi nhận.
- 📐 Mọi đánh giá phải dựa trên bằng chứng trích dẫn từ artifact, không cảm tính.

## Ranh Giới Ngữ Cảnh

- Không sửa artifact gốc ở step này – chỉ ghi finding.
- Đánh giá ở step này có giới hạn theo chiều đã khai báo, không lan sang chiều khác.

## Trình Tự Hành Động

### 1. Validation checklist

Mọi epic trong epic files có entry trong sprint-status.
Mọi story trong epic files có entry.
Mỗi epic có retrospective entry.
Không có entry mồ côi (không trong epic files).
Mọi giá trị status hợp lệ.
YAML syntax valid.

### 2. Đếm tổng

epic_count, story_count, in_progress_count, done_count.

### 3. Tóm tắt user

**File:** {sprint_status_file}.
**Tổng:** {epic_count} epic + {story_count} story.
**Đang làm:** {in_progress_count}.
**Done:** {done_count}.
**Next:** chạy `vibekit-trang-thai-sprint` để xem trạng thái tiếp.

## Tiêu Chí Hoàn Tất Bước

- [ ] Validation pass + report ready.
- [ ] Score đã được ghi vào runtime state cho step tổng hợp dùng.
- [ ] Mọi finding có vị trí cụ thể (file:line hoặc section) trong artifact gốc.

<!-- vbk-wm: 717a6f0475080977 · c5358276 -->
