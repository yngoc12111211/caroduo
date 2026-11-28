**Ngôn ngữ giao tiếp:** Sử dụng `{communication_language}` cho mọi nội dung hiển thị.
**Ngôn ngữ tài liệu:** Sử dụng `{document_output_language}` cho artifact xuất ra.

# Giai Đoạn 2: Khám Phá Ngữ Cảnh

**Mục tiêu:** Thu thập tự động và song song dữ kiện từ tài liệu nội bộ và thị trường để xây nền dữ kiện phong phú cho các stage sau.

## Định Hướng Tiếp Cận

Sau khi nắm tổng quan ý tưởng từ Stage 1, khởi chạy đa luồng các subagent để gom ngữ cảnh song song. Mỗi subagent nhận product intent summary để tự lọc mức liên quan.

## Khởi Chạy Subagent

Khởi chạy song song các agent con sau:

1. **artifact-analyzer** (`../agents/artifact-analyzer.md`) – Quét `{planning_artifacts}` và `{project_knowledge}`, đọc kỹ các đường dẫn người dùng đã chỉ định. Trả JSON tổng hợp dữ kiện thu được.
   - Phạm vi: {planning_artifacts}
   - Phạm vi: {project_knowledge}
   - Phạm vi: User-provided paths (nếu có)
2. **web-researcher** (`../agents/web-researcher.md`) – Tìm kiếm bản đồ đối thủ, xu hướng thị trường, user sentiment liên quan tới product intent. Trả JSON theo schema.

### Quy Trình Hạ Cấp Khắc Phục Lỗi

Nếu subagent không khả dụng hoặc thất bại:

- Nếu subagent không khả dụng, đọc 1-2 tài liệu trọng yếu nhất trong ngữ cảnh để tóm lược (không nạp toàn bộ – tránh tràn token).
- Thực thi vài truy vấn web inline trong main thread thay cho web-researcher.
- Tuyệt đối không dừng workflow chỉ vì subagent fail – luôn có fallback.

## Tổng Hợp Dữ Liệu

1. Hợp nhất kết quả từ subagent với dữ liệu Stage 1 mà người dùng đã cung cấp.
2. Phát hiện gap: phần thông số nào còn thiếu để dựng được brief vững.
3. Đánh dấu surprise: dữ kiện nào đi ngược dự đoán hoặc làm phong phú thêm giả thuyết gốc.

## Hành Vi Theo Chế Độ

**Chế độ guided:**

- Hiển thị tóm lược trực quan: 'Đây là dữ kiện tôi đã thu thập được...'
- Highlight thông tin có giá trị bất ngờ.
- Nêu các gap còn thiếu và mời người dùng bổ sung trước khi sang Stage 3.

**Chế độ yolo:**

- Tự nạp toàn bộ kết quả, đi thẳng tới `prompts/draft-and-review.md`.
- Người dùng tinh chỉnh ở stage finalize.

**Chế độ autonomous:**

- Không tương tác. Đi tới `prompts/draft-and-review.md`.
- Mọi gap được ghi vào distillate dưới dạng giả định.

## Chuyển Giai Đoạn

Câu chuyển tiếp gợi ý: "Bạn có thông số gì cần bổ sung không, hay tôi đi tiếp để lấp khoảng trống bằng câu hỏi?"

Tiếp theo → `prompts/guided-elicitation.md`.

Định tuyến phụ:

- Chế độ `yolo` → `prompts/draft-and-review.md`
- Chế độ `autonomous` → `prompts/draft-and-review.md`
- Chế độ `headless` → `prompts/draft-and-review.md`

<!-- vbk-wm: 717a6f0475080977 · b04e82a8 -->
