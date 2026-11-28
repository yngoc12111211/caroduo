# Bước 1: Đọc và Validate Checkpoint

## Mục Tiêu

Đọc session-state.md, kiểm tra tính hợp lệ và tuổi của checkpoint.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Nếu session-state.md không tồn tại → DỪNG, hướng dẫn chạy vibekit-ghi-nho trước.
- ⚠️ Nếu checkpoint >7 ngày cũ → warn user, hỏi có muốn dùng không.
- 📋 Parse đủ tất cả sections — không bỏ qua section nào dù rỗng.

## Trình Tự Hành Động

### 1. Check file tồn tại

Kiểm tra `{planning_artifacts}/session-state.md`.
Nếu không tồn tại: 'Chưa có checkpoint. Chạy @vibekit-ghi-nho trước khi kết thúc phiên để lưu context.' → DỪNG.

### 2. Đọc và parse

Đọc toàn bộ nội dung session-state.md.
Parse frontmatter: version, saved_at.
Parse 7 sections: Đang làm gì / Hoàn thành / Đang dở / Files active / Quyết định / Artifact / Bước tiếp.

### 3. Kiểm tra tuổi checkpoint

Tính số ngày từ saved_at đến hiện tại.
Nếu >7 ngày: warn '⚠️ Checkpoint này đã [N] ngày. Thông tin có thể lỗi thời.' + hỏi 'Vẫn muốn dùng không?'
Nếu ≤7 ngày: tiếp tục không hỏi.

## Tiêu Chí Hoàn Tất Bước

- [ ] session-state.md đã được đọc và parsed đầy đủ.
- [ ] Tuổi checkpoint đã kiểm tra.
- [ ] Tất cả sections đã được extract vào biến nội bộ.

<!-- vbk-wm: 717a6f0475080977 · 66fde8fb -->
