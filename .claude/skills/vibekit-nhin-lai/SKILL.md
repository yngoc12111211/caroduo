---
name: vibekit-nhin-lai
description: "Đánh giá sau epic – rút bài học, chấm thành công, recommendation cho epic kế. Khác `vibekit-dieu-chinh-huong-di` (xử lý change giữa sprint); skill này nhìn lại sau khi epic đã đóng. Dùng khi user nói 'run a retrospective' hoặc 'lets retro the epic [epic]'."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - retrospective
  - retro
  - nhìn lại
  - đánh giá sau epic
  - postmortem epic
  - lessons learned
source_inspiration: structural-only
---

# Nhìn Lại – Epic Retrospective

## Tổng Quan

7 stage: Discovery (epic context + scope retro) → Outcome Assessment (vs success criteria) → Process Review (workflow + tooling) → Team Reflection (collaboration, morale, blocker) → Lessons Extraction (what went well / poorly / surprises) → Action Planning (3-5 action item cho epic kế) → Documentation (retro report + sprint-status close).

Format: blameless – tập trung HỆ THỐNG + PROCESS, không cá nhân. Mọi lesson phải actionable cho epic kế.

**Nguyên tắc:** retro = học, không tìm lỗi cá nhân. Action item cụ thể với owner + due. Defer action không khả thi → flag + revisit sau.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích retro philosophy + blameless principle + format.

### Đi nhanh (cho người đã rành)

- Đi nhanh, focus action item + lesson.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Đánh giá epic vừa kết thúc – cái gì tốt / chưa tốt / surprise / bài học – rồi đề xuất action cho epic kế.

**Khi nào dùng:**

- Sau khi epic đóng (mọi story done hoặc deferred).
- Trước khi bắt đầu epic kế.
- Sau release lớn để đánh giá tổng thể.
- Khi team feel có pattern lặp lại cần break.

**Ví dụ đơn giản:**

**Bạn nói:** "Run retrospective cho Epic 2 (Catalog & Search)"

**Hệ thống sẽ làm:**

1. Discovery: epic context + scope retro.
2. Outcome assessment vs success criteria.
3. Process review: workflow + tooling.
4. Team reflection: collab + morale + blocker.
5. Lessons extraction: tốt / chưa / surprise.
6. Action planning: 3-5 action.
7. Documentation: retro report + close epic.

**Bạn nhận được:**

- Retro report `retro-<epic-key>-<date>.md`.
- Outcome scoresheet vs success criteria.
- Lesson list (what went well / poorly / surprises).
- 3-5 action item cho epic kế với owner + due.

**Thuật ngữ quan trọng:**

- **blameless:** Focus HỆ THỐNG + PROCESS, không cá nhân – để team thoải mái chia sẻ.
- **outcome assessment:** So thực tế delivered vs success criteria epic-level.
- **lesson:** Insight có thể action – không phải rant chung chung.
- **action item:** Việc cụ thể, có owner + due date, áp dụng cho epic kế.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ full**: Mặc định. 7 stage tuần tự.
   - Đầy đủ retro với report formal.
   - Định tuyến → `steps/step-01-discovery.md` với `{mode}=full`

2. **Chế độ quick**: Retro nhanh – skip team reflection chi tiết, chỉ làm outcome + lesson + action.
   - Skip stage 4.
   - Định tuyến → `steps/step-01-discovery.md` với `{mode}=quick`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` thoại.
   - Dùng `{communication_language}` thoại.
   - Dùng `{document_output_language}` report.
   - Dùng `{implementation_artifacts}` đọc story file + sprint-status.
   - Dùng `{planning_artifacts}` đọc PRD + epic file.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Discovery** → `steps/step-01-discovery.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Discovery | Epic context + scope retro. | `steps/step-01-discovery.md` |
| 2 | Outcome Assessment | Vs success criteria. | `steps/step-02-outcome-assessment.md` |
| 3 | Process Review | Workflow + tooling. | `steps/step-03-process-review.md` |
| 4 | Team Reflection | Collaboration + morale + blocker. | `steps/step-04-team-reflection.md` |
| 5 | Lessons Extraction | Went well / poorly / surprises. | `steps/step-05-lessons-extraction.md` |
| 6 | Action Planning | 3-5 action item cho epic kế. | `steps/step-06-action-planning.md` |
| 7 | Documentation | Retro report + close epic state. | `steps/step-07-documentation.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{implementation_artifacts}/`.
- Retro: `retro-<epic-key>-<date>.md`
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Epic chưa close (còn story in-progress)**: Cảnh báo + đề xuất finish hoặc explicitly cut/defer story còn lại trước retro.
- **Không có epic file**: Hỏi user epic context manual + tạo epic-level AC retroactively.
- **Outcome data không có (không track metric)**: Note 'không có data đo', dùng qualitative assessment.
- **Team reflection mâu thuẫn giữa member**: Note cả 2 perspective – không force consensus. Có thể là lesson về psychological safety.
- **Action item conflict với resource hiện có**: Defer + flag, revisit retro kế. Không pretend action được.
- **Lesson 'too general'**: Iterate với user đến khi specific actionable.

## Gợi ý chuyển tiếp

- `vibekit-tao-epics-va-stories`
- `vibekit-tao-story`
- `vibekit-dieu-chinh-huong-di`

<!-- vbk-wm: 717a6f0475080977 · b7872302 -->
