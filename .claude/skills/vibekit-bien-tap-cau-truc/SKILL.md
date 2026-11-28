---
name: vibekit-bien-tap-cau-truc
description: "Đánh giá cấu trúc tài liệu + đề xuất CUT / MERGE / MOVE / CONDENSE để cải thiện density giá trị + clarity. Chạy TRƯỚC copy editing. Khác `bien-tap-van-phong` (sửa wording); skill này sửa STRUCTURE."
category: core
module: core
version: 1.0.0
trigger_keywords:
  - biên tập cấu trúc
  - structural edit
  - đánh giá cấu trúc
  - sơ đồ ý
source_inspiration: structural-only
---

# Biên Tập Cấu Trúc – Structural Editor

## Tổng Quan

Mỗi section phải chứng minh sự tồn tại của nó – sự dư thừa = thất bại.

4 action: CUT (xoá), MERGE (gộp), MOVE (đổi vị trí), CONDENSE (rút gọn).

**Nguyên tắc:** NỘI DUNG LÀ BẤT KHẢ XÂM PHẠM – chỉ tối ưu cách trình bày, không thay đổi ý tưởng.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích structure model + reader_type trước.

### Đi nhanh (cho người đã rành)

- Focus density score + recommendation specific.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Đánh giá structure tài liệu, đề xuất cắt/gộp/dời/rút gọn để clarity hơn.

**Khi nào dùng:**

- Tài liệu dài dòng, khó nắm ý chính.
- Cần rút ngắn nhưng không biết cắt chỗ nào.
- Tối ưu tài liệu cho LLM đọc.

**Ví dụ đơn giản:**

**Bạn nói:** "Đánh giá cấu trúc tài liệu API, mục tiêu rút 30%"

**Hệ thống sẽ làm:**

1. Phân tích structure
2. Đánh giá flow
3. Đề xuất CUT/MERGE/MOVE/CONDENSE
4. Báo cáo

**Bạn nhận được:**

- Báo cáo recommendation specific với ước lượng giảm bao nhiêu từ.

**Thuật ngữ quan trọng:**

- **structure model:** Loại tài liệu (Tutorial, Reference, Explanation).
- **reader_type:** humans hay llm.
- **MECE:** Mutually Exclusive, Collectively Exhaustive.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ default**: 4 step phân tích + recommendation.
   - Đầu vào: content + optional purpose/audience/length_target.
   - Định tuyến → `step-01-validate.md` với `{mode}=default`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/core/config.yaml`:

   - Dùng `{communication_language}` thoại.
   - Dùng `{document_output_language}` report.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Validate** → `step-01-validate.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Validate | Validate inputs. | `step-01-validate.md` |
| 2 | Analyze | Phân tích structure + flow. | `step-02-analyze.md` |
| 3 | Recommend | CUT/MERGE/MOVE/CONDENSE. | `step-03-recommend.md` |
| 4 | Report | Báo cáo có ước lượng giảm. | `step-04-report.md` |

## Lưu file ở đâu

- Mặc định lưu vào `in-chat`.
- Báo cáo structural recommendation
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Content rỗng**: DỪNG: 'Content empty.'
- **reader_type lạ**: DỪNG: 'Phải là humans hoặc llm.'
- **length_target không khả thi (vd cắt > 70%)**: Cảnh báo + đề xuất rebuild thay vì edit.
- **User muốn áp recommendation tự động**: Từ chối – outside scope. Recommendation cần human approval.

## Gợi ý chuyển tiếp

- `vibekit-bien-tap-van-phong`
- `vibekit-chung-cat`

<!-- vbk-wm: 717a6f0475080977 · 54b6c37e -->
