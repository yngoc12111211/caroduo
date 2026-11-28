**Ngôn ngữ giao tiếp:** Sử dụng `{communication_language}` cho mọi nội dung hiển thị.
**Ngôn ngữ tài liệu:** Sử dụng `{document_output_language}` cho artifact xuất ra.

# Giai Đoạn 4: Internal FAQ

**Mục tiêu:** Soạn FAQ từ góc nhìn nội bộ (engineering, product, ops, finance, legal) – kiểm tra tính khả thi, chi phí, rủi ro, lý do đầu tư. Đây là FAQ mà CEO hoặc đầu tư sẽ hỏi trước khi duyệt budget.

## Danh Mục Chủ Đề (Mental Checklist)

### Engineering & Tech

- Stack chính là gì, vì sao chọn? Có dependency rủi ro nào không?
- Scaling: 100 user → 100k user → 10M user, kiến trúc thay đổi thế nào?
- Ai trong team đã build thứ tương tự? Nếu chưa, học cost bao nhiêu?

### Product & UX

- MVP gọn nhất là gì? Tính năng nào CHẮC CHẮN không có ở v1?
- Định nghĩa 'thành công' của MVP đo bằng chỉ số nào, baseline ở đâu?
- Onboarding: lần đầu user mất bao lâu để hiểu giá trị?

### Operations & Cost

- Chi phí hạ tầng ở 1k/10k/100k user là bao nhiêu?
- Customer support model: chat/email/community/AI?
- Compliance (GDPR, COPPA, accessibility) — ai chịu trách nhiệm?

### Finance & Strategy

- Unit economics: CAC, LTV, payback period dự kiến?
- Vì sao team này, lợi thế bất công là gì?
- Plan B nếu sau 6 tháng growth không đạt — pivot hay đóng?

### Risk & Edge

- Rủi ro lớn nhất là gì (technical/market/team/legal)?
- Nếu đối thủ lớn (Google/Amazon) làm tính năng tương tự, sao đứng vững?
- Có dependency vào API bên thứ ba có thể bị thay đổi/đóng không?

## Tổng Hợp Dữ Liệu

1. Với mỗi câu hỏi, ghi 'có câu trả lời tự tin' (T) hoặc 'cần research thêm' (R).
2. Nếu > 30% câu hỏi là R → coaching note đề xuất delay PRFAQ verdict cho đến khi research xong.
3. Tách rủi ro thành ma trận: probability × impact, đẩy top 3 risk lên đầu.

## Tiêu Chí Hoàn Tất Giai Đoạn

- ≥ 12 câu hỏi từ ≥ 4 nhóm chủ đề.
- Top 3 risks đã có mitigation đề xuất.
- Unit economics có ít nhất ước lượng range.
- Đã ghi vào artifact section `## Internal FAQ`.

## Chuyển Giai Đoạn

Câu chuyển tiếp gợi ý: "Internal FAQ đã đủ. Sang Verdict tổng hợp đánh giá GO/REVISE/STOP?"

Tiếp theo → `references/verdict.md`.

<!-- vbk-wm: 717a6f0475080977 · 0e772e44 -->
