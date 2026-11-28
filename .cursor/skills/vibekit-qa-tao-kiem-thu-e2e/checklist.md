# Checklist QA Test E2E

**Mục đích:** đảm bảo bộ test sinh ra thực sự verify được hành vi quan sát được, không chỉ 'làm đủ con số' trong báo cáo.
**Khi dùng:** chạy sau Bước 5 (summary), trước khi commit test suíte vào codebase.

## Setup framework + scope

- [ ] Test framework đã được detect từ codebase hoặc đề xuất + user xác nhận.
- [ ] Feature/scope cần test đã được mô tả rõ (entry point, expected output, phạm vi).
- [ ] Dành ít nhất 1 loại test runner đã cài sẵn trong project (không phải tự cài thêm).

## Cover happy path + edge case

- [ ] API test cover hoàn chỉnh happy path (request hiệu lệnh → response đúng shape).
- [ ] API test cover ít nhất 1-2 error code quan trọng (4xx auth, 5xx server, validation).
- [ ] E2E test cover happy workflow từ đầu đến cuối (vd login → main task → logout).
- [ ] E2E test cover ít nhất 1 critical error path (vd mất kết nối, tài khoản hết hạn).

## Chất lượng implementation

- [ ] Selector dùng semantic (role, label, test-id) – KHÔNG CSS selector cứng ở class liếm theo style.
- [ ] Mỗi test có tên mô tả rõ 'When X, then Y' thay vì tên kỹ thuật.
- [ ] Test độc lập – chạy đơn lẻ vẫn pass, không phụ thuộc thứ tự.
- [ ] Không sử dụng `sleep`/`wait` cứng – dùng wait-for-condition.

## Verify + báo cáo

- [ ] Test đã được chạy và PASS thực sự (kèm log runner dán trong summary).
- [ ] Summary file đã lưu tại `{implementation_artifacts}/tests/test-summary.md`.
- [ ] Summary liệt kê coverage số liệu (số endpoint cover, số workflow cover, % path).
- [ ] Known-failing test (nếu có) được note với lý do + ticket id, không bị skip lặng lẽ.

<!-- vbk-wm: 717a6f0475080977 · 372011fb -->
