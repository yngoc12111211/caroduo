# Workflow: Lội Ngược Dòng – Thử Thách PRFAQ

## Mục Tiêu Workflow

Điều phối 5 stage để biến ý tưởng thô thành PRFAQ đã được kiểm thử qua 5 trục đánh giá.

## Biến Vận Hành

- `{user_name}`
- `{communication_language}`
- `{document_output_language}`
- `{planning_artifacts}`
- `{project_knowledge}`
- `{project_name}`
- `{user_skill_level}`
- `{mode}`
- `{concept_type}`

## Cầu Nối Theo Chế Độ

- Chế độ `guided` → Đầy đủ 5 stage với phản biện chặt mỗi điểm chuyển.
- Chế độ `headless` → Tự sinh draft từ input đủ 4 yếu tố, sau đó vào stage 2 để review.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Khởi Tạo

**Mục đích:** Làm rõ Khách hàng-Vấn đề, phân loại concept, chạy artifact + web research.

**Tệp liên quan:**
- `SKILL.md`
- `agents/artifact-analyzer.md`
- `agents/web-researcher.md`
- `assets/prfaq.template.md`

**Điều kiện thoát:** Đủ 4 yếu tố bắt buộc + tóm lược ngữ cảnh từ subagent.

### Giai đoạn 2: Press Release

**Mục đích:** Soạn + áp 5 bài kiểm tra phản biện.

**Tệp liên quan:**
- `references/press-release.md`

**Điều kiện thoát:** Pass cả 5 bài hoặc có coaching note giải thích bỏ qua.

### Giai đoạn 3: Customer FAQ

**Mục đích:** ≥ 10 câu hỏi từ ≥ 3 chân dung, ≥ 80% câu trả lời mạnh.

**Tệp liên quan:**
- `references/customer-faq.md`

**Điều kiện thoát:** Đạt ngưỡng câu trả lời mạnh.

### Giai đoạn 4: Internal FAQ

**Mục đích:** ≥ 12 câu hỏi từ ≥ 4 nhóm chủ đề, top 3 risks có mitigation.

**Tệp liên quan:**
- `references/internal-faq.md`

**Điều kiện thoát:** Risk matrix + unit economics ước lượng.

### Giai đoạn 5: Verdict

**Mục đích:** Tính điểm 5 trục, quyết GO/REVISE/STOP, sinh distillate nếu GO.

**Tệp liên quan:**
- `references/verdict.md`

**Điều kiện thoát:** Verdict + next action rõ ràng.

## Xử Lý Lỗi Trong Workflow

- **Artifact bị xoá giữa chừng** → Phát hiện, hỏi người dùng restore từ git hay tạo mới.
- **Mode đổi giữa chừng (guided ↔ headless)** → Cho phép, ghi vào coaching note thay đổi context.

## Đầu Ra Workflow

- PRFAQ markdown ~15 trang.
- Distillate markdown nếu verdict=GO.
- Coaching notes nhúng từng stage cho audit về sau.

<!-- vbk-wm: 717a6f0475080977 · 39d702ea -->
