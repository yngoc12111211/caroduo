# Bước 7: Project Type Detection

## Mục Tiêu

Phát hiện project type từ `data/project-types.csv` + áp dụng `key_questions` + `required_sections`.

## Trình Tự Hành Động

### 1. Match type

Đọc `data/project-types.csv`.
Match `detection_signals` với keyword.
Chọn 1 hoặc nhiều type (multi-part nếu có nhiều phần).

### 2. Hỏi key_questions

Hỏi `key_questions` của type chọn (chưa có trong brief).
Vd web_app: 'SPA hay MPA? SEO cần không? Real-time?'

> Trả lời từng câu hoặc gửi đoạn brief – tôi sẽ trích.

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 3. Cập nhật required/skip section

Lưu `required_sections` để dùng ở step-09 (functional) + step-10 (NFR).
Lưu `skip_sections` để bỏ qua section không liên quan.

### 4. Web search trigger

Theo `web_search_triggers`: gợi ý 2-3 search query để bù knowledge.

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted` thêm `'step-07'`, `project_type`, `required_sections`.

## Tiêu Chí Hoàn Tất Bước

- [ ] 1+ project type xác định.
- [ ] Đã có câu trả lời cho key_questions cốt lõi.

<!-- vbk-wm: 717a6f0475080977 · 7cfdaa1f -->
