# Bước 2: Chọn Kịch Bản

## Mục Tiêu

Xác định kịch bản Arcads phù hợp nhất và liệt kê asset cần có.

## Quy Tắc Thực Thi Bắt Buộc

- 🎯 Gợi ý kịch bản dựa trên phân tích bước 1 — nhưng để user quyết định.
- 📋 Liệt kê chính xác các file asset cần có cho kịch bản được chọn.
- ⚠️ Kiểm tra xem asset đã có chưa trước khi tiếp tục.

## Trình Tự Hành Động

### 1. Gợi ý kịch bản

Trình bày tối đa 2 kịch bản phù hợp nhất với lý do ngắn.
Nêu trade-off: talking-head tự nhiên hơn nhưng có thể bị moderation; faceless an toàn hơn.
Hỏi user chọn kịch bản nào.

### 2. Xác nhận asset

Sau khi user chọn, liệt kê chính xác files cần có.
Hỏi user: 'Bạn đã có các file này chưa? Nếu chưa hãy chuẩn bị rồi báo tôi.'
Chờ user xác nhận asset đã sẵn sàng trước khi sang bước 3.

### 3. Xác nhận đường dẫn repo

Xác nhận đường dẫn tới thư mục claude-arcads.
Kiểm tra file .env tồn tại và có ARCADS_KEY, ARCADS_PRODUCT_ID.

## Tiêu Chí Hoàn Tất Bước

- [ ] scenario đã chọn (một trong 5 kịch bản).
- [ ] asset_list[] đã xác nhận sẵn sàng.
- [ ] arcads_repo_path đã xác nhận.
- [ ] env đã kiểm tra.

<!-- vbk-wm: 717a6f0475080977 · 851de72e -->
