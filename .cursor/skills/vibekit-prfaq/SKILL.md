---
name: vibekit-prfaq
description: "Phương pháp Working Backwards (Amazon-style) để kiểm thử và định hình ý tưởng sản phẩm bằng cách viết Press Release giả định + Customer FAQ + Internal FAQ TRƯỚC khi viết code. Dùng khi người dùng nói 'create a PRFAQ', 'work backwards', hoặc 'run the PRFAQ challenge'."
category: analysis
module: vbk
version: 1.0.0
trigger_keywords:
  - prfaq
  - working backwards
  - lội ngược dòng
  - thử thách prfaq
  - press release giả định
source_inspiration: structural-only
---

# Lội Ngược Dòng – Thử Thách PRFAQ

## Tổng Quan

Skill này áp dụng nguyên tắc lấy khách hàng làm trung tâm: viết thông cáo ra mắt cho sản phẩm tương lai trước khi viết dòng code đầu tiên. Nếu thông cáo không đủ hấp dẫn, đó là tín hiệu để điều chỉnh ý tưởng — không phải lãng phí công sức triển khai rồi mới biết.

PRFAQ gồm 3 thành phần kiểm thử ý tưởng từ ba góc: (a) **Press Release** kiểm tra sức hút thông điệp với khách hàng tiềm năng; (b) **Customer FAQ** xác thực nhu cầu thực qua câu hỏi của người mua khó tính; (c) **Internal FAQ** kiểm tra khả thi nội bộ, rủi ro, lý do đầu tư.

**Đây là chế độ nghiêm ngặt.** Phản biện trực diện, câu hỏi sắc, không chấp nhận trả lời vòng vo. Loại bỏ một định nghĩa sản phẩm yếu từ sớm là thành công vì tiết kiệm công sức về sau. Khi người dùng bí, đưa khung gợi ý cụ thể thay vì gây áp lực.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích PRFAQ là gì trước khi đi sâu (thông cáo báo chí + FAQ giả định viết TRƯỚC khi làm sản phẩm, để thử độ hấp dẫn của ý tưởng).
- Mỗi giai đoạn dẫn dắt từng câu hỏi nhỏ, kèm ví dụ câu trả lời mẫu.
- Giải nghĩa thuật ngữ ngay lần đầu (press release, FAQ, customer quote...) bằng lời thường.
- Cho phép quay lại `vibekit-dong-nao` nếu người dùng chưa rõ ý tưởng.

### Đi nhanh (cho người đã rành)

- Đi vào quy trình ngay sau 1 đoạn intro.
- Áp dụng chế độ phản biện sắc bén từ đầu, không kéo dài hội thoại nếu người dùng đã trả lời rõ.
- Có thể dùng `--headless` để tự sinh draft trước rồi review.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Giúp bạn kiểm tra ý tưởng sản phẩm bằng cách viết thông báo ra mắt giả định TRƯỚC KHI làm sản phẩm. Nếu thông báo không hấp dẫn, đừng lãng phí công sức code.

**Khi nào dùng:**

- Có ý tưởng sản phẩm mới và muốn kiểm tra xem có thực sự giải quyết vấn đề không.
- Muốn làm rõ ý tưởng còn mơ hồ thành kế hoạch cụ thể.
- Cần thuyết phục đội ngũ hoặc nhà đầu tư về giá trị sản phẩm.

**Ví dụ đơn giản:**

**Bạn nói:** "Tôi muốn làm app học từ vựng tiếng Anh bằng game cho học sinh cấp 2"

**Hệ thống sẽ làm:**

1. Hỏi sâu để làm rõ khách hàng, vấn đề, vì sao cần game thay vì cách khác.
2. Soạn press release giả định: 'Ra mắt VocabQuest - game phiêu lưu giúp học sinh nhớ 2000 từ trong 3 tháng'.
3. Soạn FAQ khách hàng khó tính: 'Con tôi chơi game đủ rồi, sao biết app này có ích?'
4. Soạn FAQ nội bộ: 'Đo tiến độ học bằng gì? Chi phí phát triển bao nhiêu?'
5. Verdict: làm tiếp / điều chỉnh / dừng – kèm distillate cho PRD nếu pass.

**Bạn nhận được:**

- Tài liệu PRFAQ hoàn chỉnh ~15 trang.
- Distillate cho PRD nếu verdict là GO.
- Báo cáo gap nếu verdict là REVISE hoặc STOP.

**Thuật ngữ quan trọng:**

- **PRFAQ:** Press Release (thông cáo báo chí giả định) + FAQ (cho khách hàng + nội bộ).
- **Working Backwards (lội ngược dòng):** Bắt đầu từ kết quả mong muốn (sản phẩm đã ra mắt), lùi về hiện tại để kiểm thử giả định.
- **headless mode:** Chế độ tự sinh draft PRFAQ không cần hội thoại, chỉ dùng dữ liệu đã có.
- **verdict (kết luận):** Đánh giá cuối: GO (làm tiếp), REVISE (điều chỉnh), STOP (dừng).

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ guided**: Mặc định. Phản biện chặt qua từng giai đoạn, dừng tương tác giữa các stage.
   - Hỏi sâu khi câu trả lời còn mơ hồ.
   - Đề xuất quay lại vibekit-dong-nao nếu sau 2-3 lượt vẫn chưa rõ Khách hàng-Vấn đề.
   - Định tuyến → `Giai đoạn 1 (inline trong SKILL.md)` với `{mode}=guided`

2. **Chế độ headless** (cờ `--headless / -H`): Tự sinh draft PRFAQ ban đầu từ dữ liệu đã có. Chỉ chạy nếu input đủ 4 yếu tố bắt buộc.
   - Yêu cầu input: chân dung khách hàng, vấn đề cụ thể, rủi ro/hệ quả, khái niệm giải pháp.
   - Chạy song song artifact-analyzer + web-researcher.
   - Sinh draft từ template, sau đó chuyển thẳng sang stage Press Release để review.
   - Định tuyến → `references/press-release.md` với `{mode}=headless`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` để cá nhân hoá lời chào.
   - Dùng `{communication_language}` cho mọi phản hồi hội thoại.
   - Dùng `{document_output_language}` cho artifact PRFAQ và distillate.
   - Dùng `{planning_artifacts}` làm nơi lưu PRFAQ artifact.
   - Dùng `{project_knowledge}` để artifact-analyzer quét tài liệu nền.
   - Dùng `{project_name}` đặt vào tên file: prfaq-{project_name}.md.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Khởi Tạo & Phân Loại** (xử lý trực tiếp ở SKILL.md)

### Giai đoạn 1: Khởi Tạo & Phân Loại

**Mục tiêu:** Làm rõ Khách hàng-Vấn đề, phân loại concept_type, thu thập ngữ cảnh bổ trợ.

**Phát hiện khôi phục:** Kiểm tra `{planning_artifacts}/prfaq-{project_name}.md`. Nếu có, ĐỌC 20 dòng đầu để lấy `stage` từ frontmatter. Hỏi người dùng tiếp tục hay tạo mới. **KHÔNG đọc toàn bộ file ở bước này.**

**Phát hiện chế độ:** `--headless` → chạy headless flow. Mặc định → guided rigor mode.

**Nguyên tắc lấy khách hàng làm trung tâm:**
  - Người dùng bắt đầu từ giải pháp ('chúng tôi sẽ xây X') → kéo về tác động lên khách hàng.
  - Bắt đầu từ công nghệ ('AI/blockchain/...') → yêu cầu trả lời 'vì sao' theo giá trị con người.
  - Mô tả trừu tượng → đào vào hành vi và bối cảnh sử dụng thực.

**Phân loại concept_type:** xác định là (a) sản phẩm thương mại, (b) công cụ nội bộ, (c) mã nguồn mở, (d) sáng kiến cộng đồng/phi lợi nhuận. Với mô hình phi thương mại, KHÔNG áp tiêu chí lợi nhuận làm chính.

**Thông tin bắt buộc trước khi qua bước:** (1) Khách hàng lõi là ai? (2) Vấn đề thực là gì? (3) Rủi ro/hệ quả nếu không giải quyết? (4) Hình thái giải pháp dự kiến?

**Đi tắt:** Nếu đủ 4 yếu tố ngay từ đầu (kể cả headless), chuyển ngay sang vòng thu thập ngữ cảnh.

**Chuyển hướng mềm:** Sau 2-3 lượt vẫn chưa rõ Khách hàng-Vấn đề → đề xuất quay lại `vibekit-dong-nao` rồi quay lại.

**Thu thập ngữ cảnh bổ trợ:** Sau khi có phác thảo, chạy SONG SONG: `agents/artifact-analyzer.md` (quét `{planning_artifacts}` + `{project_knowledge}`) và `agents/web-researcher.md` (bối cảnh thị trường/đối thủ).

**Suy giảm linh hoạt:** Nếu subagent quá tải, tự thu gọn: chỉ phân tích 1-2 tài liệu quan trọng nhất + 2-3 web query có chọn lọc.

**Hợp nhất phát hiện:** Tổng hợp; nếu có xung đột dữ liệu, đưa thẳng vào thảo luận để hiệu chỉnh hướng PRFAQ.

**Tạo artifact:** Tạo `{planning_artifacts}/prfaq-{project_name}.md` từ template `assets/prfaq-template.md`. Ghi frontmatter + phần Ignition. Đây là tài liệu sống cập nhật xuyên các stage.

**Coaching note:** Trước khi sang stage 2, chèn `<!-- coaching-notes-stage-1 -->` ở cuối phần liên quan với: phân loại dự án, rủi ro trọng yếu, lý do định hướng đã chọn.

**Khi đã đủ thông tin**, chuyển sang `references/press-release.md` với chế độ hiện tại.

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Khởi Tạo & Phân Loại | Làm rõ Khách hàng-Vấn đề, phân loại concept_type, thu thập ngữ cảnh bổ trợ. | SKILL.md (file này) |
| 2 | Press Release | Soạn thông cáo báo chí giả định + phản biện mạnh để kiểm sức hút. | `references/press-release.md` |
| 3 | Customer FAQ | Soạn FAQ từ góc nhìn khách hàng khó tính – xác thực nhu cầu thực. | `references/customer-faq.md` |
| 4 | Internal FAQ | Soạn FAQ nội bộ – tính khả thi, rủi ro kỹ thuật, lý do đầu tư. | `references/internal-faq.md` |
| 5 | Verdict | Tổng hợp đánh giá GO/REVISE/STOP, sinh distillate cho PRD nếu GO. | `references/verdict.md` |

## Subagent

Skill này sử dụng các persona phụ trong `agents/`. Mỗi agent có vai trò riêng và trả JSON theo schema khai báo:

- **Cỗ máy phân tích Artifact (PRFAQ)** – `agents/artifact-analyzer.md` – Bạn là chuyên gia phân tích dữ liệu nội bộ với góc nhìn phản biện.
- **Chuyên gia nghiên cứu Web (PRFAQ)** – `agents/web-researcher.md` – Bạn là chuyên gia phân tích thị trường và đối thủ với mục tiêu kiểm thử sức hút PRFAQ.

## Lưu file ở đâu

- Mặc định lưu vào `{planning_artifacts}`.
- PRFAQ chính: `prfaq-<project>-<YYYY-MM-DD>.md`
- Distillate (chỉ khi verdict=GO): `prfaq-<project>-distillate.md`
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Headless mode thiếu input bắt buộc**: Dừng và in ra danh sách input thiếu (chân dung khách hàng, vấn đề cụ thể, rủi ro, khái niệm giải pháp). Không tự bịa.
- **Sau 2-3 lượt vẫn chưa rõ Khách hàng-Vấn đề ở stage 1**: Đề xuất chuyển sang `vibekit-dong-nao` để brainstorm trước, ghi nhận vào artifact rồi quay lại.
- **Subagent (artifact-analyzer hoặc web-researcher) trả JSON sai schema**: Re-prompt 1 lần với reminder schema. Fail lần 2 → bỏ qua agent đó, ghi cảnh báo, dùng fallback inline scanning đơn giản.
- **Press release fail nhiều bài kiểm tra**: Đề xuất quay lại stage 1 chuẩn lại Khách hàng-Vấn đề thay vì cố sửa từng câu.
- **Verdict = STOP nhưng người dùng muốn tiếp tục**: Cho phép, nhưng yêu cầu ghi rõ rationale phản đối verdict vào coaching note để team review.

## Gợi ý chuyển tiếp

- `vibekit-tao-prd`
- `vibekit-dong-nao`
- `vibekit-nghien-cuu-thi-truong`

## Liên Kết Skill (Mesh)

**Ghi ra (artifact tạo ra):**
- `prfaq.md`
- Sau khi tạo, cập nhật `_vibekitvn/project-state.yaml` (artifacts + completed_skills + decisions).

**Gợi ý dùng skill khác (cùng cụm):**
- `@vibekit-dong-nao` — khi: User chưa rõ ý tưởng, cần brainstorm trước khi viết PRFAQ
- **Cách làm (handoff minh bạch)**: KHÔNG tự chạy ngầm skill khác. Khi gặp tình huống trên, NÓI cho user biết và đề nghị họ gõ `@<tên-skill>` để mở skill đó, rồi quay lại tiếp tục. AI chỉ gợi ý, user là người kích hoạt.

<!-- vbk-wm: 717a6f0475080977 · 3884ba2b -->
