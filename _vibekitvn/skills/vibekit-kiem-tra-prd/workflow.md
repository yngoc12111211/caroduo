# Workflow: Kiểm Tra PRD – PRD Validator

## Mục Tiêu Workflow

13+1 stage validate PRD theo 11 dimension + sinh report decision-grade.

## Biến Vận Hành

- `{user_name}`
- `{planning_artifacts}`
- `{implementation_artifacts}`
- `{prd_path}`
- `{prd_format}`
- `{decision}`
- `{aggregate_score}`

## Cầu Nối Theo Chế Độ

- Chế độ `full` → 13 stage tuần tự.
- Chế độ `quick` → Chỉ chạy 1, 2, 5, 6, 12, 13.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Discovery

**Mục đích:** Path + ý định + bối cảnh.

**Tệp liên quan:**
- `steps-v/step-v-01-discovery.md`
- `data/prd-purpose.md`

**Điều kiện thoát:** Path + mode + bối cảnh.

### Giai đoạn 2: Format Detection

**Mục đích:** VIBEKIT vs legacy.

**Tệp liên quan:**
- `steps-v/step-v-02-format-detection.md`

**Điều kiện thoát:** Format xác định.

### Giai đoạn 3: Parity Check

**Mục đích:** 11 tiêu chí prd-purpose.

**Tệp liên quan:**
- `steps-v/step-v-02b-parity-check.md`
- `data/prd-purpose.md`

**Điều kiện thoát:** 11 score + evidence.

### Giai đoạn 4: Density

**Mục đích:** Chi tiết hợp lý.

**Tệp liên quan:**
- `steps-v/step-v-03-density-validation.md`

**Điều kiện thoát:** Density score.

### Giai đoạn 5: Brief Coverage

**Mục đích:** Cover intent.

**Tệp liên quan:**
- `steps-v/step-v-04-brief-coverage-validation.md`

**Điều kiện thoát:** Coverage matrix hoặc N/A.

### Giai đoạn 6: Measurability

**Mục đích:** AC đo được.

**Tệp liên quan:**
- `steps-v/step-v-05-measurability-validation.md`

**Điều kiện thoát:** % AC measurable.

### Giai đoạn 7: Traceability

**Mục đích:** Goal ↔ feature ↔ AC.

**Tệp liên quan:**
- `steps-v/step-v-06-traceability-validation.md`

**Điều kiện thoát:** Coverage 4-direction.

### Giai đoạn 8: Implementation Leakage

**Mục đích:** Không leak kỹ thuật.

**Tệp liên quan:**
- `steps-v/step-v-07-implementation-leakage-validation.md`

**Điều kiện thoát:** Leak point list.

### Giai đoạn 9: Domain

**Mục đích:** Theo domain CSV.

**Tệp liên quan:**
- `steps-v/step-v-08-domain-compliance-validation.md`
- `data/domain-complexity.csv`

**Điều kiện thoát:** Domain compliance.

### Giai đoạn 10: Project Type

**Mục đích:** Theo type CSV.

**Tệp liên quan:**
- `steps-v/step-v-09-project-type-validation.md`
- `data/project-types.csv`

**Điều kiện thoát:** Type compliance.

### Giai đoạn 11: SMART

**Mục đích:** Goal SMART.

**Tệp liên quan:**
- `steps-v/step-v-10-smart-validation.md`

**Điều kiện thoát:** SMART score.

### Giai đoạn 12: Holistic

**Mục đích:** Quality tổng thể.

**Tệp liên quan:**
- `steps-v/step-v-11-holistic-quality-validation.md`

**Điều kiện thoát:** Holistic score.

### Giai đoạn 13: Completeness

**Mục đích:** Aggregate.

**Tệp liên quan:**
- `steps-v/step-v-12-completeness-validation.md`

**Điều kiện thoát:** Aggregate + decision.

### Giai đoạn 14: Report

**Mục đích:** File + recommendation.

**Tệp liên quan:**
- `steps-v/step-v-13-report-complete.md`

**Điều kiện thoát:** Report saved + next-step.

## Đầu Ra Workflow

- Validation report với scoresheet 11 dimension + risk + recommendation.

<!-- vbk-wm: 717a6f0475080977 · 67c527f0 -->
