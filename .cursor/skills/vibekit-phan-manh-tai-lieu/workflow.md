# Workflow: Phân Mảnh Tài Liệu (Document Sharding)

## Mục Tiêu Workflow

6 step pipeline shard markdown qua npx explode + handle original.

## Biến Vận Hành

- `{source_path}`
- `{target_folder}`
- `{communication_language}`

## Cầu Nối Theo Chế Độ

- Chế độ `default` → 6 step.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Source

**Mục đích:** Get path.

**Tệp liên quan:**
- `step-01-source.md`

**Điều kiện thoát:** Valid source.

### Giai đoạn 2: Target

**Mục đích:** Get target.

**Tệp liên quan:**
- `step-02-target.md`

**Điều kiện thoát:** Valid target.

### Giai đoạn 3: Execute

**Mục đích:** Run npx.

**Tệp liên quan:**
- `step-03-execute.md`

**Điều kiện thoát:** Success.

### Giai đoạn 4: Verify

**Mục đích:** Output check.

**Tệp liên quan:**
- `step-04-verify.md`

**Điều kiện thoát:** Files exist.

### Giai đoạn 5: Report

**Mục đích:** Summary.

**Tệp liên quan:**
- `step-05-report.md`

**Điều kiện thoát:** Reported.

### Giai đoạn 6: Handle Original

**Mục đích:** Delete/archive/keep.

**Tệp liên quan:**
- `step-06-handle-original.md`

**Điều kiện thoát:** User choice executed.

## Đầu Ra Workflow

- Sharded folder + index + xử lý gốc.

<!-- vbk-wm: 717a6f0475080977 · d2705d89 -->
