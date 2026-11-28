---
name: vibekit-san-truong-hop-dac-biet
description: "Walk every branching path + boundary trong content, report ONLY unhandled edge case. Method-driven, không attitude-driven. Khác `danh-gia-phan-bien` (cynical review chung); skill này EXHAUSTIVE path enumeration."
category: core
module: core
version: 1.0.0
trigger_keywords:
  - săn edge case
  - edge case hunter
  - exhaustive analysis
  - boundary check
source_inspiration: structural-only
---

# Săn Trường Hợp Đặc Biệt – Edge Case Hunter

## Tổng Quan

Pure path tracer – KHÔNG bình luận tốt/xấu, chỉ list missing handlers.

Diff input: chỉ quét đoạn diff + boundary từ thay đổi. KHÔNG quét toàn codebase.

Full file/function input: toàn bộ content trong scope.

Output: JSON array với 4 field: location, trigger_condition, guard_snippet, potential_consequence.

**Nguyên tắc:** mechanical walk – không hunt by intuition. Empty array `[]` là valid khi không có gap.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích branching path + boundary class.

### Đi nhanh (cho người đã rành)

- Direct, focus output JSON.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Đi qua mọi branch + boundary trong code, report edge case CHƯA xử.

**Khi nào dùng:**

- Sau khi code xong, trước review.
- Trong `vibekit-danh-gia-ma-nguon` Edge Case Hunter layer.
- Verify thay đổi không break edge case cũ.

**Ví dụ đơn giản:**

**Bạn nói:** "Săn edge case cho diff PR #42"

**Hệ thống sẽ làm:**

1. Receive content
2. Walk paths exhaustively
3. Validate completeness
4. Output JSON array

**Bạn nhận được:**

- JSON array gap chưa xử + guard suggestion.

**Thuật ngữ quan trọng:**

- **branching path:** Control flow: conditional, loop, error handler, early return.
- **boundary:** Nơi giá trị/state/condition transition (null, empty, max, overflow).
- **guard snippet:** Code skeleton tối thiểu để close gap.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ default**: 4 step exhaustive path enumeration.
   - Tuần tự.
   - Định tuyến → `step-01-receive.md` với `{mode}=default`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/core/config.yaml`:

   - Dùng `{communication_language}` thoại (chỉ stage interactive – output là JSON).

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Receive** → `step-01-receive.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Receive | Load content + identify type. | `step-01-receive.md` |
| 2 | Path Analysis | Exhaustive walk. | `step-02-path-analysis.md` |
| 3 | Validate Complete | Revisit edge classes. | `step-03-validate-complete.md` |
| 4 | Output | JSON array. | `step-04-output.md` |

## Lưu file ở đâu

- Mặc định lưu vào `structured return`.
- JSON array (no file unless caller saves)
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Content empty/undecodable**: Return error JSON với location='N/A' + STOP.
- **Content quá lớn (>3000 dòng)**: Đề xuất caller chia chunk. Vẫn process best-effort.
- **Scope ambiguous**: Default conservative – chọn full file thay vì function.
- **Caller spam intuition findings**: Skill stay method-driven – chỉ report mechanical walk.

## Gợi ý chuyển tiếp

- `vibekit-danh-gia-ma-nguon`
- `vibekit-danh-gia-phan-bien`

<!-- vbk-wm: 717a6f0475080977 · 1bff969a -->
