# Bước 4: Xác Nhận Trước Khi Chạy

## Mục Tiêu

Hiển thị đầy đủ prompt và thông tin generate, chờ user approve.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG chạy script khi chưa có approve từ user.
- 📋 Hiển thị prompt đầy đủ — không tóm tắt, không rút gọn.
- 💰 Tính và hiển thị chi phí credits ước tính.
- ✅ Chỉ tiếp tục khi user nói: 'chạy', 'ok', 'go', 'yes', 'có', 'đồng ý'.

## Trình Tự Hành Động

### 1. Hiển thị tóm tắt generate

Kịch bản: [tên kịch bản]
Script: [đường dẫn generate.py]
Asset files: [list]
Duration: 15s (hoặc 30s nếu extend)
Credit type: i2v (48/s) hoặc v2v (80/s)
Ước tính credits: [duration × rate]

### 2. Hiển thị prompt đầy đủ

In toàn bộ prompt trong code block.
In số từ: [N words]

### 3. Chờ approve

Hỏi: 'Prompt đã đúng chưa? Nói "chạy" để generate, hoặc cho tôi biết cần chỉnh gì.'
Nếu user muốn chỉnh: quay lại bước 3, compose lại.
Nếu user approve: chuyển bước 5.

## Tiêu Chí Hoàn Tất Bước

- [ ] User đã nói approve keyword.
- [ ] Prompt final đã lock.
- [ ] Script path và assets đã xác nhận.

<!-- vbk-wm: 717a6f0475080977 · b989643d -->
