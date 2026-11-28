# Workflow: Động Não (Brainstorming)

## Mục Tiêu Workflow

Điều phối 4 stage để biến vấn đề mở thành 50-100 ý tưởng phân loại + 3-5 ý tưởng hứa hẹn kèm action items.

## Biến Vận Hành

- `{user_name}`
- `{communication_language}`
- `{document_output_language}`
- `{output_folder}`
- `{user_skill_level}`
- `{project_name}`
- `{date}`
- `{brainstorming_session_output_file}`
- `{context_file}`

## Cầu Nối Theo Chế Độ

- Chế độ `guided` → Đầy đủ 4 stage, dừng tương tác ở mỗi điểm chuyển.
- Chế độ `yolo` → Tự chọn approach (step-02b), không hỏi giữa chừng, sinh ý tưởng đến mục tiêu rồi tổ chức.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Thiết Lập

**Mục đích:** Phát hiện phiên cũ, thu thập chủ đề, chọn approach.

**Tệp liên quan:**
- `steps/step-01-session-setup.md`
- `steps/step-01b-continue.md`
- `template.md`

**Điều kiện thoát:** Đã có session_topic + selected_approach.

### Giai đoạn 2: Chọn Kỹ Thuật

**Mục đích:** Người dùng chọn / AI khuyến nghị / random / progressive.

**Tệp liên quan:**
- `steps/step-02a-user-selected.md`
- `steps/step-02b-ai-recommended.md`
- `steps/step-02c-random-selection.md`
- `steps/step-02d-progressive-flow.md`
- `brain-methods.csv`

**Điều kiện thoát:** Đã chọn ≥ 1 kỹ thuật và ghi vào techniques_used.

### Giai đoạn 3: Sinh Ý Tưởng

**Mục đích:** Chạy kỹ thuật, áp dụng giao thức chống thiên kiến, đạt ≥ 50 ý tưởng.

**Tệp liên quan:**
- `steps/step-03-technique-execution.md`

**Điều kiện thoát:** ≥ 50 ý tưởng đã được ghi vào artifact.

### Giai đoạn 4: Tổ Chức

**Mục đích:** Nhóm theo chủ đề, chọn ý tưởng hứa hẹn, ghi action items.

**Tệp liên quan:**
- `steps/step-04-idea-organization.md`

**Điều kiện thoát:** 3-5 ý tưởng được chọn + skill kế tiếp đề xuất.

## Xử Lý Lỗi Trong Workflow

- **Đứt mạch giữa phiên (mất kết nối, người dùng dừng)** → Frontmatter `stepsCompleted` giữ trạng thái – step-01b-continue đọc và phục hồi.
- **Ý tưởng trùng lặp ≥ 30%** → Trigger giao thức chống thiên kiến: chuyển kỹ thuật và miền sáng tạo.

## Đầu Ra Workflow

- Artifact markdown có frontmatter trạng thái + 50-100 ý tưởng + 3-5 promoted.

<!-- vbk-wm: 717a6f0475080977 · f0f6f855 -->
