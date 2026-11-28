# Bước V-1: Discovery

## Mục Tiêu

Xác định PRD path + ý định kiểm + bối cảnh bổ sung (brief, validation history).

## Trình Tự Hành Động

### 1. Hỏi PRD path

Default: `{planning_artifacts}/prd.md`.
User cung cấp path khác → verify exist + readable.

> Đường dẫn PRD muốn kiểm? (Enter để dùng default)

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 2. Tải prd-purpose chuẩn

Đọc `data/prd-purpose.md` đầy đủ – kim chỉ nam đánh giá.

### 3. Tìm bối cảnh bổ sung

Brief / research file đầu vào (cho Brief Coverage check).
Validation history trước (validation report cũ trong implementation_artifacts).

### 4. Hỏi focus

Kiểm full hay quick mode?
Có dimension nào user muốn nhấn mạnh?
Sau kiểm này dùng PRD cho gì (epic generation / dev / stakeholder review)?

## Cập Nhật Frontmatter Artifact

- Runtime: prd_path, mode, focus_dimension, brief_path.

## Tiêu Chí Hoàn Tất Bước

- [ ] PRD path verified.
- [ ] Mode chọn.
- [ ] Bối cảnh nạp.

<!-- vbk-wm: 717a6f0475080977 · 67377e83 -->
