# Workflow: Kiểm Tra Sẵn Sàng Triển Khai (Readiness Check)

## Mục Tiêu Workflow

6 stage readiness check: discovery → PRD → coverage → UX → epic quality → final.

## Biến Vận Hành

- `{user_name}`
- `{planning_artifacts}`
- `{implementation_artifacts}`
- `{decision}`
- `{aggregate_score}`

## Cầu Nối Theo Chế Độ

- Chế độ `full` → 6 stage tuần tự.
- Chế độ `prd_only` → Skip stage 3-5.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Discovery

**Mục đích:** Tìm artifact.

**Tệp liên quan:**
- `steps/step-01-document-discovery.md`

**Điều kiện thoát:** Inventory.

### Giai đoạn 2: PRD Analysis

**Mục đích:** 4 dimension.

**Tệp liên quan:**
- `steps/step-02-prd-analysis.md`

**Điều kiện thoát:** PRD scores.

### Giai đoạn 3: Coverage

**Mục đích:** Epic cover PRD.

**Tệp liên quan:**
- `steps/step-03-epic-coverage-validation.md`

**Điều kiện thoát:** Coverage matrix + score.

### Giai đoạn 4: UX Alignment

**Mục đích:** UX ↔ PRD.

**Tệp liên quan:**
- `steps/step-04-ux-alignment.md`

**Điều kiện thoát:** UX score hoặc N/A.

### Giai đoạn 5: Epic Quality

**Mục đích:** INVEST + dep + sprint-fit.

**Tệp liên quan:**
- `steps/step-05-epic-quality-review.md`

**Điều kiện thoát:** Epic quality score.

### Giai đoạn 6: Final

**Mục đích:** Aggregate + decision + report.

**Tệp liên quan:**
- `steps/step-06-final-assessment.md`
- `templates/readiness-report-template.md`

**Điều kiện thoát:** Decision + report saved.

## Đầu Ra Workflow

- Readiness report với decision GO / GO with caveats / NEED FIX.

<!-- vbk-wm: 717a6f0475080977 · 2a990d1e -->
