# Bước 1: Phân Tích Ad Mẫu

## Mục Tiêu

Giải mã toàn bộ cấu trúc của ad mẫu thắng để extract blueprint.

## Quy Tắc Thực Thi Bắt Buộc

- 🎬 Phân tích 5 chiều: script, bối cảnh, nhân vật, camera, beat structure.
- 📝 Ghi rõ từng beat (thời điểm + nội dung + cảm xúc).
- 🚫 Không viết prompt ở bước này — chỉ phân tích và extract.

## Trình Tự Hành Động

### 1. Phân tích script

Hook (0-3s): câu mở đầu hoặc action đầu tiên là gì?
Body (3-12s): điểm đau, lợi ích, demo sản phẩm như thế nào?
CTA (12-15s): call-to-action rõ ràng hay implied?

### 2. Phân tích bối cảnh & nhân vật

Setting: phòng ngủ, ngoài trời, studio giả, minimal?
Nhân vật: giới tính, độ tuổi ước tính, phong cách ăn mặc, năng lượng?
Camera: selfie cầm tay, tripod cố định, di chuyển?

### 3. Phân tích beat structure

Liệt kê từng beat theo timestamp.
Mỗi beat: [thời gian] — [action/line] — [cảm xúc/tone]

### 4. Xác định kỹ thuật Arcads phù hợp

Ad này gần kịch bản nào nhất trong 5 loại?
Cần i2v (image reference) hay v2v (video reference)?

## Tiêu Chí Hoàn Tất Bước

- [ ] script_blueprint đã extract (hook + body + CTA).
- [ ] setting, character, camera đã xác định.
- [ ] beat_list[] đã liệt kê.
- [ ] scenario_hint đã gợi ý.

<!-- vbk-wm: 717a6f0475080977 · 241c1230 -->
