---
name: vibekit-nghien-cuu-ky-thuat
description: "Khảo sát kỹ thuật chuyên sâu để chọn công nghệ, integration pattern, architectural pattern, và phương án implementation cho một sản phẩm hoặc feature cụ thể. Dùng khi cần đánh giá tính khả thi kỹ thuật, so sánh framework/library, hoặc trước khi thiết kế architecture."
category: analysis
module: vbk
version: 1.0.0
trigger_keywords:
  - nghiên cứu kỹ thuật
  - technical research
  - đánh giá công nghệ
  - technology evaluation
  - architecture research
  - integration research
source_inspiration: structural-only
---

# Nghiên Cứu Kỹ Thuật (Technical Research)

## Tổng Quan

Skill này tập trung vào câu hỏi "build cái này như thế nào" – không phải "có nên build" (là `vibekit-tom-tat-san-pham`) hay "thị trường có cần" (là `vibekit-nghien-cuu-thi-truong`).

Đầu ra là báo cáo technical research ~120-180 dòng gồm: technical overview, integration pattern matrix, architectural option comparison, implementation approach đề xuất với risk assessment.

**Nguyên tắc:** mọi đánh giá công nghệ phải có 'when to use / when not'. Tránh đề xuất 'best in class' chung chung – đúng/sai phụ thuộc context.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích pattern bằng analogy đời thường trước khi đào sâu (vd microservice ~ team chuyên môn riêng biệt).

### Đi nhanh (cho người đã rành)

- Có thể thảo luận edge case + non-functional requirement chi tiết (latency, throughput, consistency model).

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Đánh giá các lựa chọn công nghệ và kiến trúc khả thi cho một bài toán cụ thể, đưa ra đề xuất kèm trade-off.

**Khi nào dùng:**

- Phải chọn giữa nhiều framework/library.
- Cần đánh giá tính khả thi kỹ thuật trước khi cam kết deadline.
- Cần so sánh integration option (REST vs GraphQL vs gRPC, …).
- Cần research architectural pattern phù hợp (monolith vs microservice vs serverless).

**Ví dụ đơn giản:**

**Bạn nói:** "Nghiên cứu kỹ thuật cho hệ thống realtime chat 100k user đồng thời"

**Hệ thống sẽ làm:**

1. Phác thảo phạm vi kỹ thuật + non-functional requirement.
2. Khảo sát technical overview của không gian giải pháp.
3. So sánh integration pattern (transport, protocol, message format).
4. Đánh giá architectural pattern + scalability.
5. Research implementation cụ thể (library, infra, ops cost).
6. Tổng hợp đề xuất + risk assessment.

**Bạn nhận được:**

- Báo cáo technical research markdown.
- Bảng so sánh integration pattern + architectural option.
- Đề xuất stack + risk + ops requirement.

**Thuật ngữ quan trọng:**

- **non-functional requirement (NFR):** Yêu cầu phi chức năng: latency, throughput, availability, security, scalability.
- **integration pattern:** Cách 2 hệ thống giao tiếp: REST, GraphQL, gRPC, message queue, event streaming.
- **architectural pattern:** Cấu trúc tổng thể: monolith, microservice, serverless, event-driven, CQRS.
- **trade-off:** Đánh đổi giữa nhiều thuộc tính – chọn 1 thường mất cái khác.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ guided**: Mặc định. Tuần tự 6 stage, dừng xác nhận sau mỗi quyết định kiến trúc.
   - Hỏi xác nhận sau khi xác định NFR.
   - Cảnh báo khi chọn pattern có rủi ro vận hành cao.
   - Định tuyến → `technical-steps/step-01-init.md` với `{mode}=guided`

2. **Chế độ fast** (cờ `--fast`): Cắt bớt phần khảo sát library chi tiết, đi nhanh tới đề xuất.
   - Stage 5 chỉ cần top 1-2 library thay vì 4-5.
   - Định tuyến → `technical-steps/step-01-init.md` với `{mode}=fast`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` để cá nhân hoá hội thoại.
   - Dùng `{communication_language}` cho mọi câu thoại.
   - Dùng `{document_output_language}` cho artifact báo cáo.
   - Dùng `{planning_artifacts}` lưu artifact phân tích.
   - Dùng `{project_knowledge}` lưu technical knowledge dài hạn.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Khởi Tạo & NFR** → `technical-steps/step-01-init.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Khởi Tạo & NFR | Phạm vi kỹ thuật + non-functional requirement. | `technical-steps/step-01-init.md` |
| 2 | Technical Overview | Bản đồ không gian giải pháp + pattern phổ biến. | `technical-steps/step-02-technical-overview.md` |
| 3 | Integration Patterns | So sánh transport + protocol + message contract. | `technical-steps/step-03-integration-patterns.md` |
| 4 | Architectural Patterns | Monolith vs microservice vs serverless + scalability. | `technical-steps/step-04-architectural-patterns.md` |
| 5 | Implementation Research | Library, infra, ops cost cụ thể. | `technical-steps/step-05-implementation-research.md` |
| 6 | Tổng Hợp & Khuyến Nghị | Stack đề xuất + risk + roadmap. | `technical-steps/step-06-research-synthesis.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{planning_artifacts}/tech-research`.
- Báo cáo: `<topic>-<YYYY-MM-DD>.md`
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **NFR mơ hồ ('phải nhanh', 'phải scale')**: Yêu cầu giá trị cụ thể: latency target ms, throughput RPS, concurrency, data size.
- **Đề xuất công nghệ team chưa quen + deadline gấp**: Cảnh báo learning curve. Đề xuất pattern team đã quen + roadmap migrate sau.
- **Cost estimate chênh lệch lớn theo scale**: Đưa 3 mốc: 10x current, 100x, 1000x. Note rõ giả định.
- **Reference architecture công ty quá khác về scale/budget**: Note 'không generalize trực tiếp', extract pattern thay vì copy stack.

## Gợi ý chuyển tiếp

- `vibekit-tao-prd`
- `vibekit-tao-kien-truc`
- `vibekit-nghien-cuu-linh-vuc`
- `vibekit-tom-tat-san-pham`

## Liên Kết Skill (Mesh)

**Ghi ra (artifact tạo ra):**
- `tech-research.md`
- Sau khi tạo, cập nhật `_vibekitvn/project-state.yaml` (artifacts + completed_skills + decisions).

<!-- vbk-wm: 717a6f0475080977 · 8de672e8 -->
