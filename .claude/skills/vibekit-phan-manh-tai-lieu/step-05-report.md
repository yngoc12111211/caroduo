# Bước 5: Report Completion

## Mục Tiêu

Báo cáo hoàn tất cho user.

## Quy Tắc Thực Thi Bắt Buộc

- 🗒️ Output trung gian được ghi vào runtime state để các step sau dùng, không in ra hết.
- ❓ Nếu user yêu cầu vượt phạm vi step, đề xuất skill phù hợp thay vì tự xử lý.
- 🛑 Tuân thủ phạm vi step – không tự lan sang phần việc của step khác.

## Ranh Giới Ngữ Cảnh

- Mọi runtime state cập nhật phải được ghi lại để step kế dùng được.
- Step này có ranh giới rõ ràng – không lan sang phần việc của step trước/sau.

## Trình Tự Hành Động

### 1. Format report

**Source:** path + name.
**Target:** path.
**Shards created:** count.
**Index:** xác nhận `index.md` tạo.
Output / warnings từ tool.
**Tiếp theo:** xử lý tài liệu gốc.

## Tiêu Chí Hoàn Tất Bước

- [ ] User có summary.
- [ ] Step kế tiếp có đủ dữ liệu để bắt đầu mà không cần hỏi lại.
- [ ] Output trung gian đã được ghi vào runtime state.

<!-- vbk-wm: 717a6f0475080977 · c74489fe -->
