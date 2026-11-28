# {{target_name}} – Deep Dive Documentation

**Ngày tạo:** {{date}}
**Phạm vi:** `{{target_path}}`
**Số file phân tích:** {{file_count}} | **LOC:** {{total_loc}}
**Chế độ:** Phân tích sâu toàn diện (exhaustive).

## Tổng quan

**Mô tả mục tiêu:** {{target_description}}
**Mục đích:** {{target_purpose}}
**Trách nhiệm chính:** {{responsibilities}}
**Điểm tích hợp tóm tắt:** {{integration_summary}}

## Danh sách file đầy đủ

Với mỗi file ghi: `file_path`, `purpose`, `loc`, `file_type`, `exports`, `imports`, `dependents`, `key_code_snippet`, `patterns`, `state_approach`, `side_effects`, `error_handling`, test info, TODO.

## Checklist cho người đóng góp

**Rủi ro & lưu ý:** {{risks_notes}}
**Bước verify trước khi sửa:** {{verification_steps}}
**Test đề xuất trước PR:** {{suggested_tests}}

## Kiến trúc & design pattern

**Tổ chức code:** {{organization_approach}}
**Pattern sử dụng:** liệt kê tên + mô tả cách áp dụng.
**Quản lý state:** {{state_management_details}}
**Triết lý xử lý lỗi:** {{error_handling_philosophy}}
**Chiến lược test:** {{testing_strategy}}

## Dataflow

Diagram: {{data_flow_diagram}}
Entry data, transformation, exit data – mỗi cái có name + description.

## Integration Points

API consumed: endpoint, method, auth, response schema.
API exposed: endpoint, method, request/response schema.
Shared state, events (publish/subscribe + payload schema), database operations.

## Dependency Graph

Trực quan: {{dependency_graph_visualization}}
Entry-point files (không bị import bởi file khác trong scope).
Leaf files (không import file nào trong scope).
Circular dependencies (nếu có) – liệt kê chu trình.

## Test Analysis

Coverage: statements/branches/functions/lines (% mỗi cái).
Test files: path, count, approach, mocking strategy.
Test gaps: liệt kê khoảng trống.

## Cơ hội tái sử dụng

Tính năng tương tự ở nơi khác trong codebase (similarity + reference use case).
Utilities có thể reuse (purpose + cách dùng).
Pattern cần follow: tham chiếu file mẫu.

## Quan sát chất lượng & technical debt

Quan sát chất lượng: tốt và xấu.
Tổng hợp toàn bộ TODO trong scope.
Vấn đề đã biết, cơ hội tối ưu, technical debt cụ thể.

## Hướng dẫn sửa đổi

**Thêm chức năng:** {{modification_guidance_add}}
**Sửa chức năng:** {{modification_guidance_modify}}
**Xoá/deprecate:** {{modification_guidance_remove}}

## Test Checklist khi sửa

Liệt kê checklist test phải pass trước khi merge.

<!-- vbk-wm: 717a6f0475080977 · 64742d00 -->
