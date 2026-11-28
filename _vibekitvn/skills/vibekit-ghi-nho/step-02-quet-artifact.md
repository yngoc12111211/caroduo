# Bước 2: Quét Artifact Folders

## Mục Tiêu

Liệt kê và phân loại các files artifact đang tồn tại.

## Quy Tắc Thực Thi Bắt Buộc

- 📁 Chỉ list files — không đọc nội dung trừ khi cần identify loại.
- 🚫 Bỏ qua session-state.md và session.log — tránh self-reference.

## Trình Tự Hành Động

### 1. Scan planning_artifacts

List tất cả files trong `{planning_artifacts}/`.
Bỏ qua: session-state.md, session.log.
Classify từng file: prd / architecture / research / ux / sprint / other.

### 2. Scan implementation_artifacts

List tất cả files trong `{implementation_artifacts}/` nếu tồn tại.
Classify: sprint-status / story / test / other.

### 3. Identify relevant artifacts

Chọn artifacts liên quan trực tiếp đến công việc đang làm.
Đây sẽ là `artifact_refs[]` trong checkpoint.
Ghi rõ lý do chọn nếu artifact ảnh hưởng tới scope hiện tại.

## Tiêu Chí Hoàn Tất Bước

- [ ] artifact_refs[] đã xác định (path + type cho mỗi artifact liên quan).

<!-- vbk-wm: 717a6f0475080977 · abc63593 -->
