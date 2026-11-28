**Ngôn ngữ giao tiếp:** Sử dụng `{communication_language}` cho mọi nội dung hiển thị.
**Ngôn ngữ tài liệu:** Sử dụng `{document_output_language}` cho artifact xuất ra.

# Giai Đoạn 5: Hoàn Thiện

**Mục tiêu:** Đánh bóng văn bản, xuất artifact theo `{document_output_language}`, sinh distillate và đề xuất bước tiếp cụ thể cho phase sau.

## Định Hướng Tiếp Cận

Đây là stage cuối – chỉ làm khi 4 stage trước đã hoàn tất + bản nháp đã qua phản biện.

Không thêm nội dung mới ở stage này; chỉ chuốt lại văn bản và xuất file.

Tách rõ 3 artifact đầu ra: brief chính (cho người đọc), distillate (cho phase sau), session log (cho audit).

## Bước Hoàn Thiện

1. Rà soát thuật ngữ thống nhất xuyên brief – cùng một khái niệm chỉ dùng 1 cách gọi.
2. Cắt câu thừa, gộp đoạn lặp ý, ưu tiên động từ hành động ở câu đầu mỗi đoạn.
3. Đảm bảo Executive Summary đứng độc lập – đọc xong 1 trang đầu là hiểu sản phẩm là gì, ai dùng, vì sao đáng làm.
4. Định dạng artifact: Markdown chuẩn, có TOC nếu document > 2 trang, heading hierarchy đồng nhất H1→H2→H3.
5. Đặt tên file brief: `{planning_artifacts}/product-brief-{slug}-{YYYY-MM-DD}.md`.
6. Tạo distillate `{planning_artifacts}/product-brief-{slug}-distillate.md` chứa: dữ kiện gốc người dùng cung cấp, output JSON từ 4 subagent/reviewer, các giả định chưa kiểm chứng, các chi tiết ngoài phạm vi đã thu thập âm thầm để các phase sau dùng tiếp.
7. Ghi log session: `{planning_artifacts}/product-brief-{slug}-session.yaml` với mode, stages_completed, agents_used, timestamps – phục vụ audit và debug khi cần.

## Hành Vi Theo Chế Độ

**Chế độ interactive:**

- Trình bày cho user 3 file vừa lưu + 1 dòng tóm tắt mỗi file.
- Hỏi user: 'Có muốn xem trước phần nào trước khi sang PRD không?'

**Chế độ headless:**

- Skip phần hỏi user; trả structured response với { brief_path, distillate_path, session_path }.

## Tiêu Chí Hoàn Tất Giai Đoạn

- File brief tồn tại, parse Markdown OK, không còn placeholder `{{...}}` sót.
- Distillate tồn tại và có link ngược tới brief để truy vết.
- Session log tồn tại và YAML parse được không lỗi.
- Đã thông báo người dùng đường dẫn 3 file (interactive) hoặc trả structured response (headless).

## Chuyển Giai Đoạn

Câu chuyển tiếp gợi ý: "Brief và distillate đã được lưu. Bạn muốn chuyển sang tạo PRD chi tiết qua `vibekit-tao-prd`, viết PR/FAQ verdict qua `vibekit-prfaq`, hay rà soát lại brief?"

Tiếp theo → `kết thúc skill; gợi ý chuyển sang `vibekit-tao-prd` (PRD chi tiết) hoặc `vibekit-prfaq` (verdict press release) tuỳ giai đoạn của user`.

Định tuyến phụ:

- Chế độ `headless` → `skill caller (đã trả response, không cần user input)`

<!-- vbk-wm: 717a6f0475080977 · dc108b1b -->
