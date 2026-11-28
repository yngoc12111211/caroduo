# Bước 4: Recommend Next Workflow

## Mục Tiêu

Chọn workflow tiếp theo theo priority order.

## Quy Tắc Thực Thi Bắt Buộc

- ✅ Mọi field trong template phải được điền hoặc đánh dấu N/A có lý do – không bỏ trống lặng lẽ.
- 🛑 Nếu thiếu input bắt buộc cho artifact, dừng và yêu cầu user bổ sung trước khi viết.
- 📄 Output phải có frontmatter đầy đủ + đường dẫn lưu chính xác.

## Ranh Giới Ngữ Cảnh

- Step này không thay đổi runtime state, chỉ ghi file ra đĩa.
- Không gộp nhiều artifact vào một file trừ khi schema đã khai báo gộp.

## Trình Tự Hành Động

### 1. Priority order (sort theo epic-num.story-num)

1. Story `in-progress` → `vibekit-phat-trien-story` (story đầu).
2. Story `review` → `vibekit-danh-gia-ma-nguon` (story đầu).
3. Story `ready-for-dev` → `vibekit-phat-trien-story`.
4. Story `backlog` → `vibekit-tao-story`.
5. Retrospective `optional` → `vibekit-nhin-lai`.
6. Tất cả done → chúc mừng + đề xuất epic mới hoặc release.

### 2. Lưu state

next_story_id, next_workflow_id, next_agent.

## Tiêu Chí Hoàn Tất Bước

- [ ] Recommendation chọn xong.
- [ ] File đã ghi tại đường dẫn đúng + có frontmatter đủ field.
- [ ] User đã được thông báo đường dẫn artifact + cấu trúc nội dung.

<!-- vbk-wm: 717a6f0475080977 · 9fd2fd82 -->
