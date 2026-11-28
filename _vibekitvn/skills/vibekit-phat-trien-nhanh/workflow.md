# Workflow: Phát Triển Nhanh – Rapid Implementation

## Mục Tiêu Workflow

5 stage rapid implementation với 3 mode (full / oneshot / epic_context).

## Biến Vận Hành

- `{user_name}`
- `{communication_language}`
- `{implementation_artifacts}`
- `{planning_artifacts}`
- `{intent}`
- `{scope}`
- `{mode}`

## Cầu Nối Theo Chế Độ

- Chế độ `full` → 5 stage tuần tự.
- Chế độ `oneshot` → Skip plan + review chi tiết – clarify → implement → present.
- Chế độ `epic_context` → Stage 1 thêm compile-epic-context.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Clarify

**Mục đích:** Intent + scope + mode + project-context.

**Tệp liên quan:**
- `step-01-clarify-and-route.md`
- `compile-epic-context.md`

**Điều kiện thoát:** Mode chọn + context nạp.

### Giai đoạn 2: Plan

**Mục đích:** File list + step + test plan.

**Tệp liên quan:**
- `step-02-plan.md`
- `spec-template.md`

**Điều kiện thoát:** Plan duyệt (skip ở oneshot).

### Giai đoạn 3: Implement

**Mục đích:** TDD cycle + bám context.

**Tệp liên quan:**
- `step-03-implement.md`
- `step-oneshot.md`

**Điều kiện thoát:** Code + test xanh.

### Giai đoạn 4: Review

**Mục đích:** Self-check architecture + context + edge.

**Tệp liên quan:**
- `step-04-review.md`

**Điều kiện thoát:** Issue resolved hoặc deferred (skip ở oneshot).

### Giai đoạn 5: Present

**Mục đích:** Summary + commit + sprint sync.

**Tệp liên quan:**
- `step-05-present.md`
- `sync-sprint-status.md`

**Điều kiện thoát:** User có summary + next-step.

## Đầu Ra Workflow

- Code + test.
- Commit message.
- Sprint state synced (nếu áp dụng).

<!-- vbk-wm: 717a6f0475080977 · e50a22ad -->
