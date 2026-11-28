# Workflow: Săn Trường Hợp Đặc Biệt – Edge Case Hunter

## Mục Tiêu Workflow

4 step exhaustive edge case enumeration với JSON array output.

## Biến Vận Hành

- `{content}`
- `{also_consider}`

## Cầu Nối Theo Chế Độ

- Chế độ `default` → 4 step.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Receive

**Mục đích:** Identify type.

**Tệp liên quan:**
- `step-01-receive.md`

**Điều kiện thoát:** Content + scope.

### Giai đoạn 2: Path Analysis

**Mục đích:** Walk mechanical.

**Tệp liên quan:**
- `step-02-path-analysis.md`

**Điều kiện thoát:** Initial findings.

### Giai đoạn 3: Validate

**Mục đích:** Revisit + add miss.

**Tệp liên quan:**
- `step-03-validate-complete.md`

**Điều kiện thoát:** Final findings.

### Giai đoạn 4: Output

**Mục đích:** JSON array.

**Tệp liên quan:**
- `step-04-output.md`

**Điều kiện thoát:** JSON sent.

## Đầu Ra Workflow

- JSON array unhandled paths.

<!-- vbk-wm: 717a6f0475080977 · af270a34 -->
