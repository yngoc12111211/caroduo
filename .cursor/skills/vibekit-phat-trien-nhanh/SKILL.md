---
name: vibekit-phat-trien-nhanh
description: "Triển khai mọi ý định / yêu cầu / story / bug fix / change request bằng cách tạo artifact mã chạy được, sạch, tuân architecture + pattern + convention hiện có. Đường tắt cho task ngắn (< 1 ngày) – không cần story chính thức. Khác `vibekit-phat-trien-story` (TDD đầy đủ với DoD); skill này nhanh + pragmatic."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - phát triển nhanh
  - rapid implementation
  - quick fix
  - tweak
  - refactor
  - thêm tính năng
  - bug fix
source_inspiration: structural-only
---

# Phát Triển Nhanh – Rapid Implementation

## Tổng Quan

5 stage: Clarify & Route (hiểu intent + chọn flow) → Plan → Implement → Review (self-check) → Present (handoff). Mode `oneshot` skip review/plan cho task trivial.

Mọi code mới phải: (a) chạy được, (b) tuân project-context.md + architecture decision, (c) có test cho logic mới (unit tối thiểu), (d) update File List + commit message rõ.

**Nguyên tắc:** không gold-plate – làm vừa đủ. Nếu task lớn dần → đề xuất chuyển sang `vibekit-phat-trien-story` chính thức.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích flow + chọn mode trước khi vào.

### Đi nhanh (cho người đã rành)

- Oneshot mode, chỉ review nếu task touch security/perf.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Triển khai task ngắn (bug fix, tweak, thêm feature nhỏ) nhanh + sạch + chạy được.

**Khi nào dùng:**

- Task < 1 ngày, không cần story chính thức.
- Bug fix mà cause + fix rõ.
- Refactor module nhỏ.
- Thêm feature minor user yêu cầu giữa sprint.

**Ví dụ đơn giản:**

**Bạn nói:** "Fix bug: button submit không trigger validation"

**Hệ thống sẽ làm:**

1. Clarify: hiểu bug + scope fix.
2. Plan: 2-3 step với file cần touch.
3. Implement: viết fix + test.
4. Review: self-check architecture + test pass.
5. Present: tóm tắt + commit message gợi ý.

**Bạn nhận được:**

- Code + test mới.
- File List.
- Commit message gợi ý.
- Self-review note.

**Thuật ngữ quan trọng:**

- **oneshot:** Mode trivial task (vd typo, comment) – skip plan + review.
- **epic-context:** Helper compile epic context khi task touch nhiều story – dùng `compile-epic-context.md`.
- **spec-template:** Template mini-spec cho task lớn hơn trivial nhưng nhỏ hơn story.
- **sync-sprint-status:** Helper update sprint-status.yaml nếu task ảnh hưởng story tracked.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ full**: Mặc định. 5 stage tuần tự.
   - Clarify → Plan → Implement → Review → Present.
   - Định tuyến → `step-01-clarify-and-route.md` với `{mode}=full`

2. **Chế độ oneshot**: Task trivial – skip plan + review chi tiết.
   - Clarify nhanh → Implement → Present. Review tối thiểu.
   - Định tuyến → `step-oneshot.md` với `{mode}=oneshot`

3. **Chế độ epic_context**: Task touch nhiều story – cần compile context epic.
   - Stage 1+ extra: chạy `compile-epic-context.md` để gom context.
   - Định tuyến → `step-01-clarify-and-route.md` với `{mode}=epic_context`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{project_name}` tên dự án.
   - Dùng `{user_name}` thoại.
   - Dùng `{communication_language}` thoại.
   - Dùng `{document_output_language}` tài liệu / commit message.
   - Dùng `{implementation_artifacts}` có thể chứa story file + sprint-status.
   - Dùng `{planning_artifacts}` đọc PRD / arch / UX nếu cần.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Clarify & Route** → `step-01-clarify-and-route.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Clarify & Route | Hiểu intent + chọn mode + verify project-context. | `step-01-clarify-and-route.md` |
| 2 | Plan | 2-5 step với file cần touch + test plan. | `step-02-plan.md` |
| 3 | Implement | Viết code + test + đảm bảo chạy được. | `step-03-implement.md` |
| 4 | Review | Self-check architecture + test + edge case. | `step-04-review.md` |
| 5 | Present | Tóm tắt + commit message + handoff. | `step-05-present.md` |

## Lưu file ở đâu

- Mặc định lưu vào `codebase + in-chat`.
- Code files (xem File List).
- Test files.
- (Optional) story file updates.
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Task scope phát hiện > 1 ngày**: Đề xuất chuyển sang `vibekit-tao-story` + `vibekit-phat-trien-story` chính thức.
- **Project-context không có**: Cảnh báo + đề xuất `vibekit-tao-ngu-canh-du-an` sau task này.
- **Architecture decision conflict với task**: DỪNG, đề xuất `vibekit-chinh-sua-prd` hoặc revisit architecture.
- **Test fail 3 attempt**: DỪNG, yêu cầu hướng dẫn user.
- **Cần dependency mới**: DỪNG, hỏi user phê duyệt.
- **Oneshot mode phát hiện task không trivial**: ABORT oneshot, chuyển full mode.

## Gợi ý chuyển tiếp

- `vibekit-danh-gia-ma-nguon`
- `vibekit-xem-truoc-checkpoint`
- `vibekit-phat-trien-story`

## Liên Kết Skill (Mesh)

**Gợi ý dùng skill khác (cùng cụm):**
- `@vibekit-go-roi` — khi: Gặp lỗi khó khi prototype nhanh
- **Cách làm (handoff minh bạch)**: KHÔNG tự chạy ngầm skill khác. Khi gặp tình huống trên, NÓI cho user biết và đề nghị họ gõ `@<tên-skill>` để mở skill đó, rồi quay lại tiếp tục. AI chỉ gợi ý, user là người kích hoạt.

<!-- vbk-wm: 717a6f0475080977 · fa6376da -->
