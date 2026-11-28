# Bước 4: Decision Support – Trade-off Matrix

## Mục Tiêu

Trade-off matrix + recommendation để user quyết.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Tuân thủ phạm vi step – không tự lan sang phần việc của step khác.
- 🗒️ Output trung gian được ghi vào runtime state để các step sau dùng, không in ra hết.
- ❓ Nếu user yêu cầu vượt phạm vi step, đề xuất skill phù hợp thay vì tự xử lý.

## Ranh Giới Ngữ Cảnh

- Step này có ranh giới rõ ràng – không lan sang phần việc của step trước/sau.
- Mọi runtime state cập nhật phải được ghi lại để step kế dùng được.

## Trình Tự Hành Động

### 1. Trade-off matrix

Cột: option, schedule impact, scope impact, quality impact, team morale, stakeholder satisfaction.
Cho điểm 1-5 mỗi tiêu chí với explanation 1 dòng.

### 2. Recommendation

Đề xuất 1 option + lý do chính.
Note rõ trade-off chấp nhận.
Đề xuất alternative nếu condition X xảy ra.

### 3. Hỏi user duyệt

Trình bày matrix + recommendation.

> Bạn chọn option nào? Hoặc cần thảo luận thêm?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Runtime: chosen_option, rationale.

## Tiêu Chí Hoàn Tất Bước

- [ ] Matrix đầy đủ.
- [ ] Recommendation + alternative.
- [ ] User chọn option.
- [ ] Output trung gian đã được ghi vào runtime state.
- [ ] Step kế tiếp có đủ dữ liệu để bắt đầu mà không cần hỏi lại.

<!-- vbk-wm: 717a6f0475080977 · 731eb1df -->
