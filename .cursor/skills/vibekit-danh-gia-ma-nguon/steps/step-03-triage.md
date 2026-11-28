# Bước 3: Phân Loại Findings

## Mục Tiêu

Normalize + dedupe + classify findings thành 4 nhóm actionable.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Phân vân → chọn loại BẢO THỦ hơn.
- 🛑 KHÔNG bịa finding.

## Trình Tự Hành Động

### 1. Normalize

Format input mong đợi:
  • Blind Hunter: Markdown list mô tả.
  • Edge Case Hunter: JSON array có `location`, `trigger_condition`, `guard_snippet`, `potential_consequence`.
  • Acceptance Auditor: Markdown list có title + AC reference + evidence.
Format khác kỳ vọng → parse best-effort + note vấn đề parse cho user.
Normalize thành unified list, mỗi finding gồm:
  • `id` – integer tuần tự.
  • `source` – `blind` / `edge` / `auditor` / nguồn gộp (vd `blind+edge`).
  • `title` – tóm tắt 1 dòng.
  • `detail` – mô tả đầy đủ.
  • `location` – file:line nếu có.

### 2. Dedupe

Findings nói cùng vấn đề → gộp:
  • Dùng finding cụ thể nhất làm nền (ưu tiên edge JSON có location > blind text chung).
  • Gộp detail/lập luận/location unique vào finding giữ lại.
  • `source` thành nguồn gộp (vd `blind+edge`).

### 3. Classify (4 nhóm)

**decision_needed** – cần đầu vào user (lựa chọn mơ hồ, không thể patch nếu chưa rõ intent). CHỈ dùng khi `review_mode == full`.
**patch** – có thể fix mà không cần user input. Cách sửa rõ ràng.
**defer** – vấn đề có sẵn, không do thay đổi hiện tại. Có thật nhưng chưa xử ngay.
**dismiss** – nhiễu, false positive, đã xử nơi khác.

### 4. No-spec demotion

Nếu `review_mode == no-spec` và finding lẽ ra `decision_needed`:
  • Cách fix rõ → demote thành `patch`.
  • Cách fix không rõ → demote thành `defer`.

### 5. Loại bỏ dismiss

Bỏ toàn bộ `dismiss` khỏi output.
Đếm số bị loại để báo cáo.

### 6. Cảnh báo failed_layers

Nếu `{failed_layers}` non-empty: báo lớp nào fail trước khi công bố.
Nếu sau dismiss còn 0 finding VÀ `failed_layers` non-empty: cảnh báo 'review có thể chưa đầy đủ' thay vì tuyên bố sạch.

### 7. Clean review case

Tất cả findings dismissed hoặc 0 finding ban đầu: nêu '✅ Review sạch – tất cả lớp đều đạt.'
(Nhớ Bước 2 đã cảnh báo failed_layers nếu có).

## Cập Nhật Frontmatter Artifact

- Runtime: `findings_normalized`, `dismiss_count`, classified buckets.

## Tiêu Chí Hoàn Tất Bước

- [ ] Findings đã normalize + dedupe + classify.
- [ ] Dismiss đã loại.
- [ ] Cảnh báo failed_layers nếu có.

<!-- vbk-wm: 717a6f0475080977 · e44cba3f -->
