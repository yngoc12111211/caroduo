# Bước 5: Documentation – Sprint Change Proposal

## Mục Tiêu

Tài liệu hoá thay đổi với cấu trúc chuẩn để truy vết.

## Trình Tự Hành Động

### 1. Tạo file proposal

Path: `{implementation_artifacts}/sprint-change-<date>-<short-desc>.md`.
Frontmatter: type, date, sprint_id, magnitude, decision.

### 2. Body cấu trúc

1. **Trigger** + evidence.
2. **Magnitude** + stakeholder map.
3. **Impact analysis** (sprint state + AC + risk + dependency).
4. **Options considered** (3-4 cái).
5. **Decision** + rationale + trade-off chấp nhận.
6. **Action items** (checkbox để dev tick khi xử).
7. **Sprint state changes** (story status update plan).

### 3. Cập nhật sprint-status.yaml

Story bị deferred: status → 'deferred'.
Story bị cut: status → 'cut'.
Story mới thêm: status → 'ready-for-dev'.
Note `last_updated` + reason link tới proposal file.

## Cập Nhật Frontmatter Artifact

- Sprint-change-<date>.md created.
- Sprint-status.yaml updated.

## Tiêu Chí Hoàn Tất Bước

- [ ] Proposal file đủ 7 phần.
- [ ] Sprint state synced.

<!-- vbk-wm: 717a6f0475080977 · 1d3428c9 -->
