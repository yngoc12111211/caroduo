---
name: vibekit-tao-story
description: "Tạo file story chuyên biệt chứa đầy đủ ngữ cảnh mà dev agent cần để triển khai sau này: AC + Tasks/Subtasks + Dev Notes (yêu cầu kiến trúc + đặc tả kỹ thuật + bài học story trước). Dùng khi user nói 'create the next story' hoặc 'create story [identifier]'."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - tạo story
  - create story
  - create the next story
  - story file
  - sprint story
source_inspiration: structural-only
---

# Tạo Story – Story File với Đầy Đủ Ngữ Cảnh

## Tổng Quan

Story = đơn vị dev nhỏ nhất – mô tả 1 tính năng từ góc nhìn user. Skill này TẠO story file (với context cần thiết để dev không phải hỏi lại). Khác `vibekit-tao-epics-va-stories` (decompose epic → list of stories); skill này focus vào MỘT story chi tiết.

6 stage: Discovery (story key + nguồn input) → Validation (epic, PRD, architecture, UX) → Context Compilation (gom Dev Notes) → AC Drafting (Given-When-Then) → Tasks Decomposition → Quality Check (DoD).

**Nguyên tắc:** Dev Notes đủ context dev không cần ngắt để hỏi. Mỗi AC đo được. Mỗi task có scope rõ ≤ 1 ngày.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích story format + AC pattern + dev notes purpose trước.

### Đi nhanh (cho người đã rành)

- Đi nhanh, focus dev notes quality.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Tạo file story chứa đầy đủ ngữ cảnh để dev agent triển khai mà không phải hỏi lại.

**Khi nào dùng:**

- Đã có epic (từ `vibekit-tao-epics-va-stories`) và cần story file chi tiết.
- Cần story sẵn-sàng cho `vibekit-phat-trien-story` thực thi.
- Sau course correction phát sinh story mới.

**Ví dụ đơn giản:**

**Bạn nói:** "Create the next story trong sprint hiện tại"

**Hệ thống sẽ làm:**

1. Discovery: tìm story_key tiếp theo từ sprint-status.
2. Validation: epic + PRD + architecture + UX có sẵn?
3. Context compilation: gom Dev Notes từ artifact.
4. AC drafting: Given-When-Then đo được.
5. Tasks decomposition: chia ≤ 1 ngày mỗi task.
6. Quality check: DoD checklist + sprint-status update.

**Bạn nhận được:**

- Story file `<story-key>.md` với:
-   • Acceptance Criteria
-   • Tasks/Subtasks (checkbox)
-   • Dev Notes (kiến trúc + spec + bài học)
-   • Status = ready-for-dev
- Sprint-status updated.

**Thuật ngữ quan trọng:**

- **story_key:** Định danh duy nhất `epic-story-tên` (vd `1-2-user-auth`).
- **Dev Notes:** Phần quan trọng nhất story – chứa toàn ngữ cảnh dev cần.
- **AC (Given-When-Then):** Format AC đo được: Given <state>, When <action>, Then <result>.
- **DoD:** Definition of Done – tiêu chí story thực sự xong.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ next_in_sprint**: Mặc định. Tìm story_key tiếp theo trong sprint.
   - Đọc sprint-status, chọn story_key chưa có file.
   - Định tuyến → `steps/step-01-discovery.md` với `{mode}=next_in_sprint`

2. **Chế độ manual_id**: User cung cấp story identifier cụ thể.
   - Skip sprint discovery, dùng identifier user đưa.
   - Định tuyến → `steps/step-01-discovery.md` với `{mode}=manual_id`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{project_name}` tên dự án.
   - Dùng `{user_name}` thoại.
   - Dùng `{communication_language}` thoại.
   - Dùng `{document_output_language}` story file.
   - Dùng `{implementation_artifacts}` lưu story file + sprint-status.
   - Dùng `{planning_artifacts}` đọc PRD + architecture + UX.
   - Dùng `{project_knowledge}` context dài hạn.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Discovery** → `steps/step-01-discovery.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Discovery | Xác định story_key + nguồn input artifact. | `steps/step-01-discovery.md` |
| 2 | Validation | Verify epic + PRD + architecture + UX có sẵn. | `steps/step-02-validation.md` |
| 3 | Context Compilation | Gom Dev Notes từ tất cả artifact. | `steps/step-03-context-compilation.md` |
| 4 | AC Drafting | Viết AC Given-When-Then đo được. | `steps/step-04-ac-drafting.md` |
| 5 | Tasks Decomposition | Chia thành task/subtask ≤ 1 ngày. | `steps/step-05-tasks-decomposition.md` |
| 6 | Quality Check | DoD checklist + sprint-status update. | `steps/step-06-quality-check.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{implementation_artifacts}/`.
- Story: `<story-key>.md`
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Không có epic**: Đề xuất `vibekit-tao-epics-va-stories` trước.
- **PRD thiếu functional req cho story**: Đề xuất `vibekit-chinh-sua-prd` để bổ sung.
- **story_key conflict (đã có file)**: Hỏi user: overwrite / merge / chọn key khác.
- **Sprint-status không có story_key**: Đề xuất add vào sprint-status hoặc skip sprint tracking.
- **AC không đo được**: Iterate với user đến khi mỗi AC có metric / state cụ thể.
- **Task > 1 ngày**: Tự split thành 2-3 subtask, hoặc đề xuất tách story.

## Gợi ý chuyển tiếp

- `vibekit-phat-trien-story`
- `vibekit-danh-gia-ma-nguon`
- `vibekit-dieu-chinh-huong-di`

## Liên Kết Skill (Mesh)

**Đọc vào (artifact cần có trước):**
- `epics-stories.md` (từ `vibekit-tao-epics-va-stories`)
- Nếu artifact bắt buộc chưa có: đề nghị chạy skill tạo ra nó TRƯỚC, không hỏi lại user dữ liệu đã có.

**Ghi ra (artifact tạo ra):**
- `story-{id}.md`
- Sau khi tạo, cập nhật `_vibekitvn/project-state.yaml` (artifacts + completed_skills + decisions).

<!-- vbk-wm: 717a6f0475080977 · 05ca5550 -->
