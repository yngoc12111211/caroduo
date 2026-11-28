# Workflow: Đánh Giá Mã Nguồn (Code Review)

## Mục Tiêu Workflow

4 bước: thu thập diff + spec → spawn 3 layer song song → triage → present actionable.

## Biến Vận Hành

- `{user_name}`
- `{communication_language}`
- `{document_output_language}`
- `{implementation_artifacts}`
- `{planning_artifacts}`
- `{diff_output}`
- `{spec_file}`
- `{review_mode}`
- `{story_key}`
- `{failed_layers}`

## Cầu Nối Theo Chế Độ

- Chế độ `full` → 3 layer (Blind / Edge / Auditor).
- Chế độ `no_spec` → 2 layer (Blind / Edge); decision_needed → demote.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Gather Context

**Mục đích:** Diff + spec + story.

**Tệp liên quan:**
- `steps/step-01-gather-context.md`

**Điều kiện thoát:** diff_output non-empty + review_mode set + user xác nhận.

### Giai đoạn 2: Review (3 layer)

**Mục đích:** Spawn song song hoặc degraded prompt.

**Tệp liên quan:**
- `steps/step-02-review.md`

**Điều kiện thoát:** Đã thu thập kết quả 2-3 layer + failed_layers log.

### Giai đoạn 3: Triage

**Mục đích:** Normalize + dedupe + classify.

**Tệp liên quan:**
- `steps/step-03-triage.md`

**Điều kiện thoát:** Findings phân 4 nhóm + dismiss loại.

### Giai đoạn 4: Present

**Mục đích:** Báo cáo actionable + next-step.

**Tệp liên quan:**
- `steps/step-04-present.md`

**Điều kiện thoát:** User có báo cáo đầy đủ.

## Đầu Ra Workflow

- Báo cáo code review actionable.

<!-- vbk-wm: 717a6f0475080977 · baa80a77 -->
