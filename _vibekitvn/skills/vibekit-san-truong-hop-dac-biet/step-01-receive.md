# Bước 1: Receive Content

## Mục Tiêu

Load content + identify scope rule.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Content rỗng → return error JSON + stop.
- 🔍 Mọi giả định về dữ liệu đầu vào phải được xác nhận bằng đối thoại, không tự suy ra.

## Ranh Giới Ngữ Cảnh

- Step này CHỈ thu thập input – không bắt đầu thực thi nội dung skill.
- Không tự đoán trường còn thiếu; nếu thiếu, ghi vào danh sách hỏi user.

## Trình Tự Hành Động

### 1. Inputs

**content** (bắt buộc): diff / full file / function.
**also_consider** (tuỳ chọn): areas thêm cần lưu ý.

### 2. Identify type

Diff: header `@@` / `+++` / `---` → diff mode (scope = changed lines + boundary directly accessible).
Full file: scope toàn file.
Function: scope chỉ function đó.

### 3. Edge case empty

Content empty / không decode được:
  Return: `[{"location":"N/A","trigger_condition":"Input empty or undecodable","guard_snippet":"Provide valid content","potential_consequence":"Review skipped"}]`.
STOP.

## Tiêu Chí Hoàn Tất Bước

- [ ] Content type rõ + scope rule áp.
- [ ] Mọi input bắt buộc đã được xác nhận hoặc đánh dấu cần hỏi.
- [ ] Default đã được áp dụng cho input tuỳ chọn nếu user không cung cấp.

<!-- vbk-wm: 717a6f0475080977 · 03a46bb5 -->
