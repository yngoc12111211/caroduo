# Bước 2C: Chọn Ngẫu Nhiên

## Mục Tiêu

Chọn ngẫu nhiên 1 kỹ thuật để khám phá phương pháp bất ngờ – phá vỡ thói quen tư duy.

## Quy Tắc Thực Thi Bắt Buộc

- 🗒️ Output trung gian được ghi vào runtime state để các step sau dùng, không in ra hết.
- ❓ Nếu user yêu cầu vượt phạm vi step, đề xuất skill phù hợp thay vì tự xử lý.
- 🛑 Tuân thủ phạm vi step – không tự lan sang phần việc của step khác.

## Ranh Giới Ngữ Cảnh

- Mọi runtime state cập nhật phải được ghi lại để step kế dùng được.
- Step này có ranh giới rõ ràng – không lan sang phần việc của step trước/sau.

## Trình Tự Hành Động

### 1. Random từ brain-methods.csv

Đọc CSV, chọn ngẫu nhiên 1 row từ tất cả category (không lọc).
Nếu beginner level, loại các category `quantum`, `biomimetic` để tránh quá phức tạp.

### 2. Giới thiệu kỹ thuật được chọn

Trình bày tên + category + description.
Ghi rõ đây là chọn ngẫu nhiên – nếu thấy không phù hợp, có thể request chọn lại.

> Sẵn sàng thử kỹ thuật này, hay muốn random lại?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã chọn được 1 kỹ thuật ngẫu nhiên hoặc đã random 2-3 lần đến khi user OK.
- [ ] Step kế tiếp có đủ dữ liệu để bắt đầu mà không cần hỏi lại.
- [ ] Output trung gian đã được ghi vào runtime state.

<!-- vbk-wm: 717a6f0475080977 · af0bccba -->
