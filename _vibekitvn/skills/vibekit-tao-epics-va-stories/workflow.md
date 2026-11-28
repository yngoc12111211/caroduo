# Workflow: Tạo Epic & Story List – Phân Rã Yêu Cầu

## Mục Tiêu Workflow

4 stage decompose PRD thành backlog: validate → design epics → create stories → final validation.

## Biến Vận Hành

- `{user_name}`
- `{planning_artifacts}`
- `{implementation_artifacts}`
- `{epic_count}`
- `{story_count}`

## Cầu Nối Theo Chế Độ

- Chế độ `full` → 4 stage tuần tự.
- Chế độ `incremental` → Skip 1+2, đi thẳng 3 cho 1 epic.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Validate

**Mục đích:** PRD + architecture đầy đủ.

**Tệp liên quan:**
- `steps/step-01-validate-prerequisites.md`

**Điều kiện thoát:** Critical prerequisite OK.

### Giai đoạn 2: Design Epics

**Mục đích:** 3-7 epic theme + AC.

**Tệp liên quan:**
- `steps/step-02-design-epics.md`

**Điều kiện thoát:** Epic grouping duyệt.

### Giai đoạn 3: Create Stories

**Mục đích:** 5-15 story / epic + INVEST.

**Tệp liên quan:**
- `steps/step-03-create-stories.md`

**Điều kiện thoát:** Story list duyệt.

### Giai đoạn 4: Final Validation

**Mục đích:** Coverage + dependency + sprint-fit + file.

**Tệp liên quan:**
- `steps/step-04-final-validation.md`
- `templates/epics-template.md`

**Điều kiện thoát:** File saved + next-step suggestion.

## Đầu Ra Workflow

- epics-and-stories.md với coverage + dependency + sprint estimate.

<!-- vbk-wm: 717a6f0475080977 · f0f00b41 -->
