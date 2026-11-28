# Bước 2: Impact Analysis

## Mục Tiêu

Phân tích ảnh hưởng đến sprint state, AC, risk, dependency.

## Trình Tự Hành Động

### 1. Sprint state hiện tại

Đọc `{implementation_artifacts}/sprint-status.yaml`.
Liệt kê story đã done / in-progress / ready-for-dev / blocked.
% sprint completion.

### 2. AC impact

Story nào có AC bị vi phạm bởi change?
Story nào cần re-spec?
AC nào không thể đáp ứng nữa?

### 3. Risk lens

Schedule risk: deadline có còn meet được?
Quality risk: cắt scope có làm giảm chất lượng critical?
Team risk: capacity còn đủ?
Technical risk: change tạo tech debt mới?

### 4. Dependency chain

Module/story nào downstream sẽ bị ảnh hưởng?
External dependency (vendor, third-party API) liên quan?

### 5. Tóm tắt Impact

1 dòng severity (low/med/high/critical).
5-10 finding với location/story key.

## Cập Nhật Frontmatter Artifact

- Runtime: impact_findings, severity.

## Tiêu Chí Hoàn Tất Bước

- [ ] Sprint state mapped.
- [ ] 5-10 impact finding.
- [ ] Severity assessment.

<!-- vbk-wm: 717a6f0475080977 · 6059d820 -->
