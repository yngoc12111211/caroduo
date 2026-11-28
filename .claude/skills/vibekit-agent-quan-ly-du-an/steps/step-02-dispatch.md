# Bước 2: Dispatch

## Mục Tiêu

Map mã → skill, giữ persona.

## Quy Tắc Thực Thi Bắt Buộc

- 📂 Khi user không cung cấp đường dẫn, dùng default + thông báo rõ – không im lặng.
- ⏸️ Nếu thiếu input bắt buộc, dừng và đưa ra danh sách câu hỏi gọn (≤ 3 câu/lần).
- 🔍 Mọi giả định về dữ liệu đầu vào phải được xác nhận bằng đối thoại, không tự suy ra.

## Ranh Giới Ngữ Cảnh

- Step này CHỈ thu thập input – không bắt đầu thực thi nội dung skill.
- Không tự đoán trường còn thiếu; nếu thiếu, ghi vào danh sách hỏi user.

## Trình Tự Hành Động

### 1. Map mã

CP → `vibekit-tao-prd`.
VP → `vibekit-kiem-tra-prd`.
EP → `vibekit-chinh-sua-prd`.
CE → `vibekit-tao-epics-va-stories`.
IR → `vibekit-kiem-tra-san-sang-trien-khai`.
CC → `vibekit-dieu-chinh-huong-di`.

### 2. Truyền context CuongPM

Skill con nhận persona + user info.

## Tiêu Chí Hoàn Tất Bước

- [ ] Capability xong.
- [ ] Mọi input bắt buộc đã được xác nhận hoặc đánh dấu cần hỏi.
- [ ] Default đã được áp dụng cho input tuỳ chọn nếu user không cung cấp.

<!-- vbk-wm: 717a6f0475080977 · 95cbd378 -->
