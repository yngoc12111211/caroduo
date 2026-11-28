# Workflow: Đánh Giá Thiết Kế (Design Review)

## Mục Tiêu Workflow

Review artifact thiết kế qua rubric 7 chiều có evidence + quick wins + issue triage + strengths to keep, output báo cáo markdown cố định.

## Biến Vận Hành

- `{design_review_artifact}`
- `{design_review_audience}`
- `{design_review_intent}`
- `{planning_artifacts}`

## Cầu Nối Theo Chế Độ

- Chế độ `full` → 6 stage đầy đủ.
- Chế độ `quick` → bỏ stage 4 (triage) + chỉ chấm 3 chiều ở stage 3.
- Chế độ `comparative` → 2× stage 3 (chấm A và B song song) + bảng so sánh ở stage 6.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Intake

**Mục đích:** Hỏi 3 câu định hướng + chọn mode.

**Tệp liên quan:**
- `steps/step-01-intake.md`

**Điều kiện thoát:** Đủ artifact + audience + intent + mode.

### Giai đoạn 2: Capture

**Mục đích:** Snapshot artifact để có evidence.

**Tệp liên quan:**
- `steps/step-02-capture.md`

**Điều kiện thoát:** Snapshot có sẵn.

### Giai đoạn 3: Score

**Mục đích:** Chấm 7 chiều với evidence.

**Tệp liên quan:**
- `steps/step-03-score.md`
- `references/dimension-rubric.md`

**Điều kiện thoát:** Tổng /70 + bảng điểm.

### Giai đoạn 4: Triage

**Mục đích:** Phân loại Critical/Important/Polish.

**Tệp liên quan:**
- `steps/step-04-triage.md`

**Điều kiện thoát:** Findings có nhãn.

### Giai đoạn 5: Quick Wins

**Mục đích:** 3 fix 5 phút lift điểm.

**Tệp liên quan:**
- `steps/step-05-quick-wins.md`

**Điều kiện thoát:** 3 Quick Wins viết theo template.

### Giai đoạn 6: Output

**Mục đích:** Render báo cáo markdown.

**Tệp liên quan:**
- `steps/step-06-output.md`
- `references/output-template.md`

**Điều kiện thoát:** File báo cáo lưu ở planning_artifacts/design-review/.

## Đầu Ra Workflow

- Báo cáo markdown 7 chiều với evidence + Quick Wins + Issues + Strengths.

<!-- vbk-wm: 717a6f0475080977 · c423c147 -->
