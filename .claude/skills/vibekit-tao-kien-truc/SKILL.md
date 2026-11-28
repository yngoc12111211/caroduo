---
name: vibekit-tao-kien-truc
description: "Xây dựng tài liệu Kiến trúc Quyết định (Architecture Decision Document) qua chuỗi 9 bước cộng tác: nạp context → starter pattern → quyết định trục → pattern → cấu trúc → validation → đóng tài liệu. Mục tiêu: AI agent triển khai nhất quán, tránh xung đột giữa các quyết định."
category: solutioning
module: vbk
version: 1.0.0
trigger_keywords:
  - tạo kiến trúc
  - architecture
  - kiến trúc kỹ thuật
  - thiết kế giải pháp
  - solution design
source_inspiration: structural-only
---

# Tạo Quyết Định Kiến Trúc

## Tổng Quan

Skill tạo tài liệu kiến trúc chỉ-thêm (append-only) qua từng quyết định. Mỗi quyết định có rationale + alternatives + trade-off, để AI agent sau này hiểu được "vì sao" chứ không chỉ "cái gì".

Đầu ra: `architecture-decision.md` có frontmatter `stepsCompleted` để hỗ trợ resume, và body chứa các section điền dần qua các bước.

**Nguyên tắc:** không bao giờ tự quyết định khi user chưa duyệt. Mỗi quyết định lớn đều có 2-3 lựa chọn với trade-off rõ ràng để user chọn.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải nghĩa thuật ngữ kiến trúc bằng ví dụ/ẩn dụ đời thường ngay lần đầu xuất hiện.
- Mặc định đề xuất 1 pattern phổ biến phù hợp + nói vì sao, thay vì liệt kê hết để người dùng tự chọn.
- Nhắc nguyên tắc: pattern chỉ dùng khi có vấn đề thật, đừng làm phức tạp khi chưa cần.

### Đi nhanh (cho người đã rành)

- Thảo luận trade-off ngay sau khi nêu pattern.
- Có thể đi sâu edge case + non-functional requirement chi tiết.
- Output gọn, ít giải thích căn bản.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Đi từ ý tưởng / PRD đến tài liệu kiến trúc đầy đủ – pattern, công nghệ, cấu trúc thư mục, contract giữa các thành phần.

**Khi nào dùng:**

- Đã có PRD và cần xây kiến trúc trước khi viết code.
- Cần đảm bảo AI agent triển khai nhất quán giữa các story.
- Có nhiều lựa chọn công nghệ và cần chọn có rationale.

**Ví dụ đơn giản:**

**Bạn nói:** "Tạo kiến trúc cho app đặt đồ ăn cho sinh viên (theo PRD đã có)"

**Hệ thống sẽ làm:**

1. Nạp context (PRD + research nếu có).
2. Phát hiện project type + domain complexity từ CSV.
3. Chọn starter pattern (greenfield / brownfield / monolith / microservice / serverless).
4. Quyết định cốt lõi (storage, auth, integration, deployment).
5. Chọn pattern cụ thể (CQRS, repository, hexagonal …).
6. Vẽ cấu trúc thư mục + module.
7. Validation: cross-check PRD + NFR + risk.
8. Đóng tài liệu + đề xuất next.

**Bạn nhận được:**

- Tài liệu `architecture-decision.md` với 7+ section điền dần.
- Sơ đồ ASCII các thành phần chính.
- Bảng so sánh alternatives với trade-off.
- Risk register.

**Thuật ngữ quan trọng:**

- **starter pattern:** Khung kiến trúc khởi đầu phổ biến cho project type này (vd Next.js full-stack, hexagonal Go service, …).
- **architectural decision:** Quyết định cấu trúc lớn ảnh hưởng nhiều phần code (vd auth model, storage choice).
- **trade-off:** Đánh đổi giữa nhiều thuộc tính – chọn 1 thường mất cái khác.
- **cross-cutting concern:** Quan tâm xuyên suốt nhiều thành phần (logging, tracing, auth, error handling).

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ guided**: Mặc định. 9 step tuần tự với xác nhận user mỗi quyết định lớn.
   - Dừng tương tác sau mỗi step.
   - Hỏi 'C' (Continue) trước khi load step kế.
   - Định tuyến → `steps/step-01-init.md` với `{mode}=guided`

2. **Chế độ resume**: Tiếp tục một workflow đã có sẵn (frontmatter `stepsCompleted` chưa đầy đủ).
   - Đọc trạng thái từ artifact.
   - Nhảy tới step kế tiếp dựa trên `stepsCompleted`.
   - Định tuyến → `steps/step-01b-continue.md` với `{mode}=resume`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` để cá nhân hoá hội thoại.
   - Dùng `{communication_language}` cho mọi câu thoại.
   - Dùng `{document_output_language}` cho artifact kiến trúc.
   - Dùng `{planning_artifacts}` lưu artifact + quét PRD đầu vào.
   - Dùng `{project_knowledge}` context dài hạn của dự án.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Khởi tạo & Resume Detection** → `steps/step-01-init.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Khởi tạo & Resume Detection | Phát hiện artifact đã có chưa + nạp config + chuẩn bị template. | `steps/step-01-init.md` |
| 2 | Resume (conditional) | Tiếp tục từ điểm dừng nếu artifact đã có dở dang. | `steps/step-01b-continue.md` |
| 3 | Nạp Context | Đọc PRD + research + project-context + phát hiện project_type + domain_complexity. | `steps/step-02-context.md` |
| 4 | Starter Pattern | Chọn khung kiến trúc khởi đầu (greenfield / brownfield / starter template). | `steps/step-03-starter.md` |
| 5 | Quyết định trục | Auth, storage, integration, deployment, observability. | `steps/step-04-decisions.md` |
| 6 | Pattern cụ thể | Hexagonal, CQRS, event-driven, repository … áp dụng đâu. | `steps/step-05-patterns.md` |
| 7 | Cấu trúc thư mục & module | Layout repo, module boundary, naming convention. | `steps/step-06-structure.md` |
| 8 | Validation | Cross-check PRD + NFR + risk + circular dependencies. | `steps/step-07-validation.md` |
| 9 | Đóng tài liệu | Frontmatter complete + tóm tắt + next step. | `steps/step-08-complete.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{planning_artifacts}`.
- Tài liệu kiến trúc: `architecture-decision.md`
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Project type không match (signal yếu)**: Hỏi user xác nhận type trực tiếp.
- **Domain `redirect` (vd gaming)**: Cảnh báo + gợi ý module/skill phù hợp, không tiếp tục skill này.
- **Validation step-07 phát hiện gap nghiêm trọng**: DỪNG step-08, quay lại step-04/05/06 để sửa quyết định liên quan.
- **User không có PRD**: Đề xuất chạy `vibekit-tao-prd` trước, hoặc cho phép user nhập brief tóm tắt làm PRD tạm.
- **Domain complexity high không có required knowledge**: Đề xuất chạy `vibekit-nghien-cuu-linh-vuc` trước để bù kiến thức nền.

## Gợi ý chuyển tiếp

- `vibekit-phat-trien-story`
- `vibekit-chinh-sua-prd`
- `vibekit-tao-thiet-ke-ux`
- `vibekit-nghien-cuu-ky-thuat`

## Liên Kết Skill (Mesh)

**Đọc vào (artifact cần có trước):**
- `prd.md` (từ `vibekit-tao-prd`) — **bắt buộc**
- Nếu artifact bắt buộc chưa có: đề nghị chạy skill tạo ra nó TRƯỚC, không hỏi lại user dữ liệu đã có.

**Ghi ra (artifact tạo ra):**
- `architecture.md`
- Sau khi tạo, cập nhật `_vibekitvn/project-state.yaml` (artifacts + completed_skills + decisions).

**Gợi ý dùng skill khác (cùng cụm):**
- `@vibekit-dong-nao` — khi: Cần brainstorm phương án kiến trúc khi có nhiều lựa chọn ngang nhau
- **Cách làm (handoff minh bạch)**: KHÔNG tự chạy ngầm skill khác. Khi gặp tình huống trên, NÓI cho user biết và đề nghị họ gõ `@<tên-skill>` để mở skill đó, rồi quay lại tiếp tục. AI chỉ gợi ý, user là người kích hoạt.

<!-- vbk-wm: 717a6f0475080977 · 0333b374 -->
