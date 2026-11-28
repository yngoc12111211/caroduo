# Bước 2: Group Files

## Mục Tiêu

Tổ chức theo type / mục đích / subfolder.

## Quy Tắc Thực Thi Bắt Buộc

- 🗒️ Output trung gian được ghi vào runtime state để các step sau dùng, không in ra hết.
- ❓ Nếu user yêu cầu vượt phạm vi step, đề xuất skill phù hợp thay vì tự xử lý.
- 🛑 Tuân thủ phạm vi step – không tự lan sang phần việc của step khác.

## Ranh Giới Ngữ Cảnh

- Mọi runtime state cập nhật phải được ghi lại để step kế dùng được.
- Step này có ranh giới rõ ràng – không lan sang phần việc của step trước/sau.

## Trình Tự Hành Động

### 1. Group strategies

By extension: `.md` / `.json` / `.yaml` / etc.
By naming pattern: vd `*-template.md`, `*-spec.md`.
By subfolder structure.
Manual override nếu user chỉ định.

### 2. Sort

Alphabetical trong từng group.

## Tiêu Chí Hoàn Tất Bước

- [ ] Groups defined.
- [ ] Step kế tiếp có đủ dữ liệu để bắt đầu mà không cần hỏi lại.
- [ ] Output trung gian đã được ghi vào runtime state.

<!-- vbk-wm: 717a6f0475080977 · d4266680 -->
