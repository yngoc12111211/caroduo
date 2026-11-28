# Bước V-6: Traceability

## Mục Tiêu

Kiểm tra mạng liên kết bốn chiều: business goal ↔ feature ↔ acceptance criteria ↔ success metric. Phát hiện mục orphan (không liên kết) và scope creep (liên kết không xác đáng).

## Quy Tắc Thực Thi Bắt Buộc

- 🔗 Mọi feature phải trói được về ít nhất 1 business goal.
- 🔍 Mọi AC phải trói được về 1 feature.
- ⚠️ AC orphan + feature orphan đều flag scope creep.

## Ranh Giới Ngữ Cảnh

- Step này không đánh giá độ đo được của AC (ở V-5) mà chỉ đánh giá link.

## Trình Tự Hành Động

### 1. Goal → feature

Mỗi business goal có feature support?
Goal không có feature → fail.

### 2. Feature → AC

Mỗi feature có AC?
AC orphan (không gắn feature) → fail.

### 3. Goal → success criteria

Mỗi goal có cách đo qua success criteria?

### 4. Reverse

Feature/AC không match goal nào → flag scope creep.

### 5. Score

Coverage % cho từng link type.

## Cập Nhật Frontmatter Artifact

- Runtime: traceability_score (% link 4 chiều thành công).
- Runtime: orphans = { goals_no_feature: [...], features_no_ac: [...], acs_no_feature: [...] }.

## Tiêu Chí Hoàn Tất Bước

- [ ] 4 chiều link đã được quét.
- [ ] Mỗi orphan có vị trí PRD rõ ràng.
- [ ] % coverage đã tính + flag scope creep nếu có.

<!-- vbk-wm: 717a6f0475080977 · 960a174e -->
