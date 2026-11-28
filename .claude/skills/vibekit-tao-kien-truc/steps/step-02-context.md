# Bước 2: Nạp Context & Phát Hiện Project Type

## Mục Tiêu

Đọc PRD + research + project-context, phát hiện `project_type` từ `data/project-types.csv` và `domain_complexity` từ `data/domain-complexity.csv`.

## Trình Tự Hành Động

### 1. Tải tài liệu đầu vào

PRD: trích vision, scope, functional, NFR, success criteria.
Research market/domain/technical: trích insight + risk.
project-context.md (nếu có): chuẩn coding + pattern.

### 2. Phát hiện project_type

Đọc `data/project-types.csv`.
Match `detection_signals` với keyword trong PRD/brief.
Chọn 1 hoặc nhiều `project_type` (multi-part nếu monorepo).
Lưu `key_questions` của type này để hỏi user nếu chưa có câu trả lời trong PRD.

### 3. Phát hiện domain_complexity

Đọc `data/domain-complexity.csv`.
Match `signals` với keyword trong PRD/research.
Lưu `complexity` (high/medium/low) + `key_concerns` + `required_knowledge`.
Nếu domain `redirect` (vd gaming): cảnh báo + gợi ý module phù hợp.

### 4. Hỏi câu kiểm tra

Hỏi `key_questions` từ project-types CSV chưa có câu trả lời trong PRD.
Hỏi `key_concerns` của domain phải đối mặt.

> Trả lời từng câu hoặc gửi 1 đoạn brief – tôi sẽ trích thông tin.

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 5. Cập nhật artifact

Section `## Bối cảnh & Project Type` được điền với: project_type, domain, complexity, key concerns.

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted` thêm `'step-02'`, `project_type`, `domain`, `domain_complexity`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã xác định project_type + domain_complexity.
- [ ] User đã trả lời các câu kiểm tra cốt lõi.
- [ ] Section bối cảnh đã được điền.

<!-- vbk-wm: 717a6f0475080977 · ac98292b -->
