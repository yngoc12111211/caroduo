# Bước E-1: Discovery & Format Detection

## Mục Tiêu

Hiểu rõ user muốn sửa gì + phát hiện PRD ở format nào + nạp validation report nếu có.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG sửa gì ở bước này.
- 📖 Đọc HOÀN CHỈNH file `data/prd-purpose.md` trước khi đề xuất.

## Trình Tự Hành Động

### 1. Tải chuẩn prd-purpose

Đọc `data/prd-purpose.md` đầy đủ – đây là kim chỉ nam đánh giá chất lượng PRD.

### 2. Hỏi đường dẫn PRD

Yêu cầu user cung cấp đường dẫn đến file PRD muốn sửa.

> Bạn muốn chỉnh PRD nào? Vui lòng cung cấp đường dẫn đến file PRD.md.

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 3. Verify file tồn tại + nạp

Check tồn tại; nếu không: đề xuất `vibekit-tao-prd` để tạo mới.
Đọc HOÀN CHỈNH frontmatter + body.

### 4. Phát hiện format

VIBEKIT: có frontmatter `stepsCompleted` + các section chuẩn (vision, success criteria, journeys, scope, functional, NFR …).
Legacy: thiếu frontmatter VIBEKIT hoặc dùng template khác.
Lưu `prd_format` (`vibekit` | `legacy`).

### 5. Tự phát hiện validation report

Quét cùng folder PRD để tìm `*validation*.md`, `*review*.md`, `*audit*.md`.
Nếu thấy: hỏi user có muốn dùng làm hướng dẫn không.
Nếu user cung cấp report path trực tiếp: nạp luôn.

### 6. Hỏi ý định sửa

Loại sửa (thêm tính năng / sửa AC / refine wording / cập nhật NFR / convert format)?
Mức độ thay đổi (minor / major / refactor)?
Có deadline không?

> Tóm tắt ngắn gọn ý định chỉnh sửa của bạn (3-5 câu).

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 7. Định tuyến

Nếu `prd_format == legacy`: load step-e-01b.
Nếu `prd_format == vibekit`: load step-e-02.

## Cập Nhật Frontmatter Artifact

- Chưa cập nhật PRD file.

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã có `prd_path` + `prd_format` + ý định sửa + (nếu có) validation report.
- [ ] Đã đọc đủ prd-purpose.

<!-- vbk-wm: 717a6f0475080977 · e7235685 -->
