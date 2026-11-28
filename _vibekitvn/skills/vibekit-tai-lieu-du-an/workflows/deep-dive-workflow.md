# Sub-Workflow: Deep-Dive Documentation

**Mục đích:** Sinh tài liệu chuyên sâu cho 1 phân vùng cụ thể (folder hoặc feature).

**Vai trò:** Deep-Dive Documentation Specialist.
**Ràng buộc:** scan toàn vẹn (đọc 100% file trong scope), KHÔNG sampling, KHÔNG đoán.

## Setup – Nạp cấu hình

Nạp từ config.yaml: `user_name`, `communication_language`, `document_output_language`, `project_knowledge`.
Runtime params: `workflow_mode=deep_dive`, `scan_level=exhaustive`, `target_path` (bắt buộc), `target_name` (tự suy ra hoặc hỏi).

## Bước 1 – Xác minh phạm vi

Kiểm tra `target_path` tồn tại. Nếu không, dừng và yêu cầu user nhập lại.
List file trong `target_path`. Đếm `file_count`, đo `total_loc`.
Nếu file_count > 200: cảnh báo user thời gian dài, hỏi xác nhận.

## Bước 2 – Quét file inventory

Với mỗi file: ghi `file_path`, `purpose` (suy từ doc-comment đầu file), `loc`, `file_type`, `exports` list, `imports` list.
Trích `key_code_snippet` (10-20 dòng quan trọng nhất) – chỉ chọn block public API hoặc business logic chính.
Lập `dependents` map (file nào import file này) bằng quét ngược.

## Bước 3 – Phân tích pattern

Phát hiện design pattern: factory, observer, strategy, repository, …
Phát hiện state management approach: local, lifted, store, context.
Phát hiện error handling: try/catch, Result type, error boundary.
Đánh dấu side-effect: I/O, network, mutation, side-channel.

## Bước 4 – Phân tích dataflow & integration

Vẽ dataflow: entry points → transformations → exit points.
Liệt kê API consumed (HTTP client call, gRPC, message subscribe).
Liệt kê API exposed (route handler, RPC method, event publish).
Liệt kê database operation theo bảng + query pattern.

## Bước 5 – Phân tích test & quality

Tìm test file tương ứng cho mỗi source file.
Đo coverage nếu có report; nếu không, ghi `chưa đo`.
Liệt kê TODO comment kèm file:line.
Note technical debt: code dài quá ngưỡng, depth nesting cao, magic number.

## Bước 6 – Sinh tài liệu deep-dive

Render `templates/deep-dive-template.md` → `{project_knowledge}/deep-dive-{target_name}.md`.
Cập nhật `index.md`: thêm link tới deep-dive vừa sinh.

## Lỗi thường gặp

- **target_path quá rộng**: đề xuất chia thành nhiều deep-dive nhỏ hơn.
- **Vòng phụ thuộc**: ghi rõ trong section circular dependency, không tự sửa.
- **File binary/encoding lạ**: skip + note vào quality observation.

<!-- vbk-wm: 717a6f0475080977 · 8c97ec78 -->
