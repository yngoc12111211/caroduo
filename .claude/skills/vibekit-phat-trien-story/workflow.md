# Workflow: Phát Triển Story – Triển Khai Story Theo Spec

## Mục Tiêu Workflow

Triển khai story theo TDD, đảm bảo DoD thoả mãn trước khi đánh dấu sang `review`. Không tự sáng tạo ngoài story spec.

## Biến Vận Hành

- `{project_name}`
- `{user_name}`
- `{communication_language}`
- `{document_output_language}`
- `{user_skill_level}`
- `{implementation_artifacts}`
- `{story_path}`
- `{story_key}`
- `{sprint_status}`
- `{review_continuation}`
- `{current_sprint_status}`

## Cầu Nối Theo Chế Độ

- Chế độ `full_dev` → Chạy step-01 → step-10 tuần tự.
- Chế độ `review_continuation` → step-01 → 03 phát hiện review → ưu tiên `[AI-Review]` task ở step-05.
- Chế độ `manual_path` → step-01 dùng story_path do user cung cấp, bỏ sprint discovery.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Tìm story

**Mục đích:** Xác định story_path + story_key.

**Tệp liên quan:**
- `steps/step-01-find-story.md`

**Điều kiện thoát:** Có story_path + story_key + task đầu tiên xác định.

### Giai đoạn 2: Tải context

**Mục đích:** project-context + Dev Notes.

**Tệp liên quan:**
- `steps/step-02-load-context.md`

**Điều kiện thoát:** Context đã sẵn sàng.

### Giai đoạn 3: Detect review

**Mục đích:** review_continuation true/false.

**Tệp liên quan:**
- `steps/step-03-detect-review.md`

**Điều kiện thoát:** Đã có pending_review_items.

### Giai đoạn 4: Mark in-progress

**Mục đích:** Đồng bộ sprint-status.

**Tệp liên quan:**
- `steps/step-04-mark-in-progress.md`

**Điều kiện thoát:** Sprint state = in-progress hoặc no-sprint-tracking.

### Giai đoạn 5: Implement

**Mục đích:** TDD red-green-refactor cho từng task.

**Tệp liên quan:**
- `steps/step-05-implement-task.md`

**Điều kiện thoát:** Task code + test xanh.

### Giai đoạn 6: Test toàn diện

**Mục đích:** Unit + integration + E2E + edge case.

**Tệp liên quan:**
- `steps/step-06-write-tests.md`

**Điều kiện thoát:** Test bao phủ đầy đủ.

### Giai đoạn 7: Validation

**Mục đích:** Full suite + lint + AC.

**Tệp liên quan:**
- `steps/step-07-run-validation.md`

**Điều kiện thoát:** Mọi test + lint PASS.

### Giai đoạn 8: Đóng task

**Mục đích:** Tick `[x]` task khi mọi gate pass.

**Tệp liên quan:**
- `steps/step-08-close-task.md`

**Điều kiện thoát:** Task đóng + File List + Dev Agent Record cập nhật. Quay lại step-05 nếu còn task.

### Giai đoạn 9: Hoàn tất story

**Mục đích:** DoD + Status=review + sprint sync.

**Tệp liên quan:**
- `steps/step-09-complete-story.md`
- `checklist.md`

**Điều kiện thoát:** Story Status=review, sprint-status đồng bộ.

### Giai đoạn 10: Bàn giao

**Mục đích:** Tóm tắt + giải thích + next step.

**Tệp liên quan:**
- `steps/step-10-handoff.md`

**Điều kiện thoát:** User đã có thông tin đầy đủ, đề xuất next step phù hợp.

## Xử Lý Lỗi Trong Workflow

- **HALT condition gặp giữa chừng** → Ghi log nguyên nhân + trạng thái hiện tại vào Dev Agent Record, sau đó DỪNG. KHÔNG cố gắng tiếp.

## Đầu Ra Workflow

- Code + test mới.
- Story file đóng (Status=review).
- Sprint-status.yaml đồng bộ (nếu có).
- Tóm tắt + next-step suggestion.

<!-- vbk-wm: 717a6f0475080977 · 83dc61eb -->
