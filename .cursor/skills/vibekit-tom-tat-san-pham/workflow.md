# Workflow: Tạo Tóm Tắt Sản Phẩm (Product Brief)

## Mục Tiêu Workflow

Điều phối 5 stage để biến ý tưởng thô thành Product Brief đã được phản biện và sẵn dùng cho PRD.

## Biến Vận Hành

- `{user_name}`
- `{communication_language}`
- `{document_output_language}`
- `{planning_artifacts}`
- `{project_knowledge}`
- `{user_skill_level}`
- `{mode}`

## Cầu Nối Theo Chế Độ

- Chế độ `guided` → Đầy đủ 5 stage, tương tác từng bước.
- Chế độ `yolo` → Bỏ stage 3, đi 1 → 2 → 4 → 5.
- Chế độ `autonomous` → Headless, không tương tác, vẫn đi đủ 1 → 2 → 4 → 5.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Hiểu Mục Tiêu

**Mục đích:** Làm rõ trọng tâm brief trước khi tốn token quét tài liệu.

**Tệp liên quan:**
- `SKILL.md`

**Điều kiện thoát:** Đã có product intent summary và biết loại brief.

### Giai đoạn 2: Khám Phá Ngữ Cảnh

**Mục đích:** Subagent fan-out đọc tài liệu nội bộ + web research.

**Tệp liên quan:**
- `prompts/contextual-discovery.md`
- `agents/artifact-analyzer.md`
- `agents/web-researcher.md`

**Điều kiện thoát:** Đã có dữ kiện hợp nhất + danh sách gap.

### Giai đoạn 3: Khai Vấn Có Hướng Dẫn

**Mục đích:** Lấp gap bằng câu hỏi đánh trúng đích (skip nếu yolo/autonomous).

**Tệp liên quan:**
- `prompts/guided-elicitation.md`

**Điều kiện thoát:** Đủ dữ kiện cho 4 nhóm chủ đề: vision, user, market, scope.

### Giai đoạn 4: Soạn Nháp & Phản Biện

**Mục đích:** Draft brief + 2 reviewer phản biện song song.

**Tệp liên quan:**
- `prompts/draft-and-review.md`
- `agents/skeptic-reviewer.md`
- `agents/opportunity-reviewer.md`
- `resources/brief.template.md`

**Điều kiện thoát:** Draft đã phản hồi mọi critical_gaps và untapped_value.

### Giai đoạn 5: Hoàn Thiện

**Mục đích:** Polish + xuất artifact + sinh distillate.

**Tệp liên quan:**
- `prompts/finalize.md`

**Điều kiện thoát:** Brief, distillate, session log đã lưu vào {planning_artifacts}.

## Xử Lý Lỗi Trong Workflow

- **Mất kết nối subagent** → Áp dụng graceful degradation: đọc 1-2 file core, vài web query inline.
- **Reviewer trả JSON lỗi** → Re-prompt 1 lần; nếu fail tiếp, log cảnh báo và bỏ qua reviewer đó.
- **Người dùng đổi mode giữa chừng** → Cho phép, ghi vào session.yaml; nếu đổi sang autonomous thì xác nhận bằng câu hỏi cuối cùng.

## Đầu Ra Workflow

- Product Brief markdown tại {planning_artifacts}.
- Distillate kèm theo.
- Session log YAML.

<!-- vbk-wm: 717a6f0475080977 · c88a94d2 -->
