# Workflow: Tạo Story – Story File với Đầy Đủ Ngữ Cảnh

## Mục Tiêu Workflow

6 stage tạo story file đầy đủ ngữ cảnh: discovery → validation → context compilation → AC → tasks → quality.

## Biến Vận Hành

- `{user_name}`
- `{story_key}`
- `{epic_key}`
- `{implementation_artifacts}`
- `{planning_artifacts}`
- `{project_knowledge}`

## Cầu Nối Theo Chế Độ

- Chế độ `next_in_sprint` → Tìm story_key tiếp theo từ sprint-status.
- Chế độ `manual_id` → Skip discovery, dùng identifier user đưa.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Discovery

**Mục đích:** story_key + sources.

**Tệp liên quan:**
- `steps/step-01-discovery.md`
- `discover-inputs.md`

**Điều kiện thoát:** story_key + source paths.

### Giai đoạn 2: Validation

**Mục đích:** Prerequisite check.

**Tệp liên quan:**
- `steps/step-02-validation.md`

**Điều kiện thoát:** Critical prerequisite có hoặc đề xuất tạo.

### Giai đoạn 3: Context Compilation

**Mục đích:** Dev Notes từ artifact.

**Tệp liên quan:**
- `steps/step-03-context-compilation.md`

**Điều kiện thoát:** Dev Notes 5-7 sub-section.

### Giai đoạn 4: AC Drafting

**Mục đích:** Given-When-Then đo được.

**Tệp liên quan:**
- `steps/step-04-ac-drafting.md`

**Điều kiện thoát:** 3-7 AC user duyệt.

### Giai đoạn 5: Tasks

**Mục đích:** 5-10 task ≤ 1 ngày.

**Tệp liên quan:**
- `steps/step-05-tasks-decomposition.md`

**Điều kiện thoát:** Task plan TDD-friendly.

### Giai đoạn 6: Quality Check

**Mục đích:** DoD + file create + sprint sync.

**Tệp liên quan:**
- `steps/step-06-quality-check.md`
- `checklist.md`
- `template.md`

**Điều kiện thoát:** Story file ready-for-dev + sprint synced.

## Đầu Ra Workflow

- Story file đầy đủ ngữ cảnh.
- Sprint-status synced.

<!-- vbk-wm: 717a6f0475080977 · 9fb631c6 -->
