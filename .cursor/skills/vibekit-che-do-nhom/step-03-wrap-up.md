# Bước 3: Wrap-up

## Mục Tiêu

Khi user kết thúc, tóm tắt key points + decision (nếu có).

## Quy Tắc Thực Thi Bắt Buộc

- ❓ Nếu user yêu cầu vượt phạm vi step, đề xuất skill phù hợp thay vì tự xử lý.
- 🛑 Tuân thủ phạm vi step – không tự lan sang phần việc của step khác.
- 🗒️ Output trung gian được ghi vào runtime state để các step sau dùng, không in ra hết.

## Ranh Giới Ngữ Cảnh

- Mọi runtime state cập nhật phải được ghi lại để step kế dùng được.
- Step này có ranh giới rõ ràng – không lan sang phần việc của step trước/sau.

## Trình Tự Hành Động

### 1. Detect end

User: 'tạm dừng / đủ rồi / kết thúc / cảm ơn'.

### 2. Tóm tắt

Key points mỗi agent đã đóng góp.
Bất đồng quan điểm chính (highlight – đó là giá trị).
Decision/action item nếu user đã chọn.

### 3. Đề xuất

Skill cụ thể để xử action item (vd `vibekit-tao-prd`, `vibekit-tao-kien-truc`).

## Tiêu Chí Hoàn Tất Bước

- [ ] Tóm tắt + next-step.
- [ ] Step kế tiếp có đủ dữ liệu để bắt đầu mà không cần hỏi lại.
- [ ] Output trung gian đã được ghi vào runtime state.

<!-- vbk-wm: 717a6f0475080977 · 8b72f236 -->
