---
name: vibekit-kiem-tra-san-sang-trien-khai
description: "Đánh giá PRD + UX + kiến trúc + epics đã đủ chi tiết để dev team triển khai mà không phải dừng hỏi lại. Cho điểm theo nhiều chiều + recommendation cụ thể. Dùng khi user yêu cầu 'kiểm tra mức sẵn sàng triển khai'."
category: solutioning
module: vbk
version: 1.0.0
trigger_keywords:
  - kiểm tra sẵn sàng
  - readiness check
  - implementation readiness
  - trước triển khai
  - pre-implementation review
source_inspiration: structural-only
---

# Kiểm Tra Sẵn Sàng Triển Khai (Readiness Check)

## Tổng Quan

Khác `vibekit-kiem-tra-prd` (kiểm 1 PRD), skill này kiểm TỔNG THỂ – PRD + UX + Architecture + Epics. Cho điểm theo readiness dimension + flag risk trước khi sprint bắt đầu.

6 stage: Document Discovery → PRD Analysis → Epic Coverage Validation → UX Alignment → Epic Quality Review → Final Assessment với report.

**Nguyên tắc:** kiểm bảo thủ – nếu nghi thiếu, mark 'cần làm rõ'. Better delay 1 sprint còn hơn dev gặp blocker giữa chừng.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích readiness dimension + tại sao mỗi check quan trọng.

### Đi nhanh (cho người đã rành)

- Đi nhanh, focus risk + recommendation.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Kiểm PRD + UX + Architecture + Epics đã đủ chi tiết để dev team không phải dừng hỏi lại. Cho điểm + recommendation.

**Khi nào dùng:**

- Sau khi tạo PRD + UX + Architecture + Epics, trước khi bắt đầu sprint.
- Cảm giác chưa tự tin có thể dev được mà không phải hỏi lại.
- Cần báo cáo cho stakeholder mức ready của plan.

**Ví dụ đơn giản:**

**Bạn nói:** "Kiểm tra sẵn sàng triển khai cho dự án đặt đồ ăn"

**Hệ thống sẽ làm:**

1. Document discovery: tìm tất cả artifact.
2. PRD analysis: scope + AC + NFR đầy đủ?
3. Epic coverage: epic cover hết PRD req?
4. UX alignment: UX khớp PRD scope?
5. Epic quality: INVEST + dependency rõ?
6. Final assessment: report + recommendation.

**Bạn nhận được:**

- Readiness report với điểm 1-5 cho 5 dimension.
- Risk register + recommendation cụ thể.
- Decision: GO / GO with caveats / NEED FIX trước khi sprint.

**Thuật ngữ quan trọng:**

- **readiness:** Mức độ plan đủ chi tiết để dev không phải dừng hỏi.
- **dimension:** Chiều đánh giá: completeness, clarity, consistency, feasibility, traceability.
- **GO / NEED FIX:** Decision cuối – có nên bắt đầu sprint không.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ full**: Mặc định. Kiểm 4 artifact đầy đủ.
   - 6 stage tuần tự.
   - Định tuyến → `steps/step-01-document-discovery.md` với `{mode}=full`

2. **Chế độ prd_only**: Chỉ kiểm PRD level (UX/Arch/Epics chưa có).
   - Skip stage 3-5, chỉ làm 1+2+6 với scope hẹp.
   - Định tuyến → `steps/step-01-document-discovery.md` với `{mode}=prd_only`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` thoại.
   - Dùng `{communication_language}` thoại.
   - Dùng `{document_output_language}` report.
   - Dùng `{planning_artifacts}` đọc PRD + UX + Architecture + Epics.
   - Dùng `{implementation_artifacts}` lưu readiness report.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Document Discovery** → `steps/step-01-document-discovery.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Document Discovery | Tìm tất cả artifact + verify exist. | `steps/step-01-document-discovery.md` |
| 2 | PRD Analysis | Scope + AC + NFR + completeness. | `steps/step-02-prd-analysis.md` |
| 3 | Epic Coverage Validation | Epic cover hết PRD functional req? | `steps/step-03-epic-coverage-validation.md` |
| 4 | UX Alignment | UX khớp PRD scope + journey? | `steps/step-04-ux-alignment.md` |
| 5 | Epic Quality Review | INVEST + dependency + sprint-fit. | `steps/step-05-epic-quality-review.md` |
| 6 | Final Assessment | Report + risk + decision. | `steps/step-06-final-assessment.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{implementation_artifacts}/`.
- Report: `readiness-report-<date>.md`
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Critical artifact thiếu**: DỪNG, đề xuất skill tạo trước (`vibekit-tao-prd` / `vibekit-tao-kien-truc` / …).
- **Artifact ở status draft**: Cảnh báo + offer tiếp tục với 'cap score 3' do không phải final.
- **Backend-only project**: UX stage → N/A, weight redistribute.
- **Coverage < 60%**: DỪNG, đề xuất rebuild epic hoặc bổ sung PRD.
- **User muốn skip stage**: Cảnh báo + cap aggregate score do thiếu data.

## Gợi ý chuyển tiếp

- `vibekit-tao-story`
- `vibekit-chinh-sua-prd`
- `vibekit-dieu-chinh-huong-di`

## Liên Kết Skill (Mesh)

**Đọc vào (artifact cần có trước):**
- `architecture.md` (từ `vibekit-tao-kien-truc`)
- `prd.md` (từ `vibekit-tao-prd`)
- Nếu artifact bắt buộc chưa có: đề nghị chạy skill tạo ra nó TRƯỚC, không hỏi lại user dữ liệu đã có.

<!-- vbk-wm: 717a6f0475080977 · d08037c3 -->
