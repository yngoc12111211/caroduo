# Workflow: Tạo Quyết Định Kiến Trúc

## Mục Tiêu Workflow

9 step tuần tự để xây tài liệu quyết định kiến trúc với rationale + trade-off đầy đủ.

## Biến Vận Hành

- `{user_name}`
- `{communication_language}`
- `{document_output_language}`
- `{planning_artifacts}`
- `{project_knowledge}`
- `{project_name}`
- `{project_type}`
- `{domain}`
- `{domain_complexity}`

## Cầu Nối Theo Chế Độ

- Chế độ `guided` → 9 step tuần tự.
- Chế độ `resume` → step-01b nạp lại trạng thái + nhảy đến step kế.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Init

**Mục đích:** Phát hiện artifact + tạo template + chào hỏi.

**Tệp liên quan:**
- `steps/step-01-init.md`
- `architecture-decision-template.md`

**Điều kiện thoát:** Artifact tạo + user chia sẻ context.

### Giai đoạn 2: Resume (conditional)

**Mục đích:** Nạp lại trạng thái nếu artifact dang dở.

**Tệp liên quan:**
- `steps/step-01b-continue.md`

**Điều kiện thoát:** Đã xác định step kế.

### Giai đoạn 3: Context

**Mục đích:** Nạp PRD/research + project_type + domain_complexity.

**Tệp liên quan:**
- `steps/step-02-context.md`
- `data/project-types.csv`
- `data/domain-complexity.csv`

**Điều kiện thoát:** Section bối cảnh đầy đủ.

### Giai đoạn 4: Starter

**Mục đích:** Chọn khung kiến trúc khởi đầu.

**Tệp liên quan:**
- `steps/step-03-starter.md`

**Điều kiện thoát:** 1 starter + trade-off được duyệt.

### Giai đoạn 5: Decisions

**Mục đích:** 5-7 quyết định trục cốt lõi.

**Tệp liên quan:**
- `steps/step-04-decisions.md`

**Điều kiện thoát:** Mọi quyết định trục đã duyệt + rationale.

### Giai đoạn 6: Patterns

**Mục đích:** Pattern cụ thể + anti-pattern.

**Tệp liên quan:**
- `steps/step-05-patterns.md`

**Điều kiện thoát:** 2-4 pattern có rationale + scope.

### Giai đoạn 7: Structure

**Mục đích:** Cây thư mục + module boundary + naming.

**Tệp liên quan:**
- `steps/step-06-structure.md`

**Điều kiện thoát:** Cấu trúc rõ tới depth 3.

### Giai đoạn 8: Validation

**Mục đích:** Cross-check PRD + NFR + risk.

**Tệp liên quan:**
- `steps/step-07-validation.md`

**Điều kiện thoát:** validation_status = pass HOẶC user chấp nhận risk.

### Giai đoạn 9: Complete

**Mục đích:** Đóng artifact + tóm tắt + next.

**Tệp liên quan:**
- `steps/step-08-complete.md`

**Điều kiện thoát:** Artifact status=complete.

## Đầu Ra Workflow

- Tài liệu quyết định kiến trúc.
- Risk register + open questions.

<!-- vbk-wm: 717a6f0475080977 · ab9ee7b4 -->
