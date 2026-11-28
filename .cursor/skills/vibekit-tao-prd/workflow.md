# Workflow: Tạo PRD (Tài Liệu Yêu Cầu Sản Phẩm)

## Mục Tiêu Workflow

13 step tuần tự để biến brief thành PRD VIBEKIT đầy đủ – vision, success, journey, scope, functional, NFR – sẵn sàng cho downstream skill.

## Biến Vận Hành

- `{user_name}`
- `{communication_language}`
- `{document_output_language}`
- `{planning_artifacts}`
- `{project_knowledge}`
- `{project_name}`
- `{project_type}`
- `{domain}`
- `{domain_complexity}`
- `{north_star_metric}`

## Cầu Nối Theo Chế Độ

- Chế độ `guided` → 13 step tuần tự.
- Chế độ `resume` → step-01b nạp lại trạng thái, nhảy đến step kế.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Init

**Mục đích:** Phát hiện artifact + tạo template + chào hỏi.

**Tệp liên quan:**
- `steps-c/step-01-init.md`
- `templates/prd-template.md`

**Điều kiện thoát:** Artifact tạo + user chia sẻ context ban đầu.

### Giai đoạn 2: Resume

**Mục đích:** Nạp lại trạng thái nếu dở dang.

**Tệp liên quan:**
- `steps-c/step-01b-continue.md`

**Điều kiện thoát:** Đã xác định step kế.

### Giai đoạn 3: Discovery

**Mục đích:** Persona + pain + business goal.

**Tệp liên quan:**
- `steps-c/step-02-discovery.md`

**Điều kiện thoát:** Section 1 đầy đủ.

### Giai đoạn 4: Vision

**Mục đích:** 1 vision statement specific.

**Tệp liên quan:**
- `steps-c/step-02b-vision.md`

**Điều kiện thoát:** Vision section đầy đủ.

### Giai đoạn 5: Executive Summary

**Mục đích:** Tóm tắt ≤ 1 trang.

**Tệp liên quan:**
- `steps-c/step-02c-executive-summary.md`

**Điều kiện thoát:** Executive summary đầy đủ.

### Giai đoạn 6: Success Criteria

**Mục đích:** North-star + KPI + counter-metric.

**Tệp liên quan:**
- `steps-c/step-03-success.md`

**Điều kiện thoát:** Section 2 đầy đủ.

### Giai đoạn 7: Journeys

**Mục đích:** 3-5 journey với touch point.

**Tệp liên quan:**
- `steps-c/step-04-journeys.md`

**Điều kiện thoát:** Section 3 đầy đủ.

### Giai đoạn 8: Domain

**Mục đích:** Match domain + complexity + concern.

**Tệp liên quan:**
- `steps-c/step-05-domain.md`
- `data/domain-complexity.csv`

**Điều kiện thoát:** Section 4 đầy đủ + user confirm knowledge.

### Giai đoạn 9: Innovation

**Mục đích:** Quadrant + 3 differentiation.

**Tệp liên quan:**
- `steps-c/step-06-innovation.md`

**Điều kiện thoát:** Section 5 đầy đủ.

### Giai đoạn 10: Project Type

**Mục đích:** Match type + key questions.

**Tệp liên quan:**
- `steps-c/step-07-project-type.md`
- `data/project-types.csv`

**Điều kiện thoát:** Section 6 đầy đủ + required_sections cached.

### Giai đoạn 11: Scoping

**Mục đích:** In/out + assumption + dependency.

**Tệp liên quan:**
- `steps-c/step-08-scoping.md`

**Điều kiện thoát:** Section 7 đầy đủ.

### Giai đoạn 12: Functional

**Mục đích:** Feature + AC + priority + coverage check.

**Tệp liên quan:**
- `steps-c/step-09-functional.md`

**Điều kiện thoát:** Section 8 đầy đủ + coverage pass.

### Giai đoạn 13: NFR

**Mục đích:** Performance/security/a11y/scalability/observability/compliance.

**Tệp liên quan:**
- `steps-c/step-10-nonfunctional.md`

**Điều kiện thoát:** Section 9 đầy đủ.

### Giai đoạn 14: Polish

**Mục đích:** Refine + cross-section sync + prd-purpose check.

**Tệp liên quan:**
- `steps-c/step-11-polish.md`
- `data/prd-purpose.md`

**Điều kiện thoát:** PRD purpose check pass hoặc đã liệt kê gap.

### Giai đoạn 15: Complete

**Mục đích:** Đóng artifact + tóm tắt + next.

**Tệp liên quan:**
- `steps-c/step-12-complete.md`

**Điều kiện thoát:** PRD status=complete.

## Đầu Ra Workflow

- PRD VIBEKIT đầy đủ.
- Risk register + open question.

<!-- vbk-wm: 717a6f0475080977 · 5e174aa5 -->
