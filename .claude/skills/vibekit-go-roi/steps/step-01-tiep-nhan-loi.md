# Bước 1: Tiếp Nhận Lỗi & Phân Loại

## Mục Tiêu

Đọc đầy đủ thông báo lỗi user cung cấp (KHÔNG cắt bớt), phân loại loại lỗi, xác nhận thông tin môi trường tối thiểu (OS, ngôn ngữ + version, package manager) để bước sau biết cần check gì.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG đoán lỗi khi user mới chỉ paste 1 dòng – yêu cầu paste cả stack trace.
- 🛑 KHÔNG bỏ qua phần "vì sao bạn nghĩ là lỗi" – đôi khi behavior đúng nhưng user kỳ vọng sai.
- 📂 Đọc error đầy đủ; nếu dài, tóm tắt lại 3 dòng cho user xác nhận đã hiểu đúng.

## Trình Tự Hành Động

### 1. Yêu cầu thông tin lỗi đầy đủ

Yêu cầu user paste: (a) command đã chạy, (b) error message hoặc behavior bất thường, (c) hành vi kỳ vọng.
Nếu user chỉ nói 'app bị lỗi' không kèm gì → hỏi 3 câu trên trước khi tiếp tục.

### 2. Phân loại loại lỗi

Build error: lỗi xảy ra khi `npm run build` / compile.
Runtime error: app khởi động được nhưng crash khi chạy.
Test error: test fail.
Type error: TypeScript / type checker đỏ rực.
Dependency error: thiếu module / version conflict.
Env error: thiếu biến môi trường / config.
Behavior error: chạy không crash nhưng output sai.
Deploy error: chạy local OK, lên production fail.

### 3. Thu thập môi trường

Hỏi (hoặc tự đọc nếu có quyền): OS, Node version (`node -v`), package manager (npm/yarn/pnpm), framework chính (Next/Astro/Vite/...).
Nếu là deploy error: thêm platform (Vercel/Railway/...) và lần deploy gần nhất khi nào.

### 4. Detect mode

Nếu error message ngắn (< 5 dòng) + user nói 'fix nhanh' → mode = quick-fix.
Nếu user nói 'rollback' / 'khôi phục' / project broken nặng (build commit gần nhất cũng fail) → mode = recovery.
Còn lại → mode = deep-debug.

## Cập Nhật Frontmatter Artifact

- Tạo `debug-session.md` mới trong `{output_folder}/debug-sessions/<timestamp>-<error-slug>.md` với section: Error gốc, Môi trường, Mode, Phân loại.

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã có error message đầy đủ (stack trace nếu có).
- [ ] Đã xác định loại lỗi.
- [ ] Đã thu thập môi trường tối thiểu.
- [ ] Đã chọn mode (quick-fix / deep-debug / recovery).
- [ ] Đã tạo file `debug-session.md` ban đầu.

## Bước Tiếp Theo

Tải `steps/step-02-tai-ngu-canh.md`.

<!-- vbk-wm: 717a6f0475080977 · c91787fd -->
