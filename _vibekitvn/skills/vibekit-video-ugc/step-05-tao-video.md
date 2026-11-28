# Bước 5: Tạo Video

## Mục Tiêu

Chạy script Python tương ứng, theo dõi tiến trình, báo cáo kết quả.

## Quy Tắc Thực Thi Bắt Buộc

- ▶️ Chạy đúng script của kịch bản đã chọn.
- ⏳ Poll mỗi 30s — thông báo tiến trình cho user.
- 📊 Báo cáo đầy đủ: filename, file size, credits used.
- 🔧 Nếu output 0KB hoặc failed: chẩn đoán lỗi moderation và gợi ý fix.

## Trình Tự Hành Động

### 1. Chạy script

cd vào thư mục kịch bản tương ứng.
Inject prompt vào script (hoặc ghi vào biến env tạm).
Chạy: python generate.py

### 2. Theo dõi tiến trình

Thông báo: 'Đang generate... (thường mất 5-10 phút)'
Poll mỗi 30s — hiển thị status: pending → generated/failed.

### 3. Báo cáo kết quả

Nếu thành công: in filename, kích thước file, credits đã dùng.
Gợi ý: 'Muốn tạo variation khác? Nói "tạo lại" để generate thêm.'
Nếu thất bại (0KB hoặc failed):
  - Chẩn đoán: likely content moderation
  - Gợi ý fix tùy kịch bản (thay clothing description, switch i2v/v2v...)
  - Hỏi user muốn thử lại không

## Tiêu Chí Hoàn Tất Bước

- [ ] Script đã chạy xong (success hoặc failure).
- [ ] Kết quả đã báo cáo.
- [ ] Gợi ý tiếp theo đã đưa ra.

<!-- vbk-wm: 717a6f0475080977 · 4766936b -->
