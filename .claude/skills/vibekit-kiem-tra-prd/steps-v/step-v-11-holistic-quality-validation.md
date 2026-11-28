# Bước V-11: Holistic Quality

## Mục Tiêu

Đánh giá chất lượng PRD tổng thể ở 3 chiều: độ rõ ràng (clarity), đồng nhất về cấu trúc/style, và độ phù hợp với audience đích – cho điểm 1-5 và liệt kê issue theo severity.

## Quy Tắc Thực Thi Bắt Buộc

- 🔬 Đo bằng bằng chứng trích dẫn, không cảm tính.
- ⚠️ Audience-fit không phải 'thích hay không' mà là độ chi tiết có match với vai trò người đọc không.

## Ranh Giới Ngữ Cảnh

- Step này đánh giá chất lượng trình bày, không đánh giá độ chính xác business.

## Trình Tự Hành Động

### 1. Clarity

Câu mơ hồ ('xử lý phù hợp', 'tối ưu') không?
Term không nhất quán giữa section?
Jargon không giải thích?

### 2. Structure consistency

Heading hierarchy logic?
Format consistent (bullet style, table format)?

### 3. Audience fit

Audience PRD là gì (PM / dev / stakeholder)?
Độ chi tiết match audience?

### 4. Score

Quality 1-5.
Issue list theo severity.

## Cập Nhật Frontmatter Artifact

- Runtime: holistic_score (1-5 trung bình 3 chiều).
- Runtime: holistic_issues = mảng { dimension, severity ∈ {high, med, low}, location, fix }.

## Tiêu Chí Hoàn Tất Bước

- [ ] 3 chiều (clarity / structure / audience-fit) đều có điểm + dẫn chứng.
- [ ] Issue list đầy đủ, có fix gợi ý cụ thể.
- [ ] Audience của PRD đã được xác định rõ ràng (PM/dev/stakeholder).

<!-- vbk-wm: 717a6f0475080977 · 4106a70c -->
