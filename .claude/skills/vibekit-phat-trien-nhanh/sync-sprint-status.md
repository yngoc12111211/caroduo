# Helper: Sync Sprint Status

**Mục đích:** đồng bộ `sprint-status.yaml` + file story khi task touch story đang được track trong sprint hiện tại, giữ cho artifact tracking luôn phản ánh đúng thực tế.
**Khi dùng:** chạy ở Bước 5 (Present) nếu task liên quan story đang track trong sprint.

## Điều kiện tiên quyết

Đã có file `{implementation_artifacts}/sprint-status.yaml`.
Đã có ít nhất 1 story_key suy luận được từ branch / commit / user input.

## Quy Trình 6 bước

1. Phát hiện story_key liên quan (từ branch name, commit message, hoặc hỏi user xác nhận).
2. Đọc `{implementation_artifacts}/sprint-status.yaml` và parse.
3. Verify story tồn tại và status hiện tại (nếu không tồn tại → dừng + warn).
4. Cập nhật `last_updated` phản ánh ngày hiện tại. Status thường KHÔNG đổi (vì task chưa đóng story trọn vẹn).
5. Mở file story `<story-key>.md`:
   - Append đường dẫn file vừa sửa vào section File List.
   - Append entry mới vào Change Log với timestamp + 1 câu mô tả thay đổi.
   - Note ngắn vào Dev Agent Record → Implementation Notes.
6. Lưu cả hai file (yaml + md), commit hai thay đổi này cùng commit code task.

## Edge case

Story_key không tồn tại trong sprint-status → warn 'sprint state có thể không đồng bộ'; KHÔNG tự tạo entry bừa.
Story status = `done` đã close → cảnh báo task có thể nên là story mới (gợi ý `vibekit-tao-story`).
Story status = `review` → note rõ 'task này thuộc round review fixes', dùng để đối chiếu khi reviewer audit.
Story status = `blocked` → kiểm xem task đang remove blocker hay vố tình tiếp tục dù blocker chưa gỡ → confirm với user.

## Đầu ra mong đợi

sprint-status.yaml: thêm/cập nhật 1 entry, last_updated mới.
Story file: File List + Change Log + Dev Notes có thêm entry mới.
Hai file vẫn parse hợp lệ (YAML / markdown frontmatter).

<!-- vbk-wm: 717a6f0475080977 · a7b2d543 -->
