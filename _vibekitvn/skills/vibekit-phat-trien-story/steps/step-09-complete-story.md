# Bước 9: Hoàn Tất Story – DoD + Status=review

## Mục Tiêu

Validate Definition of Done + đánh dấu story sang `review`.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Task chưa tick hết → DỪNG, hoàn thành trước.
- 🛑 Regression fail → DỪNG, sửa trước.
- 🛑 File List thiếu → DỪNG, cập nhật.
- 🛑 DoD validation fail → DỪNG, xử lý.

## Trình Tự Hành Động

### 1. Verify mọi task đã tick

Quét lại story file – mọi `[ ]` phải thành `[x]`.

### 2. Chạy full regression cuối cùng

Bắt buộc – không skip vì 'mới chạy ở step-07'.

### 3. DoD checklist (xem `checklist.md`)

Tất cả task tick `[x]`.
Triển khai thoả mọi AC.
Unit test cho chức năng cốt lõi đã add/update.
Integration test cho tương tác component (nếu cần).
E2E test cho luồng quan trọng (nếu story yêu cầu).
Full test PASS – không hồi quy.
Lint + static analysis PASS.
File List đủ mọi file thay đổi.
Dev Agent Record có Implementation Notes.
Change Log có tóm tắt thay đổi.
Chỉ các phần story được phép đã được sửa.

### 4. Cập nhật Story Status

Set `Status: review` trong story file.

### 5. Đồng bộ sprint-status.yaml

Nếu file tồn tại VÀ `current_sprint_status != no-sprint-tracking`:
  • Verify trạng thái hiện tại là `in-progress`.
  • Update `development_status[story_key] = review`, `last_updated = today`.
  • Lưu file – GIỮ NGUYÊN comment + cấu trúc + định nghĩa trạng thái.
Nếu không tìm thấy story_key trong sprint-status: cảnh báo 'sprint-status có thể không đồng bộ', nhưng KHÔNG fail.

## Cập Nhật Frontmatter Artifact

- Story file: `Status: review`.
- Sprint-status.yaml: `development_status[<story_key>]: review`.

## Tiêu Chí Hoàn Tất Bước

- [ ] DoD checklist PASS hoàn toàn.
- [ ] Story Status = review.
- [ ] Sprint-status đã đồng bộ (hoặc đã ghi nhận skip).

<!-- vbk-wm: 717a6f0475080977 · e0e818fa -->
