# Workflow: Lập Kế Hoạch Sprint

## Mục Tiêu Workflow

5 step build sprint-status.yaml từ epic files + smart status detection.

## Biến Vận Hành

- `{project_name}`
- `{user_name}`
- `{planning_artifacts}`
- `{implementation_artifacts}`

## Cầu Nối Theo Chế Độ

- Chế độ `default` → 5 step.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Parse

**Mục đích:** Trích catalog.

**Tệp liên quan:**
- `steps/step-01-parse-epics.md`

**Điều kiện thoát:** Catalog đầy đủ.

### Giai đoạn 2: Build

**Mục đích:** Default structure.

**Tệp liên quan:**
- `steps/step-02-build-structure.md`

**Điều kiện thoát:** Structure ready.

### Giai đoạn 3: Detect

**Mục đích:** Smart status.

**Tệp liên quan:**
- `steps/step-03-detect-status.md`

**Điều kiện thoát:** Status final.

### Giai đoạn 4: Generate

**Mục đích:** Save YAML.

**Tệp liên quan:**
- `steps/step-04-generate.md`
- `sprint-status-template.yaml`

**Điều kiện thoát:** File saved.

### Giai đoạn 5: Validate

**Mục đích:** Verify + report.

**Tệp liên quan:**
- `steps/step-05-validate.md`
- `checklist.md`

**Điều kiện thoát:** Report sent.

## Đầu Ra Workflow

- sprint-status.yaml + tóm tắt.

<!-- vbk-wm: 717a6f0475080977 · 92fafeb3 -->
