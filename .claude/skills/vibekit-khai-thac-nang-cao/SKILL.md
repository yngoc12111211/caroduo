---
name: vibekit-khai-thac-nang-cao
description: "Thúc đẩy LLM xem xét lại, tinh chỉnh, cải thiện đầu ra gần nhất theo nhiều phương pháp phân tích sâu (Socratic, First Principles, Pre-mortem, Red Team, Tree of Thoughts, …). Skill được gọi gián tiếp từ các skill khác hoặc trực tiếp khi user yêu cầu phản biện sâu hơn."
category: core
module: core
version: 1.0.0
trigger_keywords:
  - khai thác nâng cao
  - elicitation
  - phản biện sâu
  - critique
  - socratic
  - first principles
  - pre-mortem
  - red team
  - refine output
source_inspiration: structural-only
---

# Khai Thác Nâng Cao – Elicitation Methods

## Tổng Quan

Skill nạp `methods.csv` (50 phương pháp), đề xuất 5 cái phù hợp ngữ cảnh nhất, để user chọn 1 (hoặc reshuffle). Mỗi lần áp dụng xong loop lại để có thể chọn thêm phương pháp khác trên kết quả đã nâng cấp.

Mặc định gọi gián tiếp: skill khác (vd `vibekit-tao-prd`) đưa section hiện tại vào, áp phương pháp khai thác lặp, trả lại bản đã nâng cấp khi user chọn 'x'.

**Nguyên tắc:** chỉ áp thay đổi khi user trả lời 'y'. Nếu 'n' bỏ qua, nếu 'other' theo chỉ dẫn user. Mỗi lần áp xây trên cải tiến trước.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích từng phương pháp (1-3 câu) trước khi áp.

### Đi nhanh (cho người đã rành)

- Đi nhanh, có thể chuỗi nhiều phương pháp một lượt.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Đặt câu hỏi sâu theo nhiều phương pháp khác nhau để cải thiện tài liệu vừa tạo. Như có nhiều chuyên gia review công việc của bạn.

**Khi nào dùng:**

- Vừa viết xong tài liệu quan trọng (PRD, kiến trúc, kế hoạch) muốn kiểm tra kỹ.
- Cảm giác tài liệu còn thiếu sót nhưng không biết thiếu chỗ nào.
- Muốn nhìn vấn đề từ nhiều góc trước khi quyết định.

**Ví dụ đơn giản:**

**Bạn nói:** "Cải thiện PRD vừa viết bằng phương pháp Socratic"

**Hệ thống sẽ làm:**

1. Skill nạp methods.csv (~50 phương pháp).
2. Đề xuất 5 phương pháp phù hợp nhất với context.
3. User chọn 1 (hoặc 'r' reshuffle / 'a' xem all / 'x' kết thúc).
4. Áp phương pháp lên section hiện tại.
5. Hiển thị thay đổi → user duyệt 'y' / 'n' / khác.
6. Loop lại menu để áp tiếp hoặc 'x' kết thúc.

**Bạn nhận được:**

- Section đã nâng cấp với nhiều góc nhìn.
- Phát hiện lỗ hổng logic trước khi triển khai.
- Tài liệu cuối thay thế bản gốc.

**Thuật ngữ quan trọng:**

- **elicitation:** Kỹ thuật đặt câu hỏi để khai thác thông tin sâu hơn.
- **method:** Cách tiếp cận phân tích cụ thể (Socratic, Pre-mortem, …).
- **reshuffle:** Đổi 5 phương pháp khác để xem có cái phù hợp hơn không.
- **registry:** File CSV chứa tất cả phương pháp có sẵn (`methods.csv`).

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ indirect**: Mặc định khi gọi từ skill khác – nhận section content + return upgraded version.
   - Nhận `current_section_content` từ caller.
   - Áp phương pháp lặp đến khi user chọn 'x'.
   - Trả lại upgraded content cho caller.
   - Định tuyến → `steps/step-01-load-registry.md` với `{mode}=indirect`

2. **Chế độ direct**: User gọi trực tiếp – tự xác định section/document đang muốn cải thiện.
   - Hỏi user chỉ định tài liệu / section.
   - Loop tương tự.
   - Định tuyến → `steps/step-01-load-registry.md` với `{mode}=direct`

3. **Chế độ party**: Party mode: agent từ `agent-manifest.csv` cùng tham gia khi áp method có persona.
   - Nạp danh sách party member.
   - Khi method liên quan persona, đại diện cho từng member.
   - Định tuyến → `steps/step-01-load-registry.md` với `{mode}=party`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/core/config.yaml`:

   - Dùng `{user_name}` để cá nhân hoá hội thoại.
   - Dùng `{communication_language}` cho mọi câu thoại.
   - Dùng `{document_output_language}` cho phần upgraded content.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Nạp Registry & Phân Tích Ngữ Cảnh** → `steps/step-01-load-registry.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Nạp Registry & Phân Tích Ngữ Cảnh | Đọc methods.csv + agent-manifest, phân tích context để chọn 5 phương pháp. | `steps/step-01-load-registry.md` |
| 2 | Trình Bày Lựa Chọn & Xử Lý Phản Hồi | Menu 1-5/r/a/x; áp phương pháp; hỏi user duyệt; loop. | `steps/step-02-present-and-process.md` |
| 3 | Hướng Dẫn Thực Thi | Quy tắc áp phương pháp, persona, lặp, bảo toàn nội dung. | `steps/step-03-execution-rules.md` |

## Lưu file ở đâu

- Mặc định lưu vào `in-memory hoặc tài liệu user chỉ định`.
- Upgraded section content (return value).
- Applied methods log (audit trail).
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Methods.csv không tồn tại**: DỪNG: 'Registry không tìm thấy. Vui lòng cài đặt lại module core.'
- **User không phản hồi sau menu**: DỪNG chờ – KHÔNG tự áp method ngẫu nhiên.
- **Method được chọn không phù hợp content**: Áp best-effort, note rõ giới hạn của method với context này.
- **Party mode active nhưng agent-manifest rỗng**: Fallback sang generic role names, cảnh báo user.
- **User reshuffle nhiều lần (>5)**: Đề xuất 'a' (list all) hoặc 'x' (proceed) – có thể content đã đủ tốt.

<!-- vbk-wm: 717a6f0475080977 · 92779488 -->
