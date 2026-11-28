---
name: vibekit-xem-truoc-checkpoint
description: "Hướng dẫn human review một thay đổi code – từ mục đích + ngữ cảnh đến chi tiết + test. Skill làm 'walking guide' giúp con người tập trung chú ý đúng nơi, không bỏ sót edge case. Dùng khi user nói 'checkpoint', 'human review', hoặc 'walk me through this change'."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - human review
  - walk me through
  - xem trước
  - rà soát thay đổi
source_inspiration: structural-only
---

# Xem Trước Checkpoint – Human-in-the-Loop Review

## Tổng Quan

5 stage: Orientation (mục đích + scope) → Walkthrough (đi qua thay đổi high-level) → Detail Pass (đào sâu file critical) → Testing (verify) → Wrapup (action item + concern).

Mọi tham chiếu code dùng định dạng `path:line` để IDE click được.

**Nguyên tắc:** Trình bày đầy đủ output mỗi bước trong 1 message – không chia nhỏ, không hỏi giữa bước. Stop chỉ ở pause point định sẵn cuối mỗi step.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích từng phần thay đổi với ẩn dụ + ví dụ.

### Đi nhanh (cho người đã rành)

- Đi nhanh, chỉ stop ở edge case + concern.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Dẫn bạn đi qua 1 thay đổi code – từ tổng quan đến chi tiết – để bạn review hiệu quả mà không bỏ sót.

**Khi nào dùng:**

- Nhận PR mới mà chưa quen codebase.
- Cần verify thay đổi trước khi merge.
- Muốn review nhanh nhưng bao quát.
- Cần checkpoint trước khi deploy production.

**Ví dụ đơn giản:**

**Bạn nói:** "Walk me through changes trong PR #42"

**Hệ thống sẽ làm:**

1. Stage 1: orient – mục đích PR + scope (số file, dòng).
2. Stage 2: walkthrough – sơ đồ flow thay đổi.
3. Stage 3: detail – đi qua file critical với location refs.
4. Stage 4: test – verify test coverage + suggest manual test.
5. Stage 5: wrapup – action item + concern + recommendation.

**Bạn nhận được:**

- Hiểu rõ thay đổi: vì sao + cái gì + như thế nào.
- Tập trung chú ý vào điểm critical.
- Test plan.
- Action item + concern rõ ràng.

**Thuật ngữ quan trọng:**

- **checkpoint:** Điểm dừng để human review trước khi cam kết tiếp.
- **path:line format:** Đường dẫn `src/auth/middleware.ts:42` – IDE terminal click được.
- **human-in-the-loop:** Pattern AI hỗ trợ + human ra quyết định cuối.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ default**: Mặc định. 5 stage tuần tự.
   - Mỗi stage trình bày đầy đủ trong 1 message.
   - Pause cuối stage cho user duyệt + chuyển stage kế.
   - Định tuyến → `step-01-orientation.md` với `{mode}=default`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{implementation_artifacts}` có thể chứa story file + sprint-status.
   - Dùng `{planning_artifacts}` có thể chứa spec + PRD.
   - Dùng `{communication_language}` thoại.
   - Dùng `{document_output_language}` artifact ghi ra file.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Orientation** → `step-01-orientation.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Orientation | Xác định mục đích + scope + bối cảnh thay đổi. | `step-01-orientation.md` |
| 2 | Walkthrough | Đi qua thay đổi high-level – flow + module ảnh hưởng. | `step-02-walkthrough.md` |
| 3 | Detail Pass | Đào sâu file critical với location reference. | `step-03-detail-pass.md` |
| 4 | Testing | Verify test coverage + suggest manual test. | `step-04-testing.md` |
| 5 | Wrapup | Action item + concern + recommendation. | `step-05-wrapup.md` |

## Lưu file ở đâu

- Mặc định lưu vào `in-chat (mặc định) hoặc {implementation_artifacts}/`.
- (Optional) Trail: `checkpoint-<date>-<short-desc>.md`
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Không có diff source rõ**: Hỏi user: PR / commit / staged?
- **Diff > 3000 dòng**: Đề xuất chia nhóm file, checkpoint từng nhóm.
- **Không có story/spec liên quan**: Skill tiếp tục dùng commit message + code analysis làm bối cảnh.
- **User muốn skip stage**: Cảnh báo skip có thể bỏ sót concern, vẫn cho skip nếu user xác nhận.
- **User yêu cầu trail nhưng không có write access**: Báo path không write được, đề xuất alternative location.

## Gợi ý chuyển tiếp

- `vibekit-danh-gia-ma-nguon`
- `vibekit-phat-trien-story`
- `vibekit-dieu-chinh-huong-di`

<!-- vbk-wm: 717a6f0475080977 · e72cefc4 -->
