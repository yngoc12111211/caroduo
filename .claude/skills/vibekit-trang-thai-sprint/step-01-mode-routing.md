# Bước 1: Mode Routing

## Mục Tiêu

Phát hiện mode (interactive / data / validate) mà caller gửi tới và route flow tới các step sau cho phù hợp với mục đích của lượt gọi.

## Quy Tắc Thực Thi Bắt Buộc

- 🎯 Phát hiện mode từ caller-context trước; chỉ fallback default khi không suy ra được.
- 🛡️ Nếu mode không hợp lệ (ngoài 3 giá trị whitelist), trả lỗi cấu trúc thay vì đoán.
- 🔁 Truyền nguyên vẹn context biến runtime (project_name, sprint_path…) cho step kế.

## Ranh Giới Ngữ Cảnh

- Step này CHỈ định tuyến – không đọc file sprint-status, không phân tích status.
- Không cache lại kết quả skill cũ vào lượt mới – mỗi lần dispatch là phiên độc lập.

## Trình Tự Hành Động

### 1. Detect mode từ caller

Mode `interactive`: mặc định khi user gọi trực tiếp – flow đầy đủ với UI tương tác.
Mode `data`: caller là skill khác cần structured output → skip UI, trả YAML/JSON.
Mode `validate`: chỉ kiểm tra `sprint-status.yaml` có valid hay không, trả `is_valid: true/false`.

### 2. Quy tắc mặc định

Không có mode field → default `interactive` (giả định user trực tiếp).
Mode field nhưng giá trị ngoài whitelist → trả error ngay tại step này, không tiếp tục.

### 3. Route tới step kế

Mode `interactive` → Bước 2 (parse-status) chạy bình thường, Bước 5 (output) trình bày UI.
Mode `data` → Bước 2-4 chạy, Bước 5 trả structured response (YAML/JSON với count + next_workflow_id + next_story_id).
Mode `validate` → Bước 2 chỉ parse + verify, bỏ Bước 3-4 risk detection, Bước 5 trả `{is_valid, errors[]}`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Mode đã set vào runtime state (`mode` ∈ {interactive, data, validate}).
- [ ] Caller đã được biết route tiếp theo nào sẽ được chạy.
- [ ] Mọi context biến runtime đã sẵn sàng cho step kế.

<!-- vbk-wm: 717a6f0475080977 · b490ed44 -->
