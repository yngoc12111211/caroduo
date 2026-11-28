# Bước V-10: SMART Validation

## Mục Tiêu

Đánh giá mỗi business goal trong PRD theo 5 tiêu chí SMART (Specific, Measurable, Achievable, Relevant, Time-bound) và liệt kê tiêu chí thiếu cho từng goal không đạt.

## Quy Tắc Thực Thi Bắt Buộc

- ✨ Pass full chỉ khi đủ 5/5 tiêu chí; 4/5 = Partial; ≤ 3/5 = Fail.
- 🔍 'Achievable' đánh giá dựa trên resource đã ghi trong PRD; nếu không có dữ kiện → đánh dấu 'không kiểm được'.

## Ranh Giới Ngữ Cảnh

- CHỈ đánh giá business goal + success criteria; không đánh giá feature/AC ở stage này.

## Trình Tự Hành Động

### 1. Quét goal

Tìm section Vision + Success Criteria + Business Goals.
Mỗi goal kiểm:
  • **Specific:** rõ + cụ thể, không 'làm app tốt'.
  • **Measurable:** có metric.
  • **Achievable:** khả thi với resource hiện có.
  • **Relevant:** liên quan vision.
  • **Time-bound:** có timeline.

### 2. Score

% goal pass SMART (5/5 mới full pass).
Liệt kê goal fail kèm tiêu chí thiếu + recommendation.

## Cập Nhật Frontmatter Artifact

- Runtime: smart_score (% goal pass full SMART).
- Runtime: smart_fails = mảng { goal, missing_criteria: [...], suggestion }.

## Tiêu Chí Hoàn Tất Bước

- [ ] Mỗi business goal đã có score 5 chiều.
- [ ] Mỗi goal fail có gợi ý viết lại cụ thể để đạt SMART.
- [ ] Goal thiếu dữ kiện 'Achievable' đã được đánh dấu rõ để user bổ sung sau.

<!-- vbk-wm: 717a6f0475080977 · 5208ba72 -->
