# Bước 1: Brief Intake – 4 Câu Định Hướng + Core Asset Protocol

## Mục Tiêu

Lấy 4 thông tin bắt buộc + tìm/xác nhận brand assets trước khi vẽ pixel đầu tiên.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG render mockup khi thiếu 1 trong 4 thông tin. AI bịa = mockup vô dụng.
- 📋 Hỏi 4 câu trong 1 message – không hỏi rời rạc làm user mệt.
- 🎨 Mood phải cụ thể bằng tính từ – không nhận "đẹp", "modern", "professional" (quá rộng).
- 🔍 "Core Asset Protocol bắt buộc khi đụng tới brand cụ thể phải tìm logo + ảnh sản phẩm/UI screenshot THẬT, không chỉ lấy color + font rồi vẽ CSS silhouette thay thế."

## Trình Tự Hành Động

### 1. 4 câu định hướng

**Q1 (Screen)**: Màn nào? (landing / dashboard / login / pricing / app home / settings / khác)
**Q2 (Audience)**: Đối tượng đích cụ thể? (vd 'phụ huynh có con 6-12 tuổi VN' chứ không 'user nói chung')
**Q3 (Intent)**: Sau khi xem, user làm gì? (mua / đăng ký / hiểu sản phẩm / hỏi sales / quyết định)
**Q4 (Mood)**: 2-3 tính từ cảm xúc – KHÔNG 'đẹp/modern'. Vd 'đáng tin + ấm áp' / 'sắc sảo + tỉnh táo' / 'vui tươi + tự do'.

### 2. Core Asset Protocol (5 bước BẮT BUỘC khi có brand cụ thể)

**Bước 1 — Hỏi user**: yêu cầu danh sách asset đầy đủ (logo SVG, product render/screenshot, color, font, brand guideline). Nếu user có → nhận. Nếu chưa → sang bước 2.
**Bước 2 — Search official**: `<brand>.com/brand`, `/press`, `/press-kit`, App Store screenshots, official YouTube launch film. Tìm logo + ảnh sản phẩm thật (không chỉ color).
**Bước 3 — Download 3 đường**: (a) press kit official, (b) Wikimedia/official social, (c) App Store screenshot. Mỗi asset cần ≥2 source attempt.
**Bước 4 — Verify + extract**: logo có ít nhất 2 version (đậm/nhạt nền), product image ≥2000px, UI là version mới nhất, color grep từ HTML/SVG thật — không đoán.
**Bước 5 — Cố định vào brief**: mọi HTML phải `<img src="...">` reference file thật, KHÔNG vẽ lại bằng CSS/SVG.

### 3. Fallback khi không tìm thấy asset

Logo không có → dừng, hỏi user cung cấp trực tiếp. Không hardcode.
Product image (vật lý) không có → AI gen với reference > xin user > honest placeholder (ô xám + label rõ).
UI screenshot (số) không có → xin user screenshot > frame từ video demo.
Color/font không có → vào Design Direction Advisor ở stage 2.
Quality bar '5-10-2-8': search 5 vòng, gom 10 candidate, chọn 2 tốt nhất, mỗi cái ≥8/10 điểm. Không đủ thì honest placeholder.

### 4. Lưu config + ack

Set 4 biến `mockup_*`. Tóm tắt 1 dòng cho user xác nhận trước khi sang stage 2.
Liệt kê asset đã có vs còn thiếu — user biết rõ trước khi sang Direction.

## Tiêu Chí Hoàn Tất Bước

- [ ] 4 thông tin đã có.
- [ ] Asset status rõ ràng (có gì, thiếu gì, dùng honest placeholder ở đâu).
- [ ] User xác nhận tóm tắt 1 dòng trước khi sang stage Direction.

<!-- vbk-wm: 717a6f0475080977 · 87fca3f3 -->
