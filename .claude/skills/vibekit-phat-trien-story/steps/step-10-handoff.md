# Bước 10: Bàn Giao & Hỗ Trợ User

## Mục Tiêu

Tóm tắt kết quả, mời user hỏi rõ phần đã làm, gợi ý next step.

## Trình Tự Hành Động

### 1. Tóm tắt thành quả

Story ID + key + tiêu đề.
Thay đổi chính đã làm.
Test đã thêm (số lượng + loại).
File đã chỉnh sửa (tham chiếu File List).
Đường dẫn story file + status hiện tại = review.

### 2. Mời user hỏi (theo user_skill_level)

Đã triển khai gì + cách hoạt động.
Lý do quyết định kỹ thuật.
Cách test/verify thay đổi.
Pattern/library/cách tiếp cận đã dùng.
Bất kỳ thứ gì khác user muốn rõ.

### 3. Đề xuất next step

Review story đã triển khai + test thay đổi.
Verify lại tất cả AC.
Sẵn sàng deploy nếu phù hợp.
Chạy `code-review` skill (nên dùng LLM khác với LLM đã dev story này).
Tuỳ chọn: nếu có module Test Architect, chạy `/vibekit:tea:automate` để mở rộng guardrail tests.

### 4. Linh hoạt

Nếu sprint-status tồn tại: gợi ý xem tiến độ dự án.
Cho phép user chọn hướng đi riêng.

### 5. Cập nhật bộ nhớ dự án (project-state)

Cập nhật `_vibekitvn/project-state.yaml`: set `current_phase: implementation`, thêm vào `artifacts` story vừa xong `{name: story-{id}.md, by: vibekit-phat-trien-story}`, thêm `vibekit-phat-trien-story` vào `completed_skills` (nếu chưa có).
Cập nhật `updated_at`.

## Cập Nhật Frontmatter Artifact

- Không cập nhật thêm.

## Tiêu Chí Hoàn Tất Bước

- [ ] User đã được tóm tắt rõ ràng.
- [ ] Đã trả lời câu hỏi follow-up (hoặc user xác nhận không có).
- [ ] Đã đề xuất next step phù hợp.
- [ ] `_vibekitvn/project-state.yaml` đã được cập nhật (story vào artifacts, phase=implementation).

<!-- vbk-wm: 717a6f0475080977 · 6eb1854d -->
