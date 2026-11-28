# Workflow: Chỉnh Sửa PRD

## Mục Tiêu Workflow

Discovery → (legacy convert nếu cần) → Review → Apply Edits → Complete. Mọi thay đổi có changelog.

## Biến Vận Hành

- `{user_name}`
- `{communication_language}`
- `{document_output_language}`
- `{planning_artifacts}`
- `{prd_path}`
- `{prd_format}`
- `{validation_report_path}`
- `{edit_plan}`
- `{gaps_after_conversion}`

## Cầu Nối Theo Chế Độ

- Chế độ `edit_vibekit` → Bỏ qua step-e-01b.
- Chế độ `edit_legacy` → Bắt buộc đi qua step-e-01b trước review.
- Chế độ `validation_driven` → step-e-02 chỉ xử lý finding của validation report.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Discovery

**Mục đích:** Hỏi ý định + phát hiện format + nạp validation report.

**Tệp liên quan:**
- `steps-e/step-e-01-discovery.md`
- `data/prd-purpose.md`

**Điều kiện thoát:** prd_path + prd_format + ý định + (validation report nếu có).

### Giai đoạn 2: Legacy Conversion (conditional)

**Mục đích:** Convert sang VIBEKIT trước khi edit.

**Tệp liên quan:**
- `steps-e/step-e-01b-legacy-conversion.md`

**Điều kiện thoát:** PRD ở format VIBEKIT + backup legacy.

### Giai đoạn 3: Review

**Mục đích:** Đối chiếu + đề xuất plan.

**Tệp liên quan:**
- `steps-e/step-e-02-review.md`
- `data/prd-purpose.md`

**Điều kiện thoát:** Plan 5-15 mục được user duyệt.

### Giai đoạn 4: Apply

**Mục đích:** Áp dụng + changelog.

**Tệp liên quan:**
- `steps-e/step-e-03-edit.md`

**Điều kiện thoát:** Mọi thay đổi áp dụng, changelog đầy đủ, cross-ref sync.

### Giai đoạn 5: Complete

**Mục đích:** Tóm tắt + next step.

**Tệp liên quan:**
- `steps-e/step-e-04-complete.md`

**Điều kiện thoát:** User có summary + next-skill suggestion.

## Đầu Ra Workflow

- PRD đã update.
- Changelog rõ ràng.
- Diff (nếu user yêu cầu).

<!-- vbk-wm: 717a6f0475080977 · b761a9ef -->
