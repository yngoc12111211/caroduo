# Bước 2: PRD Analysis

## Mục Tiêu

Đánh giá PRD theo readiness dimension: completeness + clarity + measurable AC + NFR.

## Trình Tự Hành Động

### 1. Completeness

Có Vision + Persona + Success Criteria + Journey + Scope + Functional + NFR?
Section nào missing → high risk.

### 2. Clarity

Câu mơ hồ ('user happy', 'fast') xuất hiện không?
Term không nhất quán giữa section?
AC subjective không đo được?

### 3. Measurable AC

Mỗi feature có ≥ 3 AC đo được?
AC có metric / state cụ thể?

### 4. NFR coverage

Performance + security + accessibility + scalability có target không?
Compliance theo domain (nếu có) có đề cập?

### 5. Score 1-5 mỗi dimension

5: outstanding – không gì cần thêm.
4: tốt – minor polish.
3: đủ dùng – major polish recommended.
2: gap đáng kể – cần fix trước sprint.
1: critical missing – không thể proceed.

## Cập Nhật Frontmatter Artifact

- Runtime: prd_scores (object).

## Tiêu Chí Hoàn Tất Bước

- [ ] Score 4 dimension.
- [ ] Issue list cho score < 4.

<!-- vbk-wm: 717a6f0475080977 · 1dc00816 -->
