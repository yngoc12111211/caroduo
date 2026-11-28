**Ngôn ngữ giao tiếp:** Sử dụng `{communication_language}` cho mọi nội dung hiển thị.
**Ngôn ngữ tài liệu:** Sử dụng `{document_output_language}` cho artifact xuất ra.

# Giai Đoạn 2: Press Release Giả Định

**Mục tiêu:** Soạn thông cáo báo chí giả định cho ngày sản phẩm ra mắt và phản biện mạnh để kiểm sức hút. Nếu thông cáo không khiến khách hàng tiềm năng muốn click 'tìm hiểu thêm', đó là tín hiệu để điều chỉnh.

## Định Hướng Tiếp Cận

Press release giả định viết như đã ra mắt: dòng tiêu đề hấp dẫn, đoạn dẫn nhập 2 câu nêu rõ Khách hàng-Vấn đề-Giải pháp-Tác động, quote từ khách hàng đại diện và lãnh đạo.

Sau khi có draft, áp dụng 5 bài kiểm tra phản biện: (1) Headline test – có khiến muốn đọc tiếp? (2) Specificity test – có nêu KH cụ thể, vấn đề cụ thể, lợi ích đo được? (3) Differentiation test – nêu rõ vì sao khác đối thủ? (4) Believability test – con số/lời quote có đáng tin? (5) Customer voice test – đoạn quote có giống thật?

## Cấu Trúc Bản Nháp

1. **Headline:** 1 dòng < 12 từ – hứa lợi ích, không khẩu hiệu chung.
2. **Subheadline:** 1 dòng – làm rõ ai dùng và đạt gì cụ thể.
3. **Lead paragraph:** 2-3 câu – Ai, Cái gì, Khi nào, Ở đâu, Vì sao.
4. **Problem-solution paragraph:** mô tả pain point + cách sản phẩm giải quyết.
5. **Customer quote:** lời từ khách hàng đại diện – cụ thể, không chung chung.
6. **Leadership quote:** lý do team xây sản phẩm – tầm nhìn nhưng có cơ sở.
7. **Availability:** giá, kênh, ngày ra mắt giả định.
8. **About company:** 2-3 câu – tránh quá hoa mỹ.

## Vòng Phản Biện

Sau khi có bản nháp, gọi song song các reviewer sau và tổng hợp phản hồi:

- `../agents/press-release-critic (nội bộ – không cần file riêng): áp 5 bài kiểm tra phản biện ở trên với mức độ nghiêm khắc..md`

## Tổng Hợp Dữ Liệu

1. Sau review, tổng hợp các điểm chưa pass thành todo list cụ thể.
2. Người dùng quyết: sửa từng phần, viết lại từ đầu, hoặc nếu nhiều phần fail nghiêm trọng → đề xuất quay về stage 1 chuẩn lại Khách hàng-Vấn đề.

## Hành Vi Theo Chế Độ

**Chế độ headless:**

- Bỏ qua phản biện 5 bài kiểm tra – chỉ sinh draft thẳng.
- Ghi todo list các phần cần review vào coaching note.

## Tiêu Chí Hoàn Tất Giai Đoạn

- Press release đã pass cả 5 bài kiểm tra (hoặc người dùng cố tình bỏ qua với coaching note).
- Đã ghi vào artifact `{planning_artifacts}/prfaq-{project_name}.md` ở section `## Press Release`.

## Chuyển Giai Đoạn

Câu chuyển tiếp gợi ý: "Press release đã đứng vững. Sang Customer FAQ để xác thực nhu cầu từ góc nhìn người mua khó tính chưa?"

Tiếp theo → `references/customer-faq.md`.

<!-- vbk-wm: 717a6f0475080977 · 999c7030 -->
