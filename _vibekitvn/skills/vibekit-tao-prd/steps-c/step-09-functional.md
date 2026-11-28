# Bước 9: Functional Requirements

## Mục Tiêu

Liệt kê tính năng + AC + ưu tiên (dựa trên `required_sections` của project type).

## Trình Tự Hành Động

### 1. Cấu trúc mỗi feature

Feature ID + tên.
User story format: 'Là <persona>, tôi muốn <action>, để <benefit>'.
Acceptance criteria: 3-5 mục đo được (Given/When/Then style).
Ưu tiên: P0 (must) / P1 (should) / P2 (nice-to-have).
Dependency: feature khác cần xong trước.

> **Nếu bạn mới bắt đầu (chế độ Giải thích kỹ):**
> - User story = một câu mô tả tính năng theo góc nhìn người dùng. Ví dụ: 'Là sinh viên, tôi muốn xem quán gần nhất, để đỡ chờ lâu.'
> - Acceptance criteria (AC) = điều kiện để biết tính năng đã làm xong đúng. Ví dụ: 'Khi mở app, danh sách quán hiện trong 2 giây.'
> - P0/P1/P2 = mức ưu tiên: P0 bắt buộc có, P1 nên có, P2 có cũng tốt. Nếu phân vân, cứ để mình gợi ý mức ưu tiên.

### 2. Required sections theo type

Áp dụng list `required_sections` của type đã chọn ở step-07.
Vd `api_backend`: endpoint_specs + auth_model + data_schemas + error_codes + rate_limits.
Mỗi required section: tạo sub-section riêng.

### 3. Coverage check

Đối chiếu mỗi journey ở step-04: feature đủ để user hoàn tất journey không?
Đánh dấu gap → bổ sung feature.

> Feature list này đủ chưa? Có gì cần bổ sung?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted` thêm `'step-09'`, `feature_count`, `p0_count`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Mọi required section của type đã có content.
- [ ] Mỗi feature có user story + AC + priority.
- [ ] Coverage check vs journey pass.

<!-- vbk-wm: 717a6f0475080977 · f1fecb7c -->
