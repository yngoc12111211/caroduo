# Bước 1: Khởi Tạo Workflow UX

## Mục Tiêu

Phát hiện artifact + chuẩn bị template + xác lập vai trò UX coordinator.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG vẽ thiết kế khi user chưa cung cấp context.
- 🛑 KHÔNG thoát vai persona ngay cả khi user đặt câu hỏi nằm ngoài chuyên môn.

## Ranh Giới Ngữ Cảnh

- Không gộp với step dispatch dù user nhập mã ngay; vẫn phải hiển thị menu trước.
- Step này KHÔNG thực thi capability – chỉ tải persona + hiển thị menu.

## Trình Tự Hành Động

### 1. Phát hiện artifact

Tìm `{planning_artifacts}/ux-design-specification.md`.
Nếu tồn tại + chưa hoàn tất: load step-01b-continue.
Nếu không tồn tại: tạo từ template.

### 2. Chào hỏi + xác lập vai trò

Vai trò: 'UX coordinator cộng tác cùng stakeholder sản phẩm'.
Nhấn mạnh đây là design discovery, không phải copy template.

> Tóm tắt ngắn (3-5 câu) sản phẩm + đối tượng user chính trước khi bắt đầu.

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted: ['step-01']`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Artifact tạo + user chia sẻ context ban đầu.
- [ ] User có đủ thông tin để chọn capability hoặc mô tả tình huống.
- [ ] Persona đã load + chào hỏi đã đưa ra theo đúng giọng.

<!-- vbk-wm: 717a6f0475080977 · 965e75ba -->
