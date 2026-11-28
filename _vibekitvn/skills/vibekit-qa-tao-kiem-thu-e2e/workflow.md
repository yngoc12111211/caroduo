# Workflow: QA Tạo Test E2E

## Mục Tiêu Workflow

6 step generate API + E2E test với happy + critical error.

## Biến Vận Hành

- `{project_name}`
- `{user_name}`
- `{implementation_artifacts}`

## Cầu Nối Theo Chế Độ

- Chế độ `default` → Both.
- Chế độ `api_only` → Skip E2E.
- Chế độ `e2e_only` → Skip API.

## Sơ Đồ Giai Đoạn

### Giai đoạn 0: Detect

**Mục đích:** Framework.

**Tệp liên quan:**
- `step-00-detect.md`

**Điều kiện thoát:** Framework set.

### Giai đoạn 1: Identify

**Mục đích:** Feature/scope.

**Tệp liên quan:**
- `step-01-identify.md`

**Điều kiện thoát:** Scope rõ.

### Giai đoạn 2: API

**Mục đích:** API test.

**Tệp liên quan:**
- `step-02-api-tests.md`

**Điều kiện thoát:** API files saved.

### Giai đoạn 3: E2E

**Mục đích:** E2E test.

**Tệp liên quan:**
- `step-03-e2e-tests.md`

**Điều kiện thoát:** E2E files saved.

### Giai đoạn 4: Run

**Mục đích:** Verify pass.

**Tệp liên quan:**
- `step-04-run.md`

**Điều kiện thoát:** Tests pass.

### Giai đoạn 5: Summary

**Mục đích:** Markdown.

**Tệp liên quan:**
- `step-05-summary.md`
- `checklist.md`

**Điều kiện thoát:** Saved.

## Đầu Ra Workflow

- API + E2E test files + summary.

<!-- vbk-wm: 717a6f0475080977 · 2686ab09 -->
