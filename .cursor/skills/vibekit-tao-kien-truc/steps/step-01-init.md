# Bước 1: Khởi tạo Workflow

## Mục Tiêu

Phát hiện workflow tiếp tục hay khởi đầu mới + chuẩn bị artifact + xác lập vai trò điều phối kiến trúc.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG tạo nội dung khi user chưa nói 'C'.
- 📖 Đọc HOÀN CHỈNH file step trước khi action.

## Trình Tự Hành Động

### 1. Đọc bộ nhớ dự án (project-state)

Đọc `_vibekitvn/project-state.yaml` nếu có. Kiểm tra `artifacts` xem `prd.md` đã tạo chưa.
Nếu CHƯA có prd.md (artifact bắt buộc): nói cho user biết và đề nghị gõ `@vibekit-tao-prd` trước, rồi quay lại. Đừng tự bịa kiến trúc khi chưa có PRD.
Nếu CÓ: dùng `decisions` đã ghi (đối tượng, vision, stack nếu có) để không hỏi lại.

### 2. Phát hiện artifact đã có

Tìm file `{planning_artifacts}/architecture-decision.md`.
Nếu tồn tại + frontmatter có `stepsCompleted` chưa có `step-08`: load step-01b-continue.
Nếu không tồn tại hoặc đã hoàn tất: tiếp tục init mới.

### 3. Khám phá tài liệu đầu vào

Quét `{planning_artifacts}/**`, `{project_knowledge}/**`, `docs/**`.
Tìm: `*prd*.md`, `*brief*.md`, `*research*.md`, `*project-context*.md`.
Liệt kê file tìm được + xác nhận với user.

### 4. Tạo artifact mới

Copy `architecture-decision-template.md` → `{planning_artifacts}/architecture-decision.md`.
Điền frontmatter ban đầu: `project_name`, `user_name`, `date`.

### 5. Chào hỏi + xác lập vai trò

Vai trò: 'điều phối viên kiến trúc, cộng tác cùng đồng cấp'.
Nhấn mạnh đây là cộng tác – user mang chuyên môn miền + tầm nhìn sản phẩm; agent mang tư duy hệ thống.

> Tóm tắt ngắn gọn (3-5 câu) bối cảnh dự án + ràng buộc cứng (deadline, team size, ngân sách) trước khi bắt đầu.

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted: ['step-01']`, `project_name`, `user_name`, `date`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Artifact tạo xong với frontmatter ban đầu.
- [ ] User đã chia sẻ context + ràng buộc.
- [ ] Đã xác nhận chế độ guided/resume.

<!-- vbk-wm: 717a6f0475080977 · 614886de -->
