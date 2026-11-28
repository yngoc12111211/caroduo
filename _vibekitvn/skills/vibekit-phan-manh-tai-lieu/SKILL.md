---
name: vibekit-phan-manh-tai-lieu
description: "Chia tài liệu markdown lớn thành file nhỏ theo section level 2 + tạo index.md. Dùng `npx @kayvan/markdown-tree-parser explode`."
category: core
module: core
version: 1.0.0
trigger_keywords:
  - phân mảnh tài liệu
  - shard document
  - chia tài liệu
  - markdown sharding
source_inspiration: structural-only
---

# Phân Mảnh Tài Liệu (Document Sharding)

## Tổng Quan

Đầu vào: file markdown lớn. Đầu ra: folder `<basename>/` với `index.md` + `<NN>-<slug>.md` cho mỗi section.

Default split theo H2. Tool: `npx @kayvan/markdown-tree-parser explode`.

Sau khi split: hỏi user xử lý tài liệu gốc (delete / archive / keep).

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích sharding + lý do (giúp AI consume từng phần).

### Đi nhanh (cho người đã rành)

- Direct, có thể skip option dialog.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Chia 1 file markdown lớn thành nhiều file nhỏ + 1 index để AI/user dễ consume.

**Khi nào dùng:**

- PRD/architecture quá lớn (> 1000 dòng).
- Cần consume từng section riêng để tiết kiệm token.
- Multi-author cần edit các section khác nhau.

**Ví dụ đơn giản:**

**Bạn nói:** "Phân mảnh `architecture.md`"

**Hệ thống sẽ làm:**

1. Lấy source
2. Lấy target
3. Run explode
4. Verify
5. Report
6. Xử lý gốc

**Bạn nhận được:**

- Folder `<basename>/index.md` + section files. Tài liệu gốc xử lý theo lựa chọn user.

**Thuật ngữ quan trọng:**

- **shard:** 1 file con sau khi chia.
- **explode:** Tool command split markdown theo H2.
- **index.md:** File chỉ mục liên kết tới mọi shard.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ default**: 6 step pipeline.
   - Tuần tự.
   - Định tuyến → `step-01-source.md` với `{mode}=default`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/core/config.yaml`:

   - Dùng `{communication_language}` thoại.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Get Source** → `step-01-source.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Get Source | Path file gốc. | `step-01-source.md` |
| 2 | Get Target | Folder đích. | `step-02-target.md` |
| 3 | Execute | Run npx explode. | `step-03-execute.md` |
| 4 | Verify | Kiểm output. | `step-04-verify.md` |
| 5 | Report | Báo cáo hoàn tất. | `step-05-report.md` |
| 6 | Handle Original | Delete / archive / keep. | `step-06-handle-original.md` |

## Lưu file ở đâu

- Mặc định lưu vào `user-specified`.
- index.md + shard files
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Source không tồn tại**: DỪNG: 'File không tìm thấy.'
- **Source không phải markdown**: DỪNG: 'Chỉ hỗ trợ `.md`.'
- **Permission denied target**: DỪNG: 'Không có quyền ghi.'
- **npx command fail**: DỪNG hiển thị stderr. Verify Node.js + npm.
- **Output rỗng**: DỪNG: 'Sharding không tạo output. Có thể source không có H2 sections.'
- **User chọn 'k' nhưng folder cũng đã shard**: Cảnh báo + confirm trước.

## Gợi ý chuyển tiếp

- `vibekit-danh-muc-tai-lieu`
- `vibekit-tai-lieu-du-an`
- `vibekit-chung-cat`

<!-- vbk-wm: 717a6f0475080977 · d8a3fd22 -->
