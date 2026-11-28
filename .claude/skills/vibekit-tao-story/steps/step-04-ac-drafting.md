# Bước 4: AC Drafting – Given-When-Then

## Mục Tiêu

Viết Acceptance Criteria đo được theo format Given-When-Then.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Mỗi AC phải đo được – không 'user happy', 'fast response'.
- 📋 3-7 AC mỗi story – ít hơn → scope thiếu; nhiều hơn → split story.

## Trình Tự Hành Động

### 1. Format AC

**Given** <state khởi đầu>
**When** <user action>
**Then** <expected result với metric>
Vd: 'Given user logged in, When click "Đặt món", Then order tạo trong DB và status = pending trong < 200ms.'

### 2. Sinh 3-7 AC

Cover happy path.
Cover edge case (empty input, boundary, permission denied).
Cover error path (network fail, timeout, invalid data).
Cover performance / security nếu NFR yêu cầu.

### 3. Verify đo được

Mỗi AC trả lời được: 'làm sao biết AC này pass?'
Tránh subjective ('UX nice', 'code clean') – đẩy sang DoD.

> Đây là 3-7 AC. Bạn duyệt hay cần thêm/sửa?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Runtime: acceptance_criteria (array).

## Tiêu Chí Hoàn Tất Bước

- [ ] 3-7 AC đo được.
- [ ] Cover happy + edge + error.
- [ ] User duyệt.

<!-- vbk-wm: 717a6f0475080977 · 62a61b12 -->
