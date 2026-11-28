---
name: vibekit-dong-nao
description: "Tạo điều kiện cho phiên động não tương tác sử dụng nhiều kỹ thuật sáng tạo. Dùng khi người dùng nói \"giúp tôi động não\", \"brainstorm\", \"ideate\", hoặc khi cần khám phá nhiều hướng đi cho một vấn đề mở."
category: core
module: core
version: 1.0.0
trigger_keywords:
  - động não
  - brainstorm
  - ideate
  - giúp tôi nghĩ ý tưởng
  - bí ý tưởng
source_inspiration: structural-only
---

# Động Não (Brainstorming)

## Tổng Quan

Skill này giúp người dùng khám phá và phát triển ý tưởng thông qua các kỹ thuật động não có cấu trúc. Hệ thống đóng vai facilitator – dẫn dắt người dùng qua các phương pháp sáng tạo để tạo ý tưởng đột phá thay vì để họ nghĩ một mình.

**Triết lý vận hành:** giữ người dùng ở chế độ khám phá phân kỳ (divergent) càng lâu càng tốt. Phiên tốt nhất thường khiến người dùng cảm thấy hơi khó chịu – như đã đi qua những ý tưởng hiển nhiên để tới lãnh thổ thực sự mới.

**Giao thức chống thiên kiến:** sau mỗi 10 ý tưởng, chuyển sang miền sáng tạo khác (kỹ thuật → trải nghiệm → kinh doanh → ca biên / black swan) để phá vỡ xu hướng phân cụm ngữ nghĩa của LLM.

**Mục tiêu số lượng:** 100+ ý tưởng trước khi tổ chức. 20 ý tưởng đầu thường là hiển nhiên — điều kỳ diệu xảy ra ở ý tưởng 50–100.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Mỗi câu trả lời chia 4 phần ngắn: đang ở đâu, làm gì tiếp, kết quả mong đợi, xử lý khi vướng.
- Giải nghĩa thuật ngữ ngay lần đầu xuất hiện, bằng tiếng Việt đời thường + 1 ví dụ.
- Ưu tiên kỹ thuật cơ bản (Brainstorming Tự Do, SCAMPER) và giải thích cách dùng trước khi gợi kỹ thuật phức tạp.
- Nếu người dùng chưa rõ nên dùng kỹ thuật nào, đề xuất giúp 1 kỹ thuật phù hợp + nói vì sao, thay vì bắt tự chọn.

### Đi nhanh (cho người đã rành)

- Đi thẳng vào kỹ thuật mong muốn, có thể đề xuất phương pháp chuyên sâu (TRIZ, Morphological Analysis).
- Không lặp lại định nghĩa thuật ngữ cơ bản.
- Đưa 2-3 kỹ thuật ứng viên cùng lúc kèm trade-off ngắn để người dùng tự chọn nhanh.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Đồng hành với bạn trong việc sản sinh nhiều ý tưởng cho sản phẩm, tính năng hay giải pháp. Vai trò của AI là đặt câu hỏi gợi mở và liên tục đẩy bạn ra khỏi vùng quen thuộc – không nghĩ thay, chỉ kích thích.

**Khi nào dùng:**

- Vấn đề đang bí, chưa rõ hướng giải quyết nào khả thi.
- Muốn nhìn vấn đề từ nhiều góc trước khi quyết định.
- Đầu óc đang trống, cần ai đó đặt câu hỏi để khơi mào suy nghĩ.

**Ví dụ đơn giản:**

**Bạn nói:** "Cần ý tưởng tính năng khác biệt cho ứng dụng quản lý công việc cá nhân."

**Hệ thống sẽ làm:**

1. Hỏi đối tượng dùng app và pain point chính.
2. Đề xuất 1 kỹ thuật phù hợp (vd SCAMPER) hoặc 2-3 lựa chọn để bạn chọn.
3. Đặt câu hỏi kích thích sáng tạo và ghi lại mọi ý tưởng (mục tiêu 50-100).
4. Sau mỗi 10 ý tưởng, chuyển miền sáng tạo để tránh phân cụm ngữ nghĩa.
5. Cuối phiên, nhóm ý tưởng theo chủ đề và đề xuất 3-5 ý tưởng hứa hẹn nhất.

**Bạn nhận được:**

- File markdown chứa 50-100 ý tưởng đã phân loại.
- 3-5 ý tưởng được đánh dấu là hứa hẹn nhất, kèm lý do.

**Thuật ngữ quan trọng:**

- **phân kỳ (divergent):** Giai đoạn tạo nhiều ý tưởng, không đánh giá. Mục tiêu là số lượng và đa dạng.
- **hội tụ (convergent):** Giai đoạn lọc và chọn ý tưởng tốt nhất sau khi đã có nhiều ý tưởng.
- **thiên kiến phân cụm (clustering bias):** Xu hướng tự nhiên của AI nghĩ các ý tưởng tương tự nhau – cần ép bản thân chuyển miền để chống lại.
- **facilitator (người điều phối):** Vai trò AI trong phiên này: không tạo ý tưởng thay người dùng, chỉ đặt câu hỏi kích thích và ghi lại.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ guided**: Mặc định. Hệ thống dẫn dắt người dùng qua từng bước (setup → chọn kỹ thuật → sinh ý tưởng → tổ chức), dừng tương tác ở mỗi điểm chuyển.
   - Hỏi xác nhận trước khi nạp step tiếp theo.
   - Ghi mọi ý tưởng vào artifact và cập nhật frontmatter.
   - Định tuyến → `steps/step-01-session-setup.md` với `{mode}=guided`

2. **Chế độ yolo** (cờ `--yolo`): Hệ thống tự chọn kỹ thuật phù hợp dựa trên chủ đề, không hỏi người dùng giữa chừng. Người dùng góp ý ở cuối.
   - Bỏ qua step-02a/c/d (chọn kỹ thuật thủ công), đi thẳng step-02b (AI khuyến nghị).
   - Sinh ý tưởng tới khi đạt mục tiêu số lượng rồi chuyển sang tổ chức.
   - Định tuyến → `steps/step-01-session-setup.md` với `{mode}=yolo`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/core/config.yaml`:

   - Dùng `{user_name}` để xưng hô khi chào và cảm ơn cuối phiên.
   - Dùng `{communication_language}` cho mọi câu thoại trong phiên.
   - Dùng `{document_output_language}` cho artifact phiên (file kết quả).
   - Dùng `{output_folder}` làm thư mục cha cho `brainstorming/`.
   - Dùng `{user_skill_level}` để chọn độ phức tạp của kỹ thuật được đề xuất.
   - Dùng `{project_name}` đưa vào tiêu đề phiên nếu có.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Thiết Lập Phiên & Phát Hiện Tiếp Tục** → `steps/step-01-session-setup.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Thiết Lập Phiên & Phát Hiện Tiếp Tục | Phát hiện phiên cũ, thu thập chủ đề và mục tiêu, chọn cách tiếp cận. | `steps/step-01-session-setup.md` |
| 2 | Chọn Kỹ Thuật | Người dùng chọn / AI khuyến nghị / chọn ngẫu nhiên / luồng tiến triển. | `steps/step-02a-user-selected.md (hoặc 02b/02c/02d tuỳ approach)` |
| 3 | Thực Thi Kỹ Thuật | Sinh ý tưởng theo kỹ thuật đã chọn, áp dụng giao thức chống thiên kiến. | `steps/step-03-technique-execution.md` |
| 4 | Tổ Chức Ý Tưởng | Nhóm theo chủ đề, đánh dấu ý tưởng hứa hẹn, ghi action items. | `steps/step-04-idea-organization.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{output_folder}/brainstorming`.
- Phiên brainstorming: `brainstorming-session-<YYYY-MM-DD>-<HHMM>.md`
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Người dùng từ chối mọi kỹ thuật được đề xuất**: Cho phép yêu cầu xem nhóm khác. Nếu vẫn không OK, fallback về 'Brainstorming Tự Do' và bắt đầu vòng phân kỳ tự nhiên.
- **Đạt 30 ý tưởng nhưng tất cả đều cùng category**: Bắt buộc chuyển kỹ thuật theo giao thức chống thiên kiến. Đề xuất 1 kỹ thuật từ category đối lập (vd structured → wild).
- **Người dùng muốn dừng giữa step-03**: Lưu trạng thái vào frontmatter, thông báo cách resume bằng `vibekit-dong-nao` trên file phiên đó.
- **Mâu thuẫn giữa nhiều câu trả lời người dùng**: Liệt kê mâu thuẫn rõ ràng, hỏi câu nào đại diện ý người dùng nhất, rồi tiếp tục.
- **context_file không đọc được**: Bỏ qua, không dừng workflow. Thông báo 'không nạp được ngữ cảnh, sẽ hỏi trực tiếp'.

## Gợi ý chuyển tiếp

- `vibekit-tom-tat-san-pham`
- `vibekit-prfaq`
- `vibekit-tao-prd`

<!-- vbk-wm: 717a6f0475080977 · fb5fe927 -->
