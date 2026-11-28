---
name: vibekit-tao-prd
description: "Xây dựng PRD đầy đủ từ ý tưởng ban đầu qua 13 bước cộng tác – discovery, vision, executive summary, success criteria, journeys, domain, innovation, project type, scoping, functional requirements, non-functional requirements, polish, complete. Đầu ra theo chuẩn VIBEKIT, dùng được ngay với các skill downstream (`vibekit-tao-kien-truc`, `vibekit-phat-trien-story`)."
category: planning
module: vbk
version: 1.0.0
trigger_keywords:
  - tạo PRD
  - tài liệu yêu cầu sản phẩm
  - PRD mới
  - product requirement
source_inspiration: structural-only
---

# Tạo PRD (Tài Liệu Yêu Cầu Sản Phẩm)

## Tổng Quan

Skill xây PRD chỉ-thêm (append-only) qua từng giai đoạn. Mỗi quyết định được user xác nhận trước khi chuyển bước. Workflow hỗ trợ resume nếu artifact đã có frontmatter dở dang.

Dữ liệu hỗ trợ: `data/project-types.csv` (10 type với key questions + section bắt buộc) và `data/domain-complexity.csv` (15 domain với complexity + concern + required knowledge). `data/prd-purpose.md` là chuẩn đánh giá chất lượng PRD.

**Nguyên tắc:** không tạo nội dung khi user chưa cung cấp đủ input. Mỗi giai đoạn có 'pause point' đợi user duyệt trước khi tiếp tục.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Khi gặp thuật ngữ lần đầu (vision, persona, AC, NFR, scope...), giải nghĩa ngay trong ngoặc bằng tiếng Việt đời thường + 1 ví dụ ngắn. Không bắt người dùng tự tra thuật ngữ.
- Trước mỗi section, nói "phần này để làm gì" trước khi hỏi "điền gì".
- Mỗi lần chỉ hỏi 1 câu, kèm 1 ví dụ câu trả lời mẫu để người dùng bắt chước.
- Không dùng viết tắt trần (AC, NFR, JTBD, OKR) mà chưa bung nghĩa.
- Với lựa chọn kỹ thuật (project type, NFR), đề xuất 1 phương án mặc định hợp lý + giải thích vì sao, thay vì liệt kê hết để người dùng tự chọn.

### Đi nhanh (cho người đã rành)

- Bỏ qua giải thích thuật ngữ cơ bản, đi thẳng vào discovery + vision.
- Có thể hỏi gộp nhiều ý trong 1 lượt.
- Mở đầy đủ tùy chọn nâng cao (JTBD, OKR, NFR chi tiết) để người dùng tự quyết.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Biến ý tưởng / brief thành PRD có cấu trúc rõ ràng: vision, persona, success criteria, scope, functional, NFR.

**Khi nào dùng:**

- Có ý tưởng mới và cần biến thành kế hoạch triển khai.
- Cần tài liệu thống nhất trước khi giao việc cho dev team.
- Cần mô tả phạm vi để tránh làm sai/thiếu.

**Ví dụ đơn giản:**

**Bạn nói:** "Tôi muốn làm app đặt đồ ăn cho sinh viên"

**Hệ thống sẽ làm:**

1. Discovery: tách ý tưởng thành persona, nhu cầu, mục tiêu.
2. Vision + executive summary: định hình hướng đi.
3. Success criteria: KPI/OKR đo được.
4. User journeys cho luồng quan trọng.
5. Domain analysis + innovation signal.
6. Project type detection (web/mobile/saas/…).
7. Scoping: in/out of scope rõ ràng.
8. Functional + NFR + polish.

**Bạn nhận được:**

- PRD ~150-300 dòng theo cấu trúc VIBEKIT.
- Persona có data hỗ trợ.
- Success criteria đo được.
- AC rõ ràng cho từng tính năng.
- Risk + assumption + dependency.

**Thuật ngữ quan trọng:**

- **PRD:** Product Requirement Document – tài liệu mô tả sản phẩm cần xây.
- **vision:** Tuyên bố 1-2 câu về vì sao sản phẩm tồn tại + future state mong muốn.
- **persona:** Hồ sơ user mẫu: demographic + psychographic + use case.
- **AC (acceptance criteria):** Điều kiện đo được để xác nhận tính năng đạt yêu cầu.
- **NFR (non-functional requirement):** Yêu cầu phi chức năng: performance, security, accessibility, scalability.
- **scope:** Phạm vi tính năng – cái gì làm trong phiên bản này, cái gì không làm.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ guided**: Mặc định. 13 step tuần tự với xác nhận user mỗi quyết định lớn.
   - Dừng tương tác sau mỗi step lớn.
   - Hỏi 'C' (Continue) trước khi load step kế.
   - Định tuyến → `steps-c/step-01-init.md` với `{mode}=guided`

2. **Chế độ resume**: Tiếp tục workflow đã có sẵn.
   - Đọc `stepsCompleted` từ artifact, nhảy đến step kế.
   - Định tuyến → `steps-c/step-01b-continue.md` với `{mode}=resume`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` để cá nhân hoá hội thoại.
   - Dùng `{communication_language}` cho mọi câu thoại.
   - Dùng `{document_output_language}` cho artifact PRD.
   - Dùng `{planning_artifacts}` lưu artifact + quét brief/research.
   - Dùng `{project_knowledge}` context dài hạn.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Init** → `steps-c/step-01-init.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Init | Phát hiện artifact, khám phá tài liệu đầu vào. | `steps-c/step-01-init.md` |
| 2 | Resume (conditional) | Nạp lại trạng thái nếu dở dang. | `steps-c/step-01b-continue.md` |
| 3 | Discovery | Khám phá ý tưởng, tách persona + nhu cầu + mục tiêu. | `steps-c/step-02-discovery.md` |
| 4 | Vision | Tuyên bố tầm nhìn + future state. | `steps-c/step-02b-vision.md` |
| 5 | Executive Summary | Tóm tắt 2-3 đoạn cho stakeholder bận. | `steps-c/step-02c-executive-summary.md` |
| 6 | Success Criteria | KPI/OKR đo được. | `steps-c/step-03-success.md` |
| 7 | User Journeys | 3-5 journey chính. | `steps-c/step-04-journeys.md` |
| 8 | Domain Analysis | Phát hiện complexity + concern + required knowledge. | `steps-c/step-05-domain.md` |
| 9 | Innovation Signal | Điểm sáng tạo / disrupt khả thi. | `steps-c/step-06-innovation.md` |
| 10 | Project Type | Phát hiện type + key questions + required sections. | `steps-c/step-07-project-type.md` |
| 11 | Scoping | In/out of scope rõ ràng + assumption. | `steps-c/step-08-scoping.md` |
| 12 | Functional Requirements | Tính năng + AC + ưu tiên. | `steps-c/step-09-functional.md` |
| 13 | Non-Functional Requirements | Performance, security, accessibility, scalability. | `steps-c/step-10-nonfunctional.md` |
| 14 | Polish | Refine wording, đồng bộ cross-section, validate. | `steps-c/step-11-polish.md` |
| 15 | Complete | Đóng artifact + tóm tắt + next. | `steps-c/step-12-complete.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{planning_artifacts}`.
- PRD: `prd.md`
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Brief quá ngắn (< 3 câu)**: Hỏi thêm: ai dùng, vấn đề gì, lý do nào quan trọng – tối thiểu 3 phản hồi trước khi tiếp tục.
- **Project type không match (signal yếu)**: Hỏi user xác nhận type trực tiếp + có thể chọn 'general' nếu chưa chắc.
- **Domain `redirect` (vd gaming)**: DỪNG, gợi ý module/skill phù hợp.
- **Domain complexity high + chưa có research**: Đề xuất pause + chạy `vibekit-nghien-cuu-linh-vuc` trước khi tiếp tục bước domain analysis.
- **Cross-section sync ở step-11 phát hiện gap nghiêm trọng**: DỪNG, quay lại step bị gap (vd step-09) để bổ sung trước khi đóng.
- **PRD purpose checklist fail trên ≥ 3 tiêu chí cốt lõi**: DỪNG, yêu cầu polish thêm trước khi sang step-12.
- **User skip step lớn (vd success criteria)**: Cảnh báo + ghi nhận skip vào frontmatter, vẫn cho tiếp nhưng note artifact incomplete.

## Gợi ý chuyển tiếp

- `vibekit-tao-kien-truc`
- `vibekit-tao-thiet-ke-ux`
- `vibekit-chinh-sua-prd`
- `vibekit-nghien-cuu-linh-vuc`
- `vibekit-prfaq`

## Liên Kết Skill (Mesh)

**Đọc vào (artifact cần có trước):**
- `prfaq.md` (từ `vibekit-prfaq`)
- Nếu artifact bắt buộc chưa có: đề nghị chạy skill tạo ra nó TRƯỚC, không hỏi lại user dữ liệu đã có.

**Ghi ra (artifact tạo ra):**
- `prd.md`
- Sau khi tạo, cập nhật `_vibekitvn/project-state.yaml` (artifacts + completed_skills + decisions).

**Gợi ý dùng skill khác (cùng cụm):**
- `@vibekit-dong-nao` — khi: User chưa rõ ý tưởng/tính năng ở bước discovery hoặc vision
- **Cách làm (handoff minh bạch)**: KHÔNG tự chạy ngầm skill khác. Khi gặp tình huống trên, NÓI cho user biết và đề nghị họ gõ `@<tên-skill>` để mở skill đó, rồi quay lại tiếp tục. AI chỉ gợi ý, user là người kích hoạt.

<!-- vbk-wm: 717a6f0475080977 · 1c700da9 -->
