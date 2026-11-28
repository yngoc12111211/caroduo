# Workflow: Gỡ Rối – Chẩn Đoán Lỗi & Rollback An Toàn

## Mục Tiêu Workflow

Dẫn dắt non-tech vibe coder từ trạng thái "app đang lỗi" về "app xanh + commit checkpoint" hoặc "rolled back an toàn" trong < 30 phút, với mọi thay đổi đều có git snapshot để undo.

## Biến Vận Hành

- `{project_name}`
- `{user_name}`
- `{communication_language}`
- `{document_output_language}`
- `{user_skill_level}`
- `{output_folder}`
- `{implementation_artifacts}`

## Cầu Nối Theo Chế Độ

- Chế độ `quick-fix` → step-01 → step-04 → step-05 (top 1) → step-06 → step-07 → step-08
- Chế độ `deep-debug` → step-01 → step-02 → step-03 → step-04 → step-05 → step-06 → step-07 → step-08
- Chế độ `recovery` → step-01 → step-02 → step-08 (rollback only)

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Tiếp nhận lỗi & phân loại

**Mục đích:** Đọc đầy đủ error, phân loại, thu thập môi trường, chọn mode.

**Tệp liên quan:**
- `steps/step-01-tiep-nhan-loi.md`

**Điều kiện thoát:** Đã có error đầy đủ + mode đã chọn + debug-session.md đã tạo.

### Giai đoạn 2: Tải ngữ cảnh

**Mục đích:** Đọc file + git log + recent diff để hiểu state hiện tại.

**Tệp liên quan:**
- `steps/step-02-tai-ngu-canh.md`

**Điều kiện thoát:** Đã đọc file thật, không đoán mò.

### Giai đoạn 3: Tái hiện lỗi

**Mục đích:** Reproduce lỗi tại chỗ + đo độ ổn định.

**Tệp liên quan:**
- `steps/step-03-tai-hien-loi.md`

**Điều kiện thoát:** Lỗi reproduced (hoặc skip có lý do).

### Giai đoạn 4: Phân tích root cause

**Mục đích:** 1-3 hypothesis có bằng chứng.

**Tệp liên quan:**
- `steps/step-04-phan-tich-root-cause.md`

**Điều kiện thoát:** Có hypothesis xếp hạng confidence.

### Giai đoạn 5: Đề xuất 3 fix

**Mục đích:** 3 fix theo confidence × an toàn × thời gian.

**Tệp liên quan:**
- `steps/step-05-de-xuat-3-fix.md`

**Điều kiện thoát:** User đã chọn fix.

### Giai đoạn 6: Áp dụng fix

**Mục đích:** Snapshot + apply + ghi diff.

**Tệp liên quan:**
- `steps/step-06-ap-dung-fix.md`

**Điều kiện thoát:** Fix đã áp dụng + diff đã ghi.

### Giai đoạn 7: Kiểm thử

**Mục đích:** Reproduce + smoke + regression test.

**Tệp liên quan:**
- `steps/step-07-kiem-thu.md`

**Điều kiện thoát:** Quyết định: thành công / fix tiếp / rollback.

### Giai đoạn 8: Checkpoint hoặc rollback

**Mục đích:** Commit checkpoint hoặc rollback an toàn + tổng kết.

**Tệp liên quan:**
- `steps/step-08-checkpoint-rollback.md`

**Điều kiện thoát:** Project ở trạng thái xanh-commit hoặc xanh-rollback hoặc partial-có-ghi-chú.

## Xử Lý Lỗi Trong Workflow

- **Stack trace không đủ** → Yêu cầu paste full trước khi tiếp tục.
- **Không có git** → Cảnh báo + đề xuất `git init` trước khi áp dụng fix.
- **3 lần fix fail** → BẮT BUỘC chuyển mode recovery, đi step 8 rollback.
- **Command destructive** → STOP – yêu cầu user gõ 'CONFIRM' rõ ràng.

## Đầu Ra Workflow

- {output_folder}/debug-sessions/<timestamp>-<error-slug>.md
- Git commit checkpoint (nếu fix ăn)
- Git stash hoặc reset (nếu rollback)

<!-- vbk-wm: 717a6f0475080977 · 21482141 -->
