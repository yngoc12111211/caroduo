---
name: vibekit-chinh-sua-prd
description: "Nâng cấp một PRD đang tồn tại theo cấu trúc chuẩn VIBEKIT: phát hiện format (VIBEKIT vs legacy), chuyển đổi nếu cần, đối chiếu với prd-purpose để tìm điểm cải thiện, áp dụng thay đổi có kiểm soát + ghi changelog. Dùng khi user yêu cầu 'chỉnh PRD này'."
category: planning
module: vbk
version: 1.0.0
trigger_keywords:
  - chỉnh PRD
  - sửa PRD
  - edit PRD
  - cải thiện PRD
  - cập nhật PRD
source_inspiration: structural-only
---

# Chỉnh Sửa PRD

## Tổng Quan

Khác `vibekit-tao-prd` (build từ đầu), skill này SỬA PRD đã có. Có thể thêm tính năng mới, cập nhật yêu cầu kỹ thuật, refine wording, bổ sung AC còn thiếu, hoặc convert PRD legacy sang format chuẩn.

Mọi thay đổi đều có changelog: ngày, người sửa, tóm tắt thay đổi. Không sửa không note.

**Nguyên tắc:** không bao giờ chỉnh sửa khi user chưa rõ ý định. Bước discovery phải đi trước, tránh refactor lan man.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích cấu trúc PRD VIBEKIT trước khi đề xuất sửa. Liệt kê thuật ngữ trước khi dùng.

### Đi nhanh (cho người đã rành)

- Đề xuất batch thay đổi theo từng nhóm (scope, AC, NFR), tốc độ cao.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Đọc PRD đã có, đối chiếu với chuẩn VIBEKIT, đề xuất + áp dụng thay đổi có kiểm soát + ghi changelog.

**Khi nào dùng:**

- PRD đã có nhưng cần thêm tính năng / sửa yêu cầu / refine wording.
- Có PRD theo format cũ (legacy) cần chuyển sang chuẩn VIBEKIT.
- Sau code review hoặc validation report, cần cập nhật PRD.
- Sau khi nhận feedback từ stakeholder, cần đồng bộ PRD.

**Ví dụ đơn giản:**

**Bạn nói:** "Thêm tính năng thanh toán COD vào PRD app đặt đồ ăn"

**Hệ thống sẽ làm:**

1. Phát hiện format PRD (VIBEKIT vs legacy).
2. Nếu legacy: convert sang chuẩn trước khi edit.
3. Review PRD đối chiếu prd-purpose, đề xuất thay đổi.
4. Áp dụng thay đổi có kiểm soát + ghi changelog.
5. Tóm tắt + đề xuất next step (validate, dev story).

**Bạn nhận được:**

- PRD đã update giữ nguyên cấu trúc.
- Changelog rõ ràng (ngày + thay đổi).
- Diff dễ review.

**Thuật ngữ quan trọng:**

- **PRD VIBEKIT:** PRD theo chuẩn VIBEKIT: có frontmatter `stepsCompleted`, các section chuẩn (vision, success criteria, journeys, scope, functional, NFR…).
- **PRD legacy:** PRD format cũ (pre-VIBEKIT) – cấu trúc tự do hoặc theo template khác.
- **validation report:** Báo cáo từ skill validate-create-story – chỉ ra điểm thiếu sót của PRD.
- **scope creep:** Hiện tượng thêm tính năng không kiểm soát, làm mở rộng phạm vi vượt mục tiêu.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ edit_vibekit**: Mặc định – PRD đã ở format VIBEKIT, đi thẳng review + edit.
   - Bỏ qua step-e-01b legacy conversion.
   - Định tuyến → `steps-e/step-e-01-discovery.md` với `{mode}=edit_vibekit`

2. **Chế độ edit_legacy**: PRD ở format legacy – convert trước khi edit.
   - Bắt buộc đi qua step-e-01b chuyển đổi.
   - Verify cấu trúc VIBEKIT đầy đủ trước khi review.
   - Định tuyến → `steps-e/step-e-01-discovery.md` với `{mode}=edit_legacy`

3. **Chế độ validation_driven**: Có validation report kèm theo – ưu tiên xử lý mục đã chỉ ra.
   - Tải report ở step-e-01.
   - Step-e-02 review chỉ tập trung vào điểm validation flag.
   - Định tuyến → `steps-e/step-e-01-discovery.md` với `{mode}=validation_driven`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` để cá nhân hoá hội thoại.
   - Dùng `{communication_language}` cho mọi câu thoại.
   - Dùng `{document_output_language}` cho PRD output.
   - Dùng `{planning_artifacts}` thư mục chứa PRD.
   - Dùng `{project_knowledge}` context dài hạn của dự án.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Discovery & Format Detection** → `steps-e/step-e-01-discovery.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Discovery & Format Detection | Hỏi ý định + phát hiện VIBEKIT/legacy + tải validation report (nếu có). | `steps-e/step-e-01-discovery.md` |
| 2 | Legacy Conversion (conditional) | Chuyển PRD legacy sang chuẩn VIBEKIT trước khi edit. | `steps-e/step-e-01b-legacy-conversion.md` |
| 3 | Review & Improvement Plan | Đối chiếu prd-purpose, đề xuất thay đổi + ưu tiên. | `steps-e/step-e-02-review.md` |
| 4 | Apply Edits | Thực hiện thay đổi + cập nhật changelog. | `steps-e/step-e-03-edit.md` |
| 5 | Complete & Handoff | Tóm tắt + đề xuất next step. | `steps-e/step-e-04-complete.md` |

## Lưu file ở đâu

- Mặc định lưu vào `Theo `prd_path` user cung cấp`.
- PRD đã sửa (đường dẫn user cung cấp).
- Legacy backup (nếu convert).
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Không tìm thấy PRD ở đường dẫn**: Đề xuất `vibekit-tao-prd` để tạo mới hoặc nhập lại đường dẫn.
- **PRD format không xác định được**: Hỏi user xác nhận format. Nếu user không chắc: chọn legacy + chạy conversion.
- **Thay đổi mâu thuẫn với section khác**: Cảnh báo, đề xuất 2 cách giải quyết, để user chọn trước khi tiếp tục.
- **Scope creep > 30% phạm vi cũ**: Cảnh báo + hỏi user có muốn tách thành PRD phụ thay vì merge vào PRD chính.
- **User chưa duyệt plan**: DỪNG ở step-e-02, KHÔNG sang step-e-03.
- **Validation report bị thiếu các finding**: Note 'report cũ – có thể bỏ sót', đề xuất chạy lại validation sau khi edit.

## Gợi ý chuyển tiếp

- `vibekit-tao-kien-truc`
- `vibekit-phat-trien-story`
- `vibekit-tao-prd`

## Liên Kết Skill (Mesh)

**Đọc vào (artifact cần có trước):**
- `prd.md` (từ `vibekit-tao-prd`) — **bắt buộc**
- Nếu artifact bắt buộc chưa có: đề nghị chạy skill tạo ra nó TRƯỚC, không hỏi lại user dữ liệu đã có.

**Ghi ra (artifact tạo ra):**
- `prd.md`
- Sau khi tạo, cập nhật `_vibekitvn/project-state.yaml` (artifacts + completed_skills + decisions).

<!-- vbk-wm: 717a6f0475080977 · 01a2912a -->
