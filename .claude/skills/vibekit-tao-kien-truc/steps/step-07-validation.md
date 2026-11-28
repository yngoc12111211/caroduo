# Bước 7: Validation

## Mục Tiêu

Cross-check kiến trúc với PRD + NFR + risk + dependency. Phát hiện mâu thuẫn hoặc gap trước khi đóng.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Validation FAIL ở mục high → DỪNG, đề xuất sửa lại quyết định liên quan.

## Trình Tự Hành Động

### 1. Cross-check PRD

Mỗi functional req: kiến trúc có support chưa?
Mỗi NFR: target có đáp ứng được với pattern + decision đã chọn?
Đánh dấu gap → cần sửa quyết định nào.

### 2. Risk register

Liệt kê 5-7 rủi ro lớn nhất từ kiến trúc.
Mỗi rủi ro: severity, likelihood, mitigation.

### 3. Dependency check

Liệt kê dependency external (cloud, vendor, library lớn).
Failure mode mỗi dependency.

### 4. Open questions

3-5 câu hỏi còn chưa có câu trả lời chắc chắn → đề xuất PoC hoặc benchmark để validate.

### 5. Quyết định: pass / cần sửa

Nếu PASS: tiếp step-08.
Nếu FAIL: liệt kê quyết định cần revisit → quay lại step-04/05/06 phù hợp.

> Đề xuất sửa các điểm sau: {danh sách}. Bạn duyệt sửa hay chấp nhận risk?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted` thêm `'step-07'`, `validation_status` (pass/needs-fix).

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã đối chiếu mọi functional + NFR.
- [ ] Risk register 5-7 mục.
- [ ] User đã duyệt status.

<!-- vbk-wm: 717a6f0475080977 · 1566b045 -->
