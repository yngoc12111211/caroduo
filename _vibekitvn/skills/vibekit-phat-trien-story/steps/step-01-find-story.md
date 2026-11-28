# Bước 1: Tìm Story Sẵn Sàng

## Mục Tiêu

Xác định story_path + story_key. Ưu tiên `sprint-status.yaml`; fallback sang user input hoặc tìm file trong implementation_artifacts.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG đoán story – phải đọc đầy đủ sprint-status.yaml từ đầu đến cuối.
- 📖 Đọc story file HOÀN CHỈNH ngay khi xác định, không đọc một phần.
- 🚫 Bỏ qua key dạng `epic-X` hoặc `epic-X-retrospective`.

## Trình Tự Hành Động

### 1. Đọc bộ nhớ dự án (project-state)

Đọc `_vibekitvn/project-state.yaml` nếu có. Kiểm tra `artifacts` xem `architecture.md` đã tạo chưa.
Nếu CHƯA có architecture.md (artifact bắt buộc): nói cho user biết và đề nghị gõ `@vibekit-tao-kien-truc` trước. Code mà chưa có kiến trúc dễ đi sai hướng.
Nếu CÓ: dùng `decisions` (pattern, stack) làm ràng buộc khi code, không hỏi lại.

### 2. Nếu user cung cấp story_path

Dùng trực tiếp, đọc file HOÀN CHỈNH.
Trích story_key từ tên file hoặc metadata (vd `1-2-user-auth`).
Nhảy thẳng tới task_check (kiểm tra task chưa hoàn thành).

### 3. Nếu sprint-status.yaml tồn tại

Tải toàn bộ file – đọc theo thứ tự từ đầu đến cuối.
Phân tích section `development_status` đầy đủ.
Tìm story đầu tiên có `status: ready-for-dev` VÀ key khớp pattern `số-số-tên` (KHÔNG phải epic).
Nếu không tìm thấy: hiển thị menu 4 lựa chọn (1: create-story / 2: validate-create-story / 3: nhập path / 4: xem trạng thái).

### 4. Nếu sprint-status.yaml KHÔNG tồn tại

Quét `{implementation_artifacts}` theo pattern `*-*-*.md`.
Đọc Status section của từng file để tìm `ready-for-dev`.
Nếu không có: menu 3 lựa chọn (1/2/3 như trên, không có '4' vì không có file sprint-status).

### 5. Kiểm tra task chưa hoàn thành

Phân tích section: Story, Acceptance Criteria, Tasks/Subtasks, Dev Notes, Dev Agent Record, File List, Change Log, Status.
Xác định task chưa tick `[ ]` đầu tiên.
Nếu không còn task chưa tick → nhảy sang step-09 (Hoàn tất).

## Cập Nhật Frontmatter Artifact

- Không cập nhật frontmatter ở bước này (chưa modify story file).

## Tiêu Chí Hoàn Tất Bước

- [ ] Có `story_path` + `story_key` xác định.
- [ ] Đã đọc HOÀN CHỈNH story file.
- [ ] Đã xác định task đầu tiên cần làm.

<!-- vbk-wm: 717a6f0475080977 · e92171f7 -->
