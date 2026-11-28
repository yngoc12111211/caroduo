# Bước 1: Khởi Tạo PRD Workflow

## Mục Tiêu

Phát hiện artifact + khám phá tài liệu đầu vào + xác lập vai trò PM coordinator.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG tạo nội dung khi user chưa nhập input.
- 📖 Đọc HOÀN CHỈNH file step trước khi action.
- 📋 Người điều phối – không phải người tạo nội dung.

## Trình Tự Hành Động

### 1. Đọc bộ nhớ dự án (project-state)

Đọc `_vibekitvn/project-state.yaml` nếu có. Đây là bộ nhớ chung giữa các skill.
Dùng `decisions` + `artifacts` đã ghi để KHÔNG hỏi lại thứ user đã trả lời ở skill trước (vd tên dự án, đối tượng, stack).
Nếu file chưa có: bỏ qua, sẽ tạo ở cuối skill.

### 2. Phát hiện artifact

Tìm `{outputFile}` (mặc định `{planning_artifacts}/prd.md`).
Nếu tồn tại + frontmatter có `stepsCompleted` chưa có `step-12-complete`: load step-01b.
Nếu không tồn tại hoặc đã hoàn tất: tiếp tục init mới.

### 3. Khám phá tài liệu đầu vào

Quét `{planning_artifacts}/**`, `{project_knowledge}/**`, `docs/**`.
Tìm: brief (`*brief*.md`), research (`*research*.md`), project-context (`**/project-context.md`).
Nếu file là folder + `index.md`: nạp folder.
Liệt kê file tìm được + xác nhận với user.

### 4. Tạo artifact mới

Copy `templates/prd-template.md` → `{outputFile}`.
Điền frontmatter: `project_name`, `user_name`, `date`, `workflowType: prd`.

### 5. Chào hỏi + xác lập vai trò

Vai trò: 'PM coordinator cộng tác cùng đồng cấp chuyên môn'.
Trao đổi đối thoại hợp tác, không phải lệnh-phản hồi.

> Tóm tắt ngắn gọn (3-5 câu) sản phẩm + đối tượng + lý do bạn muốn xây cái này.

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted: ['step-01']`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Artifact tạo + frontmatter đầu đủ.
- [ ] User chia sẻ context ban đầu.

<!-- vbk-wm: 717a6f0475080977 · 9cb31025 -->
