# Bước 7: Testing – Mock Fixture cho CI

## Mục Tiêu

Test endpoint không gọi LLM thật khi chạy CI/local. Mock với fixture đã capture sẵn để verify business logic, parsing, error handling.

## Quy Tắc Thực Thi Bắt Buộc

- 🚫 Test KHÔNG được gọi LLM thật trong CI thường xuyên (cost + flaky).
- 🔄 Cập nhật fixture khi prompt thay đổi đáng kể.
- ✅ Live smoke test cron riêng – không trong CI đường găng.

## Ranh Giới Ngữ Cảnh

- Bước này KHÔNG hardening production – stage 8 lo.

## Trình Tự Hành Động

### 1. Capture fixture

Chạy 5-10 request thật với input mẫu, lưu response vào `tests/fixtures/ai/<case>.json`.
Mỗi fixture chứa: request payload + response object.

### 2. Mock client

Trong test, replace `aiClient` bằng `mockAIClient` đọc từ fixture theo input.
Pattern: Vitest `vi.mock('@/lib/ai', () => ...)`, Jest `jest.mock`.

### 3. Test cases bắt buộc

✅ Happy path: input hợp lệ → output đúng format.
✅ Validation: input invalid → 400.
✅ Rate-limit: 11 request liên tiếp → 429 ở request thứ 11.
✅ Retry: provider timeout 1 lần → endpoint vẫn 200 (retry success).
✅ Auth: thiếu session → 401.

### 4. CI integration

Thêm `npm test` vào pipeline.
ENV CI=true → skip live LLM smoke test, chỉ chạy mock.
ENV CI=false + flag `--live` → chạy 1 smoke test thật mỗi tuần (cron).

## Tiêu Chí Hoàn Tất Bước

- [ ] Fixture đã capture cho 5-10 case.
- [ ] Mock client hoạt động trong test runner.
- [ ] 5 test case bắt buộc đều pass.
- [ ] CI workflow xanh.

<!-- vbk-wm: 717a6f0475080977 · 5053445a -->
