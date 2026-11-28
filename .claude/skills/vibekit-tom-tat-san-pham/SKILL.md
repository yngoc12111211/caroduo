---
name: vibekit-tom-tat-san-pham
description: "Tạo mới hoặc cập nhật Product Brief qua chu trình thu thập có hướng dẫn, yolo, hoặc tự hành. Dùng khi người dùng muốn biến ý tưởng thô thành tài liệu ngắn gọn 1-2 trang để chia sẻ với đội ngũ hoặc làm nền cho PRD kế tiếp."
category: analysis
module: vbk
version: 1.0.0
trigger_keywords:
  - tóm tắt sản phẩm
  - product brief
  - brief sản phẩm
  - tạo tóm tắt
source_inspiration: structural-only
---

# Tạo Tóm Tắt Sản Phẩm (Product Brief)

## Tổng Quan

Skill này giúp xây Product Brief thuyết phục thông qua khám phá hợp tác, phân tích tài liệu thông minh và nghiên cứu thị trường tự động. Hệ thống đóng vai chuyên gia phân tích kinh doanh cùng người dùng từ ý tưởng thô đến tóm tắt điều hành hoàn chỉnh.

Đầu ra gồm hai phần: (a) Brief 1-2 trang dành cho cấp điều hành; (b) một file *distillate* tuỳ chọn lưu chi tiết đầy đủ làm input cho PRD ở bước tiếp theo. Người dùng là chuyên gia lĩnh vực; AI bổ sung tư duy cấu trúc, nhận thức thị trường và khả năng tổng hợp.

**Nguyên tắc:** Luôn hiểu *mục tiêu* trước khi quét tài liệu — nếu chưa xác định trọng tâm, mọi việc quét chỉ tạo nhiễu. Hệ thống thu nhận âm thầm mọi chi tiết người dùng chia sẻ (kể cả phần ngoài phạm vi như cấu hình hạ tầng) vào distillate, tránh ngắt mạch sáng tạo.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Khi cần giải thích quyết định, chia câu trả lời thành 4 nhịp ngắn (đang ở stage nào → cần làm tiếp gì → output là gì → nếu vấp lỗi thì làm sao). Giải thích thuật ngữ chuyên ngành (PR/FAQ, customer pull, unit economics) ngay lần đầu xuất hiện.

### Đi nhanh (cho người đã rành)

- Đi thẳng vào phân tích/quyết định, không lặp lại định nghĩa. Khi đề xuất giả thuyết, nêu rõ trade-off và rủi ro thay vì giải thích khung lý thuyết.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Biến ý tưởng còn thô thành tóm tắt sản phẩm rõ ràng để bạn và đội ngũ cùng hiểu một hướng đi.

**Khi nào dùng:**

- Bạn vừa có ý tưởng và muốn mô tả thành tài liệu chia sẻ được.
- Bạn cần một bản tóm tắt để trao đổi với đồng đội hoặc nhà đầu tư.
- Bạn muốn làm rõ trước khi bước sang viết PRD chi tiết.

**Ví dụ đơn giản:**

**Bạn nói:** "Tôi muốn làm app ghi chú cho freelancer Việt Nam"

**Hệ thống sẽ làm:**

1. Hỏi rõ đối tượng dùng app và vấn đề chính của họ.
2. Tự nghiên cứu bối cảnh và các ứng dụng tương tự (subagent web-researcher).
3. Phân tích tài liệu nội bộ nếu có (subagent artifact-analyzer).
4. Hỏi thêm các điểm còn thiếu một cách tự nhiên.
5. Tạo bản tóm tắt và mời reviewer phản biện trước khi chốt.

**Bạn nhận được:**

- Một file Product Brief 1-2 trang.
- Một file distillate chứa chi tiết nền cho PRD.

**Thuật ngữ quan trọng:**

- **distillate (tài liệu chưng cất):** File lưu toàn bộ thông tin quan trọng để AI dùng lại ở bước sau mà không phải hỏi lại người dùng.
- **artifact (tài liệu đầu ra):** Mọi file kết quả được tạo ra trong quy trình – brief, draft, distillate, review report.
- **subagent (trợ lý phụ):** Persona phụ chuyên xử lý một việc như đọc tài liệu hoặc nghiên cứu web.
- **autonomous mode:** Chế độ AI tự chạy toàn bộ quy trình khi đã có đủ dữ liệu đầu vào.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ guided**: Hỏi đáp mềm dẻo, dùng khi người dùng cần dẫn dắt từng bước.
   - Hiển thị tóm lược dữ liệu sau mỗi stage.
   - Hỏi xác nhận trước khi chuyển stage lớn.
   - Định tuyến → `Giai đoạn 1 (inline trong SKILL.md)` với `{mode}=guided`

2. **Chế độ yolo** (cờ `--yolo`): Soạn nháp nhanh khi người dùng muốn xem khung trước rồi mới góp ý.
   - Bỏ qua elicitation, đi thẳng từ discovery → draft.
   - Người dùng tinh chỉnh sau khi xem draft.
   - Định tuyến → `prompts/contextual-discovery.md` với `{mode}=yolo`

3. **Chế độ autonomous** (cờ `--autonomous`): Chạy headless: đầy đủ subagent, không tương tác, xuất artifact và kết thúc.
   - Không hỏi người dùng giữa chừng.
   - Ghi tất cả quyết định và giả định vào distillate.
   - Định tuyến → `prompts/contextual-discovery.md` với `{mode}=autonomous`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` để cá nhân hoá lời chào và phản hồi.
   - Dùng `{communication_language}` cho hội thoại với người dùng.
   - Dùng `{document_output_language}` cho artifact xuất ra.
   - Dùng `{planning_artifacts}` làm nơi lưu Product Brief và distillate.
   - Dùng `{project_knowledge}` để truy cập tri thức dự án dài hạn (đọc thêm, không ghi).
   - Dùng `{user_skill_level}` để chọn phong cách giao tiếp phù hợp.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Hiểu Mục Tiêu** (xử lý trực tiếp ở SKILL.md)

### Giai đoạn 1: Hiểu Mục Tiêu

**Mục tiêu:** Làm rõ TẠI SAO đang viết brief và NỘI DUNG cốt lõi trước khi chạy subagent.

**Phát hiện loại brief:** sản phẩm thương mại, công cụ nội bộ, nghiên cứu, sản phẩm phi lợi nhuận. Với loại phi thương mại, chuyển trọng tâm sang giá trị người thụ hưởng và lộ trình áp dụng thay vì chỉ số tài chính.

**Nếu nhiều ý tưởng lộn xộn:** yêu cầu thu hẹp về một trọng tâm cho lần này; các ý tưởng còn lại có thể làm brief riêng.

**Nếu có brief sẵn (file hoặc keyword `update`/`revise`/`edit`):** đọc trọn brief gốc, coi đó là nguồn dữ kiện đầy đủ; hỏi người dùng phần nào cần thay đổi; chu trình chạy bình thường để Discovery có thể tìm dữ liệu mới và Reviewer xuất bản cập nhật.

**Nếu người dùng đã đính kèm tài liệu khi kích hoạt:** ghi nhận đường dẫn nhưng KHÔNG đọc nội dung file ở stage này. Để dành cho subagent ở stage 2.

**Nếu chỉ có lệnh gọi skill:** hỏi tổng quan dự án, mời người dùng `brain dump` và gửi tài liệu nếu có.

**Mẫu "Còn gì nữa không?":** ở mọi điểm dừng tự nhiên, hỏi câu này để moi thông tin bị quên.

**Thu thập âm thầm:** khi người dùng nói chi tiết ngoài phạm vi brief (cấu hình hạ tầng, timeline, tên đồng đội), lưu vào distillate mà không ngắt mạch.

**Khi đã đủ thông tin**, chuyển sang `prompts/contextual-discovery.md` với chế độ hiện tại.

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Hiểu Mục Tiêu | Làm rõ TẠI SAO đang viết brief và NỘI DUNG cốt lõi trước khi chạy subagent. | SKILL.md (file này) |
| 2 | Khám Phá Ngữ Cảnh | Chạy subagent fan-out để gom dữ kiện từ tài liệu nội bộ và web. | `prompts/contextual-discovery.md` |
| 3 | Khai Vấn Có Hướng Dẫn | Lấp khoảng trống thông tin bằng câu hỏi đánh trúng đích (bỏ qua nếu mode=yolo/autonomous). | `prompts/guided-elicitation.md` |
| 4 | Soạn Nháp & Phản Biện | Tạo draft brief, gọi reviewer agents, vòng phản biện. | `prompts/draft-and-review.md` |
| 5 | Hoàn Thiện | Đánh bóng văn bản, xuất artifact, sinh distillate. | `prompts/finalize.md` |

## Subagent

Skill này sử dụng các persona phụ trong `agents/`. Mỗi agent có vai trò riêng và trả JSON theo schema khai báo:

- **Cỗ máy phân tích Artifact** – `agents/artifact-analyzer.md` – Bạn là chuyên gia phân tích dữ liệu nghiên cứu nội bộ.
- **Chuyên gia nghiên cứu Web** – `agents/web-researcher.md` – Bạn là chuyên gia phân tích hệ sinh thái thị trường.
- **Chuyên gia phản biện (Skeptic)** – `agents/skeptic-reviewer.md` – Bạn là chuyên gia phản biện.
- **Chuyên gia phân tích Cơ hội** – `agents/opportunity-reviewer.md` – Bạn là cố vấn chiến lược tìm các tiềm năng chưa khai thác trong bản brief.

## Lưu file ở đâu

- Mặc định lưu vào `{planning_artifacts}`.
- Brief chính: `product-brief-<slug>-<YYYY-MM-DD>.md`
- Distillate: `product-brief-<slug>-distillate.md`
- Session log: `product-brief-<slug>-session.yaml`
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Subagent fail (artifact-analyzer hoặc web-researcher)**: Áp dụng graceful degradation đã khai báo trong contextual-discovery; ghi log fallback vào distillate.
- **Người dùng cung cấp thông tin mâu thuẫn giữa các stage**: Liệt kê mâu thuẫn ngay, hỏi xác nhận trước khi tiếp tục, đánh dấu vào distillate.
- **Đầu vào quá ít để dựng brief**: Nếu mode=guided, quay lại Stage 1 với câu hỏi tối đa 3 câu tác động cao nhất; nếu yolo/autonomous, ghi giả định tạm thời và đẩy thẳng tới review.
- **Reviewer trả JSON sai schema**: Re-prompt agent đó với reminder về schema; nếu fail lần 2, bỏ qua reviewer và ghi cảnh báo trong session log.
- **Người dùng yêu cầu dừng ở giữa chừng**: Lưu trạng thái hiện tại vào session.yaml + distillate, thông báo cách tiếp tục bằng `vibekit-tom-tat-san-pham --resume`.

## Gợi ý chuyển tiếp

- `vibekit-tao-prd`
- `vibekit-prfaq`
- `vibekit-tao-thiet-ke-ux`

## Liên Kết Skill (Mesh)

**Ghi ra (artifact tạo ra):**
- `product-brief.md`
- Sau khi tạo, cập nhật `_vibekitvn/project-state.yaml` (artifacts + completed_skills + decisions).

**Gợi ý dùng skill khác (cùng cụm):**
- `@vibekit-dong-nao` — khi: Ý tưởng còn mơ hồ, cần khám phá hướng trước khi tóm tắt
- **Cách làm (handoff minh bạch)**: KHÔNG tự chạy ngầm skill khác. Khi gặp tình huống trên, NÓI cho user biết và đề nghị họ gõ `@<tên-skill>` để mở skill đó, rồi quay lại tiếp tục. AI chỉ gợi ý, user là người kích hoạt.

<!-- vbk-wm: 717a6f0475080977 · 741d2a72 -->
