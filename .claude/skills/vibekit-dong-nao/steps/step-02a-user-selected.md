# Bước 2A: Người Dùng Tự Chọn Kỹ Thuật

## Mục Tiêu

Hiển thị thư viện kỹ thuật theo nhóm để người dùng tự duyệt và chọn.

## Quy Tắc Thực Thi Bắt Buộc

- 📚 NẠP `../brain-methods.csv` đầy đủ ở bước này (không nạp sớm hơn).
- 🎨 Trình bày theo nhóm (`category`) để người dùng dễ duyệt.

## Trình Tự Hành Động

### 1. Nạp brain-methods.csv và nhóm theo category

Parse CSV với header `category,technique_name,description`.
Nhóm theo category: collaborative, creative, deep, structured, theatrical, wild, biomimetic, quantum, cultural, introspective.

### 2. Trình bày thư viện

Hiển thị mỗi nhóm với 2-3 dòng giới thiệu + danh sách kỹ thuật trong nhóm.
Khuyến khích chọn 1-3 kỹ thuật để áp dụng tuần tự.

> Bạn chọn (các) kỹ thuật nào? Có thể nhập tên hoặc số thứ tự, ngăn cách bằng dấu phẩy.

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 3. Xác nhận lựa chọn và nạp step-03

Lưu danh sách kỹ thuật đã chọn vào frontmatter `techniques_used`.
Nạp `./step-03-technique-execution.md`.

## Cập Nhật Frontmatter Artifact

- `stepsCompleted: [1, 2]`
- `techniques_used: [<tên kỹ thuật đã chọn>]`

## Tiêu Chí Hoàn Tất Bước

- [ ] Người dùng đã chọn ≥ 1 kỹ thuật.
- [ ] Frontmatter đã cập nhật trước khi nạp step-03.

<!-- vbk-wm: 717a6f0475080977 · cf2ecb67 -->
