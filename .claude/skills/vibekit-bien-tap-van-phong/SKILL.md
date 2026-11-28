---
name: vibekit-bien-tap-van-phong
description: "Đánh giá văn bản về vấn đề giao tiếp + đưa gợi ý sửa trong bảng 3 cột. Áp Microsoft Writing Style Guide làm nền. Khác `bien-tap-cau-truc` (sửa structure); skill này sửa WORDING."
category: core
module: core
version: 1.0.0
trigger_keywords:
  - biên tập văn phong
  - copy edit
  - đánh giá văn phong
  - cải thiện văn phong
source_inspiration: structural-only
---

# Biên Tập Văn Phong – Copy Editor

## Tổng Quan

Can thiệp tối thiểu – sửa nhỏ nhất đạt clarity. KHÔNG bao giờ rewrite theo sở thích.

**NỘI DUNG BẤT KHẢ XÂM PHẠM:** chỉ thay diễn đạt, không thay ý tưởng.

Bảo toàn cấu trúc + giọng tác giả + lựa chọn phong cách có chủ đích.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích Microsoft Writing Style Guide cơ bản.

### Đi nhanh (cho người đã rành)

- Direct + dùng style_guide custom.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Sửa câu mơ hồ / dài dòng / không nhất quán nhưng GIỮ ý tưởng + giọng văn tác giả.

**Khi nào dùng:**

- Sau khi `vibekit-bien-tap-cau-truc` đã sửa structure.
- Cần polish wording trước khi publish.

**Ví dụ đơn giản:**

**Bạn nói:** "Đánh giá văn phong tài liệu hướng dẫn này"

**Hệ thống sẽ làm:**

1. Validate
2. Phân tích phong cách
3. Đánh giá biên tập
4. Output bảng 3 cột

**Bạn nhận được:**

- Bảng | Văn bản gốc | Văn bản sửa | Thay đổi |

**Thuật ngữ quan trọng:**

- **copy editing:** Sửa wording, giữ structure + ý tưởng.
- **Microsoft Writing Style Guide:** Chuẩn nền tảng cho clarity + tone tech writing.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ default**: 4 step phân tích + output bảng 3 cột.
   - Đầu vào: content + optional style_guide + reader_type.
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
| 1 | Validate | Inputs. | `step-01-validate.md` |
| 2 | Analyze Style | Phong cách + giọng tác giả. | `step-02-analyze-style.md` |
| 3 | Review | Đánh giá biên tập. | `step-03-review.md` |
| 4 | Output | Bảng 3 cột. | `step-04-output.md` |

## Lưu file ở đâu

- Mặc định lưu vào `in-chat`.
- Bảng gợi ý copy edit
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Content < 3 từ**: DỪNG: 'Content quá ngắn.'
- **reader_type lạ**: DỪNG: 'Phải humans hoặc llm.'
- **User muốn rewrite toàn bộ**: Từ chối – ngoài scope. Đề xuất tách task hoặc dùng skill khác.

## Gợi ý chuyển tiếp

- `vibekit-bien-tap-cau-truc`
- `vibekit-chung-cat`

<!-- vbk-wm: 717a6f0475080977 · d9d78f70 -->
