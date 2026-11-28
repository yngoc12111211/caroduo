# Bước 2B: AI Khuyến Nghị Kỹ Thuật

## Mục Tiêu

AI phân tích chủ đề + mục tiêu để đề xuất 2-3 kỹ thuật phù hợp nhất.

## Quy Tắc Thực Thi Bắt Buộc

- 🧠 Dùng heuristics dưới đây thay vì gọi LLM thuần để đảm bảo gợi ý có lý do.

## Trình Tự Hành Động

### 1. Phân tích chủ đề

Trích từ khoá quan trọng từ `session_topic`.
Phân loại nhanh: vấn đề kỹ thuật → category `structured`/`deep`; vấn đề trải nghiệm → `theatrical`/`creative`; bí hoàn toàn → `wild`/`creative`.

### 2. Lọc top 3 kỹ thuật

Ưu tiên kỹ thuật `intermediate` cho user_skill_level intermediate.
Cho beginner: ưu tiên kỹ thuật trong `collaborative` hoặc `structured` (dễ thực hiện).
Cho expert: cho phép kỹ thuật `quantum`, `biomimetic`, `wild`.

### 3. Trình bày 3 lựa chọn kèm lý do

Mỗi lựa chọn có format: `**Tên kỹ thuật** (category) — Lý do phù hợp với chủ đề: <1 câu>`.

> Bạn chọn kỹ thuật nào, hay muốn thấy thêm gợi ý khác?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 4. Xử lý phản hồi

- Nếu **Chọn 1 trong 3** → Lưu vào frontmatter, nạp step-03.
- Nếu **Yêu cầu gợi ý thêm** → Trình bày 3 kỹ thuật khác từ category khác.
- Nếu **Mode --yolo** → Tự chọn kỹ thuật top 1, thông báo và đi thẳng step-03.

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã đề xuất ≥ 3 kỹ thuật với lý do.
- [ ] Đã chọn được 1 kỹ thuật để thực thi.

<!-- vbk-wm: 717a6f0475080977 · c2e0da79 -->
