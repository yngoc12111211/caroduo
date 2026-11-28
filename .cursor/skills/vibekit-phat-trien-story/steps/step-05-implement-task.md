# Bước 5: Triển Khai Task Theo Red-Green-Refactor

## Mục Tiêu

Thực thi task/subtask hiện tại đúng thứ tự trong story file. Lặp lại bước này cho từng task chưa tick cho đến khi hết.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 TUYỆT ĐỐI KHÔNG triển khai gì không ánh xạ vào task/subtask cụ thể.
- 🛑 KHÔNG sang task tiếp theo cho đến khi task hiện tại pass test.
- 🛑 KHÔNG dừng vì 'milestone' hay 'phiên'. Chạy liên tục đến khi xong hoặc HALT.
- 🛑 Nếu cần dependency MỚI ngoài story spec → DỪNG, hỏi user phê duyệt.
- 🛑 3 lần triển khai liên tiếp fail → DỪNG, yêu cầu hướng dẫn.
- 🛑 Thiếu config cần thiết → DỪNG.

## Trình Tự Hành Động

### 1. RED – Test thất bại trước

Đọc lại task/subtask hiện tại trong story file – đây là spec có thẩm quyền.
Viết test FAIL cho chức năng task/subtask.
Chạy test, xác nhận FAIL (để chứng minh test có giá trị).

> **Nếu bạn mới bắt đầu (chế độ Giải thích kỹ):**
> - Red-Green-Refactor = 3 nhịp làm việc: viết test cho nó hỏng trước (RED), viết code tối thiểu cho test đậu (GREEN), rồi dọn lại code cho gọn (REFACTOR).
> - Vì sao viết test hỏng trước? Để chắc test thật sự kiểm được thứ cần kiểm — nếu test đậu ngay từ đầu thì nó vô dụng.
> - Bạn không cần tự viết test/code; AI làm và giải thích từng nhịp. Việc của bạn là xác nhận kết quả đúng ý.

### 2. GREEN – Code tối thiểu pass

Triển khai code TỐI THIỂU đủ để test pass.
Chạy test xác nhận PASS.
Xử lý edge case/lỗi đúng theo task spec.

### 3. REFACTOR – Cải thiện cấu trúc

Cải thiện code structure trong khi giữ test xanh.
Bám pattern + chuẩn coding từ Dev Notes + project-context.

### 4. Ghi log

Cập nhật Dev Agent Record → Implementation Plan: cách tiếp cận + quyết định.

## Cập Nhật Frontmatter Artifact

- Story file: chưa tick checkbox – chỉ tick ở step-08 sau khi validate.

## Tiêu Chí Hoàn Tất Bước

- [ ] Code task hiện tại đã viết + test xanh.
- [ ] Đã ghi quyết định kỹ thuật vào Dev Agent Record.

<!-- vbk-wm: 717a6f0475080977 · 6d41d991 -->
