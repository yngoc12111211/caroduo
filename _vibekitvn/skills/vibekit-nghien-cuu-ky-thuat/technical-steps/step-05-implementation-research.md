# Bước 5: Implementation Research

## Mục Tiêu

Đi xuống cụ thể: library/framework nào, infra nào, ops cost ra sao, learning curve cho team.

## Trình Tự Hành Động

### 1. Library / framework chọn lọc

Cho mỗi component lớn (gateway, service runtime, datastore, queue, cache), liệt kê 2-3 lựa chọn.
Mỗi lựa chọn: license, ngôn ngữ, độ trưởng thành (year + commit activity), community size, học cong (low/medium/high).

### 2. Infra & deployment

Cloud (AWS / GCP / Azure / on-prem) hay hybrid?
Container (K8s / ECS / Cloud Run) hay serverless?
CI/CD pipeline đề xuất.

### 3. Ops cost & TCO

Ước lượng cost ban đầu (vd $X/tháng cho 10k user, $Y cho 100k user).
Ops headcount cần thiết (DevOps, SRE).
On-call complexity (alert volume, runbook required).

### 4. Security & compliance

Auth/authz model.
Data encryption (in-transit, at-rest).
Compliance liên quan (PCI, HIPAA, GDPR, …) – chỉ ghi nếu có trong constraint.

### 5. Cập nhật artifact section 4

Điền vào `## 4. Implementation Research`.

## Cập Nhật Frontmatter Artifact

- `stepsCompleted: [1, 2, 3, 4, 5]`
- `stack_components: [<list component → lựa chọn đề xuất>]`
- `monthly_cost_estimate: '<USD ước lượng>'`

## Tiêu Chí Hoàn Tất Bước

- [ ] Mỗi component lớn có 2-3 lựa chọn + đề xuất.
- [ ] Có ước lượng cost ban đầu + scaling cost.
- [ ] Auth + encryption đã đề cập.

<!-- vbk-wm: 717a6f0475080977 · 4ad396d5 -->
