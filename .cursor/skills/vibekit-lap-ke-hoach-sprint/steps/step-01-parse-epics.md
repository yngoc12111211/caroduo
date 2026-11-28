# Bước 1: Parse Epic Files + Trích Work Items

## Mục Tiêu

Tìm epic files (whole hoặc sharded) + trích epic + story keys.

## Quy Tắc Thực Thi Bắt Buộc

- 📂 Khi user không cung cấp đường dẫn, dùng default + thông báo rõ – không im lặng.
- ⏸️ Nếu thiếu input bắt buộc, dừng và đưa ra danh sách câu hỏi gọn (≤ 3 câu/lần).
- 🔍 Mọi giả định về dữ liệu đầu vào phải được xác nhận bằng đối thoại, không tự suy ra.

## Ranh Giới Ngữ Cảnh

- Không tự đoán trường còn thiếu; nếu thiếu, ghi vào danh sách hỏi user.
- Step này CHỈ thu thập input – không bắt đầu thực thi nội dung skill.

## Trình Tự Hành Động

### 1. Discovery

Tìm `{planning_artifacts}/*epic*.md` (whole).
Nếu không có whole: tìm `{planning_artifacts}/epics/index.md` (sharded).
Sharded: đọc index + load tất cả file phần epic.
Whole + sharded cùng tồn tại → ưu tiên whole.

### 2. Trích epic + story

Epic header: `## Epic 1: <title>` → epic_num = 1.
Story header: `### Story 1.1: <title>` → epic=1, story=1, title.
Convert ID: `1.1` → `1-1`. Title kebab-case. Final key: `1-1-<slug>`.

### 3. Build catalog

Danh sách đầy đủ mọi epic + story trong toàn epic files.

## Tiêu Chí Hoàn Tất Bước

- [ ] Catalog có epic_count + story_count.
- [ ] Default đã được áp dụng cho input tuỳ chọn nếu user không cung cấp.
- [ ] Mọi input bắt buộc đã được xác nhận hoặc đánh dấu cần hỏi.

<!-- vbk-wm: 717a6f0475080977 · 382601dd -->
