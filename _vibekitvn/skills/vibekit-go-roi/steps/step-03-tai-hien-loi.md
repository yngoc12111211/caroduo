# Bước 3: Tái Hiện Lỗi

## Mục Tiêu

Chạy command để reproduce lỗi ngay tại chỗ. Mục đích là xác nhận lỗi (a) tồn tại thật, (b) ổn định không flaky, (c) reproduce được khi user paste lại cho người khác.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Bỏ qua step này nếu mode = quick-fix VÀ user xác nhận đã reproduce được.
- 🛑 Skip hoàn toàn nếu mode = recovery (project đã broken, không reproduce nữa).
- ⚠️ KHÔNG chạy command destructive (drop, force, rm -rf, deploy, push). Chỉ chạy command read/build/test.

## Trình Tự Hành Động

### 1. Xác định command tái hiện

Hỏi user (hoặc đoán từ phân loại lỗi): command nào trigger lỗi? Ví dụ `npm run build`, `npm test`, hay `npm run dev` rồi vào trang X.
Nếu là behavior error: hỏi step-by-step để click ra lỗi.

### 2. Chạy command + capture output

Chạy command, capture STDOUT + STDERR đầy đủ.
Nếu output dài > 500 dòng: lưu vào file tạm + chỉ paste 30 dòng quan trọng vào debug-session.

### 3. So sánh với error gốc

Output có khớp với error user paste lúc đầu không?
Nếu KHÔNG khớp → có thể env khác, hỏi user dùng gì.
Nếu khớp → confirm, đi tiếp step 4.

### 4. Đo độ ổn định

Mode deep-debug: chạy command lại 2 lần nữa. Lỗi mỗi lần đều xuất hiện = stable. Nếu không = flaky → ghi flag flaky vào session.
Flaky bug khó hơn stable bug → cảnh báo user.

## Cập Nhật Frontmatter Artifact

- Cập nhật `debug-session.md` section 'Tái hiện': command, output trích, status (reproduced / not-reproduced / flaky).

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã chạy command (hoặc skip có lý do).
- [ ] Đã capture output.
- [ ] Đã xác định reproducibility.

## Bước Tiếp Theo

Tải `steps/step-04-phan-tich-root-cause.md`.

<!-- vbk-wm: 717a6f0475080977 · 0d5d3bd0 -->
