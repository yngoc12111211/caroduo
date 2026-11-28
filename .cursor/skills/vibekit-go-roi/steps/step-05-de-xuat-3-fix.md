# Bước 5: Đề Xuất 3 Fix Theo Ưu Tiên

## Mục Tiêu

Dựa trên hypothesis, đề xuất 3 fix sắp xếp theo (confidence × an toàn × thời gian). User chọn 1 → đi tiếp. KHÔNG tự áp dụng fix khi chưa có đồng thuận user.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Mode quick-fix chỉ đề xuất fix top 1 trước; nếu không ăn mới đưa fix 2-3.
- 🛑 Mode recovery bỏ qua step này, đi thẳng step 8 (rollback).
- 🛑 Mọi fix phải kèm "tác động phụ" – fix này có thể làm gì hỏng theo.

## Trình Tự Hành Động

### 1. Cấu trúc mỗi fix

Mỗi fix có 5 phần: tên, độ tự tin, thời gian dự kiến, thay đổi gì, tác động phụ tiềm năng.
Fix 1 = high-confidence + an toàn + nhanh (lý tưởng cả 3, nếu không thì 2/3).
Fix 2 = medium-confidence hoặc fix 1 hỏng thì thử.
Fix 3 = last-resort, có thể tốn nhiều thời gian / có rủi ro / cần sửa nhiều file.

### 2. Ví dụ format

**Fix 1:** Cài lại dependency. Tự tin: cao. ~2 phút. Chạy `npm install`. Tác động phụ: có thể update minor version nếu lockfile lệch.
**Fix 2:** Xóa `node_modules` + lockfile rồi cài lại. Tự tin: trung. ~5 phút. Chạy `rm -rf node_modules package-lock.json && npm install`. Tác động phụ: minor version có thể nhảy.
**Fix 3:** Downgrade Node version. Tự tin: thấp. ~10 phút. Cài Node v20 thay v22. Tác động phụ: phải đổi engines field, có thể break build script khác.

### 3. Trình bày + chờ user chọn

Show 3 fix kèm số (1/2/3).
Ghi: 'Bạn chọn fix nào? (1/2/3 hoặc viết khác)'
DỪNG, đợi user trả lời.

### 4. Beginner mode

Nếu user_skill_level = beginner: thêm 1 đoạn 'vì sao có thể ăn' bằng ngôn ngữ thường cho mỗi fix.

## Cập Nhật Frontmatter Artifact

- Cập nhật `debug-session.md` section 'Đề xuất fix': liệt kê 3 fix với 5 phần.

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã đề xuất 1-3 fix có đầy đủ 5 phần.
- [ ] User đã chọn fix muốn áp dụng (hoặc nói rõ 'không fix nào ở trên, làm cách khác').

## Bước Tiếp Theo

Tải `steps/step-06-ap-dung-fix.md`.

<!-- vbk-wm: 717a6f0475080977 · 6efabb6b -->
