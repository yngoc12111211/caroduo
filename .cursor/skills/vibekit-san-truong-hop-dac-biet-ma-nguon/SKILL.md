---
name: vibekit-san-truong-hop-dac-biet-ma-nguon
description: "Đọc diff + project context để tìm boundary condition, race condition, input validation gap. 6 category edge case."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - edge case
  - san truong hop dac biet
  - boundary condition
  - race condition
  - trường hợp đặc biệt
source_inspiration: structural-only
---

# Săn Trường Hợp Đặc Biệt - Edge Case Hunter

## Tổng Quan

Nhận diff + đọc các file liên quan trong project.

Săn 6 category edge case (null/empty, concurrency, boundary value, error path, type coercion, state mutation).

Output edge_cases[] với reproduce scenario + suggested test.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải nghĩa thuật ngữ edge case (boundary, race condition, null/empty, input validation) ngay lần đầu bằng lời thường + ví dụ.
- Với mỗi trường hợp tìm thấy, nói rõ "tình huống nào gây ra" và "hậu quả" bằng ví dụ cụ thể.
- Lưu ý: chế độ này CHỈ đổi cách giải thích, KHÔNG bỏ sót trường hợp.

### Đi nhanh (cho người đã rành)

- Output gọn dạng bullet: trường hợp + category + đề xuất xử lý.
- Không giải thích căn bản, tập trung vào phát hiện.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Săn edge case trong diff và file liên quan để tìm lỗi biên trước khi ship.

**Khi nào dùng:**

- Diff đã chạy được nhưng cần kiểm tra boundary, concurrency, empty/null, error path.
- Muốn bổ sung test case khó trước khi merge.

**Ví dụ đơn giản:**

**Bạn nói:** "Săn edge case cho diff xử lý thanh toán này"

**Hệ thống sẽ làm:**

1. Nhận diff và context file liên quan.
2. Quét 6 nhóm edge case.
3. Xuất reproduce scenario, risk và suggested test.

**Bạn nhận được:**

- File edge-case-findings.md hoặc danh sách edge case cần test/fix.

**Thuật ngữ quan trọng:**

- **edge case:** Trường hợp biên ít gặp nhưng dễ gây lỗi khi dữ liệu hoặc trạng thái bất thường.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ default**: Edge case hunt từ diff + context.
   - Định tuyến → `step-01-nhan-diff-va-context.md` với `{mode}=default`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{implementation_artifacts}` chứa diff, project path, hoặc story đang review.
   - Dùng `{communication_language}` ngôn ngữ phản hồi.
   - Dùng `{document_output_language}` ngôn ngữ artifact.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Nhận Diff & Context** → `step-01-nhan-diff-va-context.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Nhận Diff & Context | Parse diff và đọc các file liên quan. | `step-01-nhan-diff-va-context.md` |
| 2 | Săn 6 Category | Tìm edge case theo 6 category cụ thể. | `step-02-san-6-category.md` |
| 3 | Output Edge Cases | edge_cases[] với reproduce scenario và suggested test. | `step-03-output-edge-cases.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{implementation_artifacts}/reviews/`.
- edge-case-findings.md – edge_cases[] với reproduce scenario, risk, suggested test.
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Không có diff hoặc project context**: Dừng, yêu cầu user cung cấp diff và đường dẫn file liên quan.
- **Không đọc được file liên quan**: Tiếp tục với diff-only, ghi rõ missing context trong output.
- **Edge case cần xác nhận nghiệp vụ**: Đánh dấu `needs_product_decision` và hỏi user trước khi đề xuất fix.

<!-- vbk-wm: 717a6f0475080977 · d63d5bb4 -->
