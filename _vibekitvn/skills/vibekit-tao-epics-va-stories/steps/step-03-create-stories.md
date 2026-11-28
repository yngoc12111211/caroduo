# Bước 3: Create Stories per Epic

## Mục Tiêu

Decompose mỗi epic thành 5-15 story với INVEST criteria.

## Quy Tắc Thực Thi Bắt Buộc

- 📋 Story tuân INVEST: Independent / Negotiable / Valuable / Estimable / Small / Testable.
- 🛑 Story > 5 day work → split.

## Trình Tự Hành Động

### 1. Mỗi epic

Liệt kê 5-15 story.
Mỗi story format: `{epic}-{story}-<slug>` (vd `1-1-user-signup`).
1 line user story: 'Là <persona>, tôi muốn <action>, để <benefit>.'
Acceptance summary: 2-3 bullet đo được (chưa Given-When-Then chi tiết – đó là job của `vibekit-tao-story`).
Estimate: 0.5 / 1 / 2 / 3 / 5 day.
Dependency: story khác cần xong trước (vd '1-2 depends on 1-1').

### 2. Coverage check

Đối chiếu mỗi epic-level AC: có story cover chưa?
Đối chiếu mỗi PRD functional req: có story support chưa?
Phát hiện gap → thêm story.

### 3. INVEST check

**Independent:** story không phụ thuộc story cùng sprint?
**Negotiable:** scope có thể adjust không cứng nhắc?
**Valuable:** deliver giá trị user nhìn thấy?
**Estimable:** team estimate được effort?
**Small:** ≤ 5 day work?
**Testable:** có cách verify pass?

> Đây là story list. Bạn duyệt hay cần adjust?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Runtime: stories (array of {key, epic, summary, ac_summary, estimate, deps}).

## Tiêu Chí Hoàn Tất Bước

- [ ] Mỗi epic có 5-15 story.
- [ ] Coverage check pass.
- [ ] INVEST pass cho ≥ 90% story.
- [ ] User duyệt.

<!-- vbk-wm: 717a6f0475080977 · 4ceb6cae -->
