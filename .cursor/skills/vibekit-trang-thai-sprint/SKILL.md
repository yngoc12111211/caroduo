---
name: vibekit-trang-thai-sprint
description: "Tóm tắt trạng thái sprint, nêu rủi ro, đề xuất workflow tiếp. KHÔNG ước thời gian – chỉ status + risk + next step."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - trạng thái sprint
  - sprint status
  - sprint summary
source_inspiration: structural-only
---

# Trạng Thái Sprint

## Tổng Quan

3 mode: interactive (user xem + chọn), data (trả structured cho caller khác), validate (kiểm sprint-status.yaml hợp lệ).

Phát hiện rủi ro: stale (>7 ngày), story orphan, epic in-progress không có story.

Đề xuất next theo priority: in-progress > review > ready-for-dev > backlog > retrospective.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích state machine + risk pattern.

### Đi nhanh (cho người đã rành)

- Direct, ưu tiên data mode.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Đọc sprint-status.yaml + tóm tắt: bao nhiêu story đang làm / review / done + risk + next step nên làm.

**Khi nào dùng:**

- Hàng ngày để biết trạng thái sprint.
- Trước standup.
- Khi không biết next step.

**Ví dụ đơn giản:**

**Bạn nói:** "Trạng thái sprint hiện tại"

**Hệ thống sẽ làm:**

1. Đọc file
2. Phân tích
3. Detect risk
4. Trình bày + đề xuất

**Bạn nhận được:**

- Tóm tắt + risk list + đề xuất workflow + story_id cụ thể.

**Thuật ngữ quan trọng:**

- **interactive:** User xem + chọn action.
- **data:** Trả structured output cho workflow khác.
- **validate:** Kiểm sprint-status.yaml hợp lệ.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ interactive**: Mặc định. Tóm tắt + đề xuất + chờ user chọn.
   - Hiển thị tóm tắt + 4 option.
   - Định tuyến → `step-01-mode-routing.md` với `{mode}=interactive`

2. **Chế độ data**: Trả structured output cho caller (skill khác).
   - Skip output UI. Trả YAML/JSON với count + next_workflow_id + next_story_id.
   - Định tuyến → `step-01-mode-routing.md` với `{mode}=data`

3. **Chế độ validate**: Kiểm sprint-status.yaml valid.
   - Trả `is_valid: true/false` + error/suggestion.
   - Định tuyến → `step-01-mode-routing.md` với `{mode}=validate`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{project_name}` metadata.
   - Dùng `{user_name}` thoại.
   - Dùng `{communication_language}` thoại.
   - Dùng `{implementation_artifacts}` sprint-status location.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Mode Routing** → `step-01-mode-routing.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Mode Routing | Dispatch theo mode. | `step-01-mode-routing.md` |
| 2 | Parse Status | Đọc + phân tích sprint-status.yaml. | `step-02-parse-status.md` |
| 3 | Detect Risk | Tìm risk pattern. | `step-03-detect-risk.md` |
| 4 | Recommend Next | Đề xuất workflow tiếp. | `step-04-recommend.md` |
| 5 | Display Output | Tuỳ mode interactive/data/validate. | `step-05-output.md` |

## Lưu file ở đâu

- Mặc định lưu vào `in-chat / structured return`.
- Output theo mode
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **sprint-status.yaml không tồn tại**: Đề xuất `vibekit-lap-ke-hoach-sprint` trước.
- **YAML invalid**: Output validate error + suggest manual fix.
- **Status không hợp lệ**: Hỏi user sửa per entry.
- **Stale (>7 ngày)**: Cảnh báo + đề xuất chạy lại sprint-planning để refresh.

## Gợi ý chuyển tiếp

- `vibekit-phat-trien-story`
- `vibekit-danh-gia-ma-nguon`
- `vibekit-tao-story`

<!-- vbk-wm: 717a6f0475080977 · 6a46ec9a -->
