**Ngôn ngữ giao tiếp:** Sử dụng `{communication_language}` cho mọi nội dung hiển thị.
**Ngôn ngữ tài liệu:** Sử dụng `{document_output_language}` cho artifact xuất ra.

# Giai Đoạn 4: Soạn Nháp & Phản Biện

**Mục tiêu:** Tạo bản draft Product Brief đầy đủ cấu trúc rồi gọi reviewer agents song song để phản biện trước khi finalize.

## Cấu Trúc Bản Nháp

1. **Tóm tắt điều hành (Executive Summary)** – 3-5 câu nêu rõ vấn đề, đối tượng, giải pháp, tác động kỳ vọng.
2. **Vấn đề** – mô tả pain point, dẫn chứng từ research/artifact, tác động nếu không giải quyết.
3. **Đối tượng & Persona** – nhóm khách hàng cốt lõi, đặc điểm, hành vi, kênh tiếp cận.
4. **Giải pháp đề xuất** – cách giải quyết vấn đề, không sa đà vào chi tiết kỹ thuật.
5. **Differentiator** – vì sao giải pháp này khác và bền vững.
6. **Success Metric** – chỉ số đo lường thành công, kèm baseline nếu có.
7. **Phạm vi MVP** – tính năng MUST có, tính năng SẼ KHÔNG có ở v1, lộ trình các bước tiếp.
8. **Rủi ro & Giả định** – đánh dấu mỗi mục là *risk* hay *assumption*, kèm phương án giảm thiểu.
9. **Câu hỏi mở** – những điểm cần xác nhận trước khi sang PRD.

## Vòng Phản Biện

Sau khi có bản nháp, gọi song song các reviewer sau và tổng hợp phản hồi:

- `../agents/skeptic-reviewer.md`
- `../agents/opportunity-reviewer.md`

## Tổng Hợp Dữ Liệu

1. Gộp output JSON từ 2 reviewer.
2. Đối chiếu critical_gaps + untapped_value với draft – cập nhật trực tiếp các phần bị tác động.
3. Mâu thuẫn giữa 2 reviewer: ưu tiên Skeptic cho phần rủi ro, Opportunity cho phần định hướng tăng trưởng.
4. Ghi vào distillate: mọi giả định mà reviewer đánh dấu chưa kiểm chứng.

## Tiêu Chí Hoàn Tất Giai Đoạn

- Draft đã phản hồi tất cả critical_gaps.
- Ít nhất 2 untapped_value đã được tích hợp hoặc ghi nhận lý do bỏ qua.
- Mọi vague_area được làm rõ hoặc chuyển thành câu hỏi mở.

## Chuyển Giai Đoạn

Câu chuyển tiếp gợi ý: "Đây là bản draft đã qua phản biện. Bạn xem qua trước khi tôi hoàn thiện và xuất file nhé?"

Tiếp theo → `prompts/finalize.md`.

<!-- vbk-wm: 717a6f0475080977 · d4cdc48e -->
