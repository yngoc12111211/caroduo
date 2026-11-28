---
name: vibekit-danh-gia-phan-bien-ma-nguon
description: "Review code diff hoàn toàn mù — không đọc project context, không đọc spec. Phát hiện lỗi không bị bias bởi ý định ban đầu."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - blind review
  - review phan bien
  - review không bias
  - đánh giá phản biện mã nguồn
source_inspiration: structural-only
---

# Đánh Giá Phản Biện - Blind Code Review

## Tổng Quan

Nhận diff (unified format), không đọc gì thêm.

Review 5 chiều hoàn toàn từ diff: logic, security, performance, naming, edge case.

Output findings[] structured với severity + line reference.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải nghĩa thuật ngữ review (diff, blind review, security/performance/edge case) ngay lần đầu bằng lời thường + ví dụ.
- Với mỗi vấn đề tìm thấy, nói rõ "vì sao đây là vấn đề" và "hậu quả nếu bỏ qua" bằng ví dụ dễ hiểu.
- Lưu ý: chế độ này CHỈ đổi cách giải thích, KHÔNG hạ độ nghiêm khắc khi review.

### Đi nhanh (cho người đã rành)

- Output gọn dạng bullet: vấn đề + mức độ + đề xuất sửa.
- Không giải thích căn bản, tập trung vào phát hiện.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Review diff theo kiểu phản biện mù, không đọc context để giảm bias.

**Khi nào dùng:**

- Muốn kiểm tra diff/PR từ góc nhìn độc lập.
- Cần tìm lỗi logic, security, performance, naming hoặc edge case chỉ từ code change.

**Ví dụ đơn giản:**

**Bạn nói:** "Blind review diff này giúp tôi"

**Hệ thống sẽ làm:**

1. Nhận unified diff và kiểm tra format.
2. Review 5 chiều từ diff-only.
3. Xuất findings có severity, line reference và suggested fix.

**Bạn nhận được:**

- File blind-review-findings.md hoặc danh sách finding có thể hành động.

**Thuật ngữ quan trọng:**

- **blind review:** Review không đọc spec/context để tránh bị ảnh hưởng bởi ý định ban đầu.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ default**: Blind review từ diff.
   - Định tuyến → `step-01-nhan-diff.md` với `{mode}=default`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{implementation_artifacts}` chứa diff hoặc đường dẫn file diff cần review.
   - Dùng `{communication_language}` ngôn ngữ phản hồi.
   - Dùng `{document_output_language}` ngôn ngữ artifact.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Nhận Diff** → `step-01-nhan-diff.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Nhận Diff | Validate và parse diff input. | `step-01-nhan-diff.md` |
| 2 | Review 5 Chiều | Review logic/security/perf/naming/edge case từ diff-only. | `step-02-review-5-chieu.md` |
| 3 | Output Findings | Structured findings[] với severity + line ref. | `step-03-output-findings.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{implementation_artifacts}/reviews/`.
- blind-review-findings.md – findings[] theo severity, line reference, rationale, suggested fix.
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Không có diff hoặc diff không parse được**: Dừng, yêu cầu user paste unified diff hoặc chỉ rõ PR/commit cần review.
- **User yêu cầu đọc thêm context/spec**: Nhắc đây là blind review; nếu cần context thì chuyển sang `vibekit-danh-gia-ma-nguon`.
- **Không có line reference rõ**: Gắn finding vào hunk hoặc file gần nhất và đánh dấu line là approximate.

<!-- vbk-wm: 717a6f0475080977 · 4381f3b9 -->
