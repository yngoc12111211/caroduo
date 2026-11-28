# Bước 3: Smart Detect Status

## Mục Tiêu

Phát hiện trạng thái hiện tại từ story files + sprint-status cũ (nếu có).

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG hạ trạng thái cao xuống thấp.
- 🛑 Nếu thiếu input bắt buộc cho artifact, dừng và yêu cầu user bổ sung trước khi viết.

## Ranh Giới Ngữ Cảnh

- Không gộp nhiều artifact vào một file trừ khi schema đã khai báo gộp.
- Step này không thay đổi runtime state, chỉ ghi file ra đĩa.

## Trình Tự Hành Động

### 1. Detect file story

Mỗi story_key: check `{implementation_artifacts}/<story-key>.md`.
Nếu tồn tại → status ≥ `ready-for-dev`.
Đọc story file: nếu Status: review/in-progress → áp.

### 2. Preserve existing

Nếu sprint-status.yaml cũ có status cao hơn detect → giữ nguyên.
Vd cũ `done` mà file mới detect `ready-for-dev` → giữ `done`.

### 3. Status flow

Epic: `backlog` → `in-progress` → `done`.
Story: `backlog` → `ready-for-dev` → `in-progress` → `review` → `done`.
Retro: `optional` ↔ `done`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Mỗi entry có status final (detect hoặc preserved).
- [ ] User đã được thông báo đường dẫn artifact + cấu trúc nội dung.
- [ ] File đã ghi tại đường dẫn đúng + có frontmatter đủ field.

<!-- vbk-wm: 717a6f0475080977 · 6ccd187b -->
