# Bước 8: Đóng Task – Đánh Dấu [x]

## Mục Tiêu

CHỈ đánh dấu task hoàn thành khi MỌI gate pass. Không gian dối.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Nếu BẤT KỲ validation gate fail → KHÔNG tick checkbox, sửa lỗi trước.
- 🛑 KHÔNG BAO GIỜ tick task khi test chưa thực sự tồn tại + pass.

## Trình Tự Hành Động

### 1. Validation gates

Test cho task này TỒN TẠI và PASS 100%.
Triển khai khớp CHÍNH XÁC mô tả task – không thừa, không thiếu.
Mọi AC liên quan task đã đáp ứng.
Full regression PASS.

### 2. Xử lý review follow-up (nếu áp dụng)

Task có prefix `[AI-Review]`: trích severity + description + AC/file liên quan.
Tick checkbox tại 'Tasks/Subtasks → Review Follow-ups (AI)'.
Tìm action item tương ứng tại 'Senior Developer Review (AI) → Action Items', tick `[x]` với mô tả khớp.
Thêm vào Dev Agent Record → Completion Notes: '✅ Đã xử lý phát hiện review [{severity}]: {description}'.

### 3. Tick task + cập nhật metadata

Tick `[x]` cho task + tất cả subtask.
Cập nhật File List với MỌI file mới/sửa/xóa (đường dẫn tương đối repo root).
Thêm Completion Note vào Dev Agent Record (mô tả thực sự đã làm + đã test).

### 4. Cập nhật Change Log nếu review continuation

Nếu `resolved_review_items` không rỗng: ghi 'Đã xử lý phát hiện đánh giá code – {n} mục đã giải quyết (Ngày: {date}).'

### 5. Lưu story file + quyết định bước kế

Nếu còn task chưa tick → quay lại step-05.
Nếu hết task → sang step-09.

## Cập Nhật Frontmatter Artifact

- Story file: tick `[x]` task + subtask, update File List, Dev Agent Record.

## Tiêu Chí Hoàn Tất Bước

- [ ] Task hiện tại đóng đầy đủ với mọi gate pass.
- [ ] File List + Dev Agent Record được cập nhật chính xác.

<!-- vbk-wm: 717a6f0475080977 · 1347572e -->
