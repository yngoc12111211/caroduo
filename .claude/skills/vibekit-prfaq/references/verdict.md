**Ngôn ngữ giao tiếp:** Sử dụng `{communication_language}` cho mọi nội dung hiển thị.
**Ngôn ngữ tài liệu:** Sử dụng `{document_output_language}` cho artifact xuất ra.

# Giai Đoạn 5: Verdict & Distillate

**Mục tiêu:** Tổng hợp đánh giá cuối: GO (làm tiếp), REVISE (điều chỉnh), STOP (dừng). Sinh distillate cho `vibekit-tao-prd` nếu GO.

## Bước Hoàn Thiện

1. Đọc lại artifact toàn bộ – press release, customer FAQ, internal FAQ – tìm mâu thuẫn nội tại.
2. Cho điểm trên 5 trục: Customer pull, Differentiation, Feasibility, Unit economics, Team fit. Mỗi trục 1-5.
3. Tính verdict theo rule:
  - Tổng ≥ 18/25 + không trục nào ≤ 2 → **GO**.
  - Tổng 13-17 hoặc có trục = 2 → **REVISE** (kèm hành động cụ thể).
  - Tổng < 13 hoặc có trục = 1 → **STOP** (lưu lý do, đề xuất pivot).
4. Nếu **GO**: sinh distillate `{planning_artifacts}/prfaq-{project_name}-distillate.md` chứa: customer-problem-solution canonical (3 câu), top 5 customer FAQ + answers mạnh, top 5 internal FAQ + answers, top 3 risks + mitigation, unit economics ước lượng. Distillate này là input cho `vibekit-tao-prd`.
5. Nếu **REVISE**: liệt kê 3-5 hành động cụ thể (vd 'phỏng vấn 5 khách hàng tiềm năng về pain Y', 'spike kỹ thuật cho dependency Z', 'research báo cáo TAM cho lĩnh vực W'). Đề xuất quay lại stage liên quan.
6. Nếu **STOP**: ghi rõ lý do từ chối, lưu PRFAQ làm record, đề xuất pivot khả thi nếu có.

## Tiêu Chí Hoàn Tất Giai Đoạn

- Verdict có giải thích rõ trên 5 trục.
- GO: distillate đã được sinh và verify đầy đủ section.
- REVISE: action plan có deadline gợi ý.
- STOP: rationale ghi lại để team không lặp sai lầm.

## Chuyển Giai Đoạn

Câu chuyển tiếp gợi ý: "Verdict đã sẵn. GO → tạo PRD luôn? REVISE → quay lại stage nào? STOP → lưu rationale?"

Tiếp theo → `Kết thúc skill. GO → vibekit-tao-prd. REVISE → vibekit-dong-nao hoặc nghiên cứu. STOP → ghi nhớ rationale.`.

<!-- vbk-wm: 717a6f0475080977 · b78328f0 -->
