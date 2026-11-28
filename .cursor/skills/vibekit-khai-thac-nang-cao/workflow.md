# Workflow: Khai Thác Nâng Cao – Elicitation Methods

## Mục Tiêu Workflow

Loop khai thác: nạp registry → đề xuất 5 → user chọn → áp + duyệt → lặp đến khi 'x'.

## Biến Vận Hành

- `{user_name}`
- `{communication_language}`
- `{current_section_content}`
- `{selected_methods}`
- `{applied_methods}`
- `{party_members}`

## Cầu Nối Theo Chế Độ

- Chế độ `indirect` → Nhận content từ caller, return upgraded version khi user 'x'.
- Chế độ `direct` → User chỉ định section, hiển thị final.
- Chế độ `party` → Dùng agent-manifest cho method có persona.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Load Registry

**Mục đích:** Nạp methods.csv + agent-manifest + phân tích context.

**Tệp liên quan:**
- `steps/step-01-load-registry.md`
- `methods.csv`

**Điều kiện thoát:** 5 method đề xuất + party_members nạp xong.

### Giai đoạn 2: Present & Process

**Mục đích:** Menu loop, áp method khi user chọn.

**Tệp liên quan:**
- `steps/step-02-present-and-process.md`

**Điều kiện thoát:** User chọn 'x'.

### Giai đoạn 3: Execution Rules

**Mục đích:** Quy tắc áp method – persona, lặp, bảo toàn.

**Tệp liên quan:**
- `steps/step-03-execution-rules.md`

**Điều kiện thoát:** Áp đúng pattern + log đầy đủ.

## Đầu Ra Workflow

- Upgraded content.
- Applied methods audit log.

<!-- vbk-wm: 717a6f0475080977 · 4f67c303 -->
