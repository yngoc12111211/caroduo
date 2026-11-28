# Bước 7: Kiểm Thử Sau Fix

## Mục Tiêu

Chạy lại command tái hiện ở bước 3 + smoke test các tính năng chính + chạy regression test (nếu có) để xác nhận fix ăn + không gây regression.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Fix chỉ được tính là "ăn" khi command tái hiện không còn lỗi VÀ smoke check pass.
- 🛑 Nếu có test suite bắt buộc chạy `npm test` (hoặc tương đương) để check regression.
- ⏸️ Nếu test fail nhưng KHÁC test fail → đó là regression mới → quay về step 5 hoặc rollback.

## Trình Tự Hành Động

### 1. Chạy lại command tái hiện

Chạy lại command y hệt bước 3.
Kết quả PASS → fix ăn, đi tiếp.
Kết quả FAIL → fix không ăn, sang heading dưới.

### 2. Smoke check tính năng chính

Hỏi (hoặc dùng default): 3 luồng quan trọng nhất của app là gì? (vd: login, tạo bài, xem bài)
Test thủ công hoặc qua command từng luồng.
Beginner mode: hướng dẫn user click thử trong browser, không dùng terminal.

### 3. Chạy test suite nếu có

Detect framework test (jest/vitest/playwright/...)
Chạy `npm test` hoặc command tương đương.
Đọc kết quả: PASS toàn bộ = fix ăn, không regression.
Có test fail mới (chưa từng fail trước đây) = regression → đề xuất rollback.

### 4. Quyết định

Tất cả PASS → đi step 8 (commit checkpoint).
Có FAIL → ghi rõ FAIL nào, quay về step 5 hỏi user fix tiếp hay rollback.
3 lần fix liên tiếp đều FAIL → BẮT BUỘC đi step 8 mode rollback.

## Cập Nhật Frontmatter Artifact

- Cập nhật `debug-session.md` section 'Kiểm thử': command đã chạy, kết quả, regression flag, quyết định kế tiếp.

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã chạy lại command tái hiện.
- [ ] Đã smoke check (hoặc giải thích vì sao skip).
- [ ] Đã chạy test suite nếu có.
- [ ] Đã có quyết định thành công / fix tiếp / rollback.

## Bước Tiếp Theo

Tải `steps/step-08-checkpoint-rollback.md`.

<!-- vbk-wm: 717a6f0475080977 · e052d8e1 -->
