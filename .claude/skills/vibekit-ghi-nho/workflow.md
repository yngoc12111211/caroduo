# Workflow: Ghi Nhớ Phiên - Session Checkpoint

## Mục Tiêu Workflow

3 step: quét phiên → quét artifact → ghi checkpoint.

## Biến Vận Hành

- `{user_name}`
- `{communication_language}`
- `{planning_artifacts}`
- `{implementation_artifacts}`

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Quét Phiên

**Mục đích:** Thu thập thông tin phiên.

**Tệp liên quan:**
- `step-01-quet-phien.md`

**Điều kiện thoát:** done/in_progress/active_files/decisions/next_steps đã xác định.

### Giai đoạn 2: Quét Artifact

**Mục đích:** Liệt kê artifacts.

**Tệp liên quan:**
- `step-02-quet-artifact.md`

**Điều kiện thoát:** artifact_refs đã xác định.

### Giai đoạn 3: Ghi Checkpoint

**Mục đích:** Ghi session-state.md + confirm.

**Tệp liên quan:**
- `step-03-viet-checkpoint.md`

**Điều kiện thoát:** session-state.md tồn tại, confirmation in.

## Đầu Ra Workflow

- {planning_artifacts}/session-state.md

<!-- vbk-wm: 717a6f0475080977 · 976f98ec -->
