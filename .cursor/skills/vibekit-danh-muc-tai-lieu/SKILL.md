---
name: vibekit-danh-muc-tai-lieu
description: "Tạo mới hoặc cập nhật `index.md` tham chiếu mọi tài liệu trong folder. Đọc từng file để sinh mô tả 3-10 từ chính xác."
category: core
module: core
version: 1.0.0
trigger_keywords:
  - lập chỉ mục
  - document index
  - mục lục
  - tạo index
source_inspiration: structural-only
---

# Lập Chỉ Mục Tài Liệu (Document Index)

## Tổng Quan

Quét folder + nhóm theo loại / mục đích / subfolder.

Đọc nội dung file (không chỉ tên) để sinh mô tả 3-10 từ chính xác.

Skip hidden files (`.` prefix).

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải nghĩa thuật ngữ (index, mô tả tài liệu, đường dẫn tương đối) ngay lần đầu bằng lời thường.
- Trước khi làm, nói rõ "file index.md này để làm gì" (giúp tìm nhanh tài liệu trong folder).
- Báo rõ từng bước đang đọc/ghi file nào.

### Đi nhanh (cho người đã rành)

- Đi thẳng vào quét folder và sinh index, ít giải thích.
- Output cô đọng.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Tạo hoặc cập nhật file index.md để người đọc và AI hiểu nhanh trong thư mục có những tài liệu nào.

**Khi nào dùng:**

- Folder có nhiều tài liệu markdown/json/yaml và cần mục lục rõ.
- Chuẩn bị chia sẻ tài liệu cho team hoặc cho AI đọc context.

**Ví dụ đơn giản:**

**Bạn nói:** "Lập chỉ mục thư mục docs/qa"

**Hệ thống sẽ làm:**

1. Quét danh sách file và bỏ qua hidden file.
2. Nhóm file theo loại, mục đích hoặc subfolder.
3. Đọc nội dung từng file để viết mô tả ngắn chính xác.
4. Ghi index.md tại đúng thư mục đích.

**Bạn nhận được:**

- Một file index.md có nhóm tài liệu và mô tả ngắn cho từng file.

**Thuật ngữ quan trọng:**

- **index.md:** File mục lục giúp điều hướng nhanh trong một thư mục tài liệu.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ default**: 4 step pipeline.
   - Tuần tự.
   - Định tuyến → `step-01-scan.md` với `{mode}=default`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/core/config.yaml`:

   - Dùng `{communication_language}` thoại.
   - Dùng `{document_output_language}` index file.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Scan** → `step-01-scan.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Scan | Quét folder. | `step-01-scan.md` |
| 2 | Group | Nhóm theo type/purpose. | `step-02-group.md` |
| 3 | Describe | Sinh mô tả từ nội dung. | `step-03-describe.md` |
| 4 | Generate | Ghi index.md. | `step-04-generate.md` |

## Lưu file ở đâu

- Mặc định lưu vào `user-specified`.
- index.md
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Folder không tồn tại**: DỪNG: 'Folder không truy cập được.'
- **Permission denied**: DỪNG: 'Không có quyền ghi index.md.'
- **Folder rỗng**: Tạo index với 'No files'.
- **File quá lớn để đọc**: Skim 200 dòng đầu + frontmatter để sinh description.

## Gợi ý chuyển tiếp

- `vibekit-phan-manh-tai-lieu`
- `vibekit-tai-lieu-du-an`

<!-- vbk-wm: 717a6f0475080977 · b5c1075a -->
