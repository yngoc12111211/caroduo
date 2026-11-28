---
name: vibekit-qa-tao-kiem-thu-e2e
description: "Tạo API + E2E test cho code đã triển khai. Dùng test framework đã có của dự án. CHỈ tạo test – KHÔNG đánh giá code (đó là `vibekit-danh-gia-ma-nguon`)."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - qa test
  - e2e test
  - api test
  - automation test
  - tạo test
source_inspiration: structural-only
---

# QA Tạo Test E2E

## Tổng Quan

Detect framework (playwright/jest/vitest/cypress) từ package.json.

Generate 2 layer: API tests (status code, response, edge case) + E2E tests (user workflow, semantic locator).

Run tests + sinh tóm tắt markdown.

**Nguyên tắc:** giữ đơn giản – happy path + critical error. KHÔNG over-engineer.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích test framework + locator + assertion.

### Đi nhanh (cho người đã rành)

- Direct, focus advanced TEA module link.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Sinh test API + E2E tự động cho feature đã code – verify chạy được.

**Khi nào dùng:**

- Sau khi feature implement xong.
- Cần regression test nhanh.
- Coverage gap rõ.

**Ví dụ đơn giản:**

**Bạn nói:** "Tạo test cho component Login"

**Hệ thống sẽ làm:**

1. Detect framework
2. Identify feature
3. Generate API test
4. Generate E2E test
5. Run tests
6. Summary

**Bạn nhận được:**

- Test files mới + tóm tắt coverage.

**Thuật ngữ quan trọng:**

- **semantic locator:** Tìm element theo role/label/text – không CSS selector dễ fail.
- **happy path:** Luồng chính khi mọi thứ OK.
- **TEA module:** Test Architect Enterprise module nâng cao – risk-based, NFR.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ default**: 6 step pipeline.
   - Tuần tự.
   - Định tuyến → `step-00-detect.md` với `{mode}=default`

2. **Chế độ api_only**: Chỉ generate API test, skip E2E.
   - Bỏ qua step-03 E2E.
   - Định tuyến → `step-00-detect.md` với `{mode}=api_only`

3. **Chế độ e2e_only**: Chỉ E2E.
   - Bỏ qua step-02 API.
   - Định tuyến → `step-00-detect.md` với `{mode}=e2e_only`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{project_name}` metadata.
   - Dùng `{user_name}` thoại.
   - Dùng `{communication_language}` thoại.
   - Dùng `{implementation_artifacts}` test summary location.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Identify Feature** → `step-01-identify.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 0 | Detect Framework | Phát hiện framework đã có. | `step-00-detect.md` |
| 1 | Identify Feature | User chỉ định feature/scope. | `step-01-identify.md` |
| 2 | API Tests | Sinh API test. | `step-02-api-tests.md` |
| 3 | E2E Tests | Sinh E2E test (nếu UI). | `step-03-e2e-tests.md` |
| 4 | Run | Chạy + sửa lỗi. | `step-04-run.md` |
| 5 | Summary | Markdown summary. | `step-05-summary.md` |

## Lưu file ở đâu

- Mặc định lưu vào `codebase + implementation_artifacts/tests/`.
- Test files (*.spec.*) + test-summary.md
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Không detect được framework**: Đề xuất framework hiện đại + xác nhận user.
- **Test fail 3 attempt**: DỪNG, hỏi user.
- **User muốn cover advanced (risk-based, NFR)**: Đề xuất install Test Architect Enterprise module.
- **Codebase backend-only**: Skip E2E, chỉ làm API.
- **Codebase UI-only**: Skip API, chỉ làm E2E.

## Gợi ý chuyển tiếp

- `vibekit-danh-gia-ma-nguon`
- `vibekit-phat-trien-story`

<!-- vbk-wm: 717a6f0475080977 · 03e555f4 -->
