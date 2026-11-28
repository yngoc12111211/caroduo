---
name: vibekit-kiem-tra-prd
description: "Đánh giá PRD theo 11 dimension (format detection, parity, density, brief coverage, measurability, traceability, implementation leakage, domain compliance, project-type fit, SMART, holistic quality, completeness) + sinh báo cáo thiếu sót + đề xuất cải thiện. Khác `vibekit-chinh-sua-prd` (sửa); skill này KIỂM (review) không sửa."
category: planning
module: vbk
version: 1.0.0
trigger_keywords:
  - kiểm tra PRD
  - validate PRD
  - PRD review
  - PRD checker
  - validate-prd
source_inspiration: structural-only
---

# Kiểm Tra PRD – PRD Validator

## Tổng Quan

13 stage validation: discovery → format detection → parity check (đối chiếu prd-purpose) → density (chi tiết hợp lý) → brief coverage (cover intent ban đầu) → measurability (AC đo được) → traceability (link feature ↔ goal ↔ AC) → implementation leakage (không leak chi tiết triển khai) → domain compliance (theo domain CSV) → project-type validation (per-type required section) → SMART (mục tiêu) → holistic quality → completeness → report.

Output: PRD validation report markdown với scoresheet + risk + recommendation actionable. Cho điểm `Đạt` / `Cần cải thiện` / `Thiếu` cho mỗi mục.

**Nguyên tắc:** kiểm bảo thủ – nghi → mark 'cần làm rõ'. Recommendation phải SPECIFIC (không 'cải thiện rõ ràng' mà 'thêm KPI cho objective X').

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích từng dimension trước khi kiểm. Tổng hợp dễ hiểu.

### Đi nhanh (cho người đã rành)

- Đi nhanh, focus risk + recommendation.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Quét PRD, đánh giá theo 11 chiều, sinh báo cáo thiếu sót + đề xuất cải thiện.

**Khi nào dùng:**

- Sau khi viết xong PRD, trước khi gửi đội ngũ.
- Nhận phản hồi PRD chưa đủ thông tin.
- Muốn đảm bảo không bỏ sót phần quan trọng.
- Trước khi chạy `vibekit-tao-epics-va-stories`.

**Ví dụ đơn giản:**

**Bạn nói:** "Kiểm tra PRD app ghi chú"

**Hệ thống sẽ làm:**

1. Discovery: tìm PRD file.
2. Format detection: VIBEKIT vs legacy.
3. Đối chiếu 11 dimension.
4. Sinh report với scoresheet.

**Bạn nhận được:**

- Validation report `prd-validation-<date>.md`.
- Scoresheet 11 dimension.
- Risk register theo severity.
- Recommendation actionable cho từng issue.

**Thuật ngữ quan trọng:**

- **parity check:** So với chuẩn `prd-purpose.md` xem PRD đáp ứng chưa.
- **density:** Mức chi tiết hợp lý – không quá ngắn (thiếu) cũng không quá dài (loãng).
- **implementation leakage:** PRD leak chi tiết kỹ thuật không cần thiết (kiến trúc / library / pattern) – đó là job architecture.
- **SMART:** Specific / Measurable / Achievable / Relevant / Time-bound – tiêu chí mục tiêu.
- **traceability:** Mỗi feature link tới goal; mỗi AC link tới feature; goal link tới success criteria.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ full**: Mặc định. 13 stage tuần tự.
   - Tất cả dimension.
   - Định tuyến → `steps-v/step-v-01-discovery.md` với `{mode}=full`

2. **Chế độ quick**: Skip dimension nâng cao (leakage, SMART, holistic) – chỉ kiểm completeness + measurability + traceability.
   - Chỉ chạy stage 1, 2, 5, 6, 13.
   - Định tuyến → `steps-v/step-v-01-discovery.md` với `{mode}=quick`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` thoại.
   - Dùng `{communication_language}` thoại.
   - Dùng `{document_output_language}` report.
   - Dùng `{planning_artifacts}` chứa PRD.
   - Dùng `{implementation_artifacts}` lưu validation report.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Discovery** → `steps-v/step-v-01-discovery.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Discovery | Xác định PRD path + ý định kiểm. | `steps-v/step-v-01-discovery.md` |
| 2 | Format Detection | VIBEKIT vs legacy. | `steps-v/step-v-02-format-detection.md` |
| 3 | Parity Check | Đối chiếu prd-purpose.md. | `steps-v/step-v-02b-parity-check.md` |
| 4 | Density Validation | Chi tiết hợp lý không quá ngắn / dài. | `steps-v/step-v-03-density-validation.md` |
| 5 | Brief Coverage | Cover intent ban đầu (nếu có brief). | `steps-v/step-v-04-brief-coverage-validation.md` |
| 6 | Measurability | AC đo được. | `steps-v/step-v-05-measurability-validation.md` |
| 7 | Traceability | Link feature ↔ goal ↔ AC. | `steps-v/step-v-06-traceability-validation.md` |
| 8 | Implementation Leakage | Không leak chi tiết kỹ thuật. | `steps-v/step-v-07-implementation-leakage-validation.md` |
| 9 | Domain Compliance | Theo domain-complexity.csv. | `steps-v/step-v-08-domain-compliance-validation.md` |
| 10 | Project Type | Theo project-types.csv – required section per type. | `steps-v/step-v-09-project-type-validation.md` |
| 11 | SMART Validation | Mục tiêu SMART. | `steps-v/step-v-10-smart-validation.md` |
| 12 | Holistic Quality | Quality tổng thể: clarity, structure, audience-fit. | `steps-v/step-v-11-holistic-quality-validation.md` |
| 13 | Completeness | Final completeness check. | `steps-v/step-v-12-completeness-validation.md` |
| 14 | Report | Sinh validation report + recommendation + decision. | `steps-v/step-v-13-report-complete.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{implementation_artifacts}/`.
- Report: `prd-validation-<date>.md`
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **PRD path không tồn tại**: Đề xuất `vibekit-tao-prd` để tạo mới.
- **PRD ở format legacy**: Cảnh báo + skip dimension không áp dụng. Đề xuất `vibekit-chinh-sua-prd` convert trước.
- **PRD < 30 dòng**: Cảnh báo critical 'thiếu thông tin' + đề xuất rebuild.
- **Brief không có**: Skip Bước V-4 (Brief Coverage), note 'không applicable'.
- **Domain redirect (gaming)**: DỪNG, gợi ý module phù hợp.
- **Aggregate score < 3.0**: Decision = 'Thiếu', đề xuất `vibekit-tao-prd` rebuild thay vì sửa.

## Gợi ý chuyển tiếp

- `vibekit-chinh-sua-prd`
- `vibekit-tao-prd`
- `vibekit-tao-epics-va-stories`
- `vibekit-kiem-tra-san-sang-trien-khai`

## Liên Kết Skill (Mesh)

**Đọc vào (artifact cần có trước):**
- `prd.md` (từ `vibekit-tao-prd`) — **bắt buộc**
- Nếu artifact bắt buộc chưa có: đề nghị chạy skill tạo ra nó TRƯỚC, không hỏi lại user dữ liệu đã có.

<!-- vbk-wm: 717a6f0475080977 · 3c35bf7c -->
