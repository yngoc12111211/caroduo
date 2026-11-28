---
name: vibekit-tao-epics-va-stories
description: "Phân rã PRD thành danh sách epic (theme phát triển lớn) + stories (đơn vị dev nhỏ) để chuẩn bị cho `vibekit-tao-story` và sprint planning. Khác `vibekit-tao-story` (1 story chi tiết); skill này tạo BACKLOG cấu trúc."
category: solutioning
module: vbk
version: 1.0.0
trigger_keywords:
  - tạo epics
  - tạo stories
  - tạo danh sách epic
  - epic story breakdown
  - product backlog
source_inspiration: structural-only
---

# Tạo Epic & Story List – Phân Rã Yêu Cầu

## Tổng Quan

4 stage: Validate Prerequisites (PRD + architecture có chưa) → Design Epics (theme grouping với epic-level AC) → Create Stories (decompose mỗi epic thành 5-15 story) → Final Validation (coverage, dependency, sprint-fit).

Đầu ra: `epics-and-stories.md` với cấu trúc bảng + section mỗi epic. Mỗi story là 1-line summary + acceptance summary + dependency. CHƯA có Dev Notes – đó là job của `vibekit-tao-story` riêng từng cái.

**Nguyên tắc:** epic-level AC phải có metric. Story phải actionable trong 1 sprint. Dependency rõ ràng để sprint planner xếp thứ tự.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích epic vs story + INVEST criteria.

### Đi nhanh (cho người đã rành)

- Đi nhanh, focus dependency map.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Phân rã PRD thành epic + story để team có backlog rõ ràng.

**Khi nào dùng:**

- Đã có PRD + architecture, cần backlog để sprint planning.
- Cần overview product roadmap chia thành epic theme.
- Cần dependency map để biết epic nào làm trước.

**Ví dụ đơn giản:**

**Bạn nói:** "Tạo epic + story cho app đặt đồ ăn theo PRD đã có"

**Hệ thống sẽ làm:**

1. Validate: PRD + architecture đầy đủ?
2. Design epics: 3-7 theme từ PRD.
3. Create stories: 5-15 story / epic.
4. Final validation: coverage + dependency + sprint-fit.

**Bạn nhận được:**

- epics-and-stories.md với:
-   • 3-7 epic + epic-level AC.
-   • 5-15 story / epic + 1-line summary.
-   • Dependency graph.
-   • Sprint-fit estimate.

**Thuật ngữ quan trọng:**

- **epic:** Theme phát triển lớn, gồm nhiều story – thường 1-3 sprint.
- **story:** Đơn vị dev nhỏ – 1 sprint, ≤ 5 day work.
- **INVEST:** Independent / Negotiable / Valuable / Estimable / Small / Testable – tiêu chí story tốt.
- **dependency:** Story A blocks B nếu B cần A xong trước.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ full**: Mặc định. PRD đầy đủ → tạo full backlog.
   - 4 stage tuần tự.
   - Định tuyến → `steps/step-01-validate-prerequisites.md` với `{mode}=full`

2. **Chế độ incremental**: Đã có epics, thêm story cho 1 epic cụ thể.
   - Skip stage 1+2, đi thẳng stage 3 cho epic chỉ định.
   - Định tuyến → `steps/step-03-create-stories.md` với `{mode}=incremental`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` thoại.
   - Dùng `{communication_language}` thoại.
   - Dùng `{document_output_language}` artifact.
   - Dùng `{planning_artifacts}` đọc PRD + architecture, lưu epics file.
   - Dùng `{implementation_artifacts}` có thể chứa sprint-status để verify.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Validate Prerequisites** → `steps/step-01-validate-prerequisites.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Validate Prerequisites | PRD + architecture có đủ? | `steps/step-01-validate-prerequisites.md` |
| 2 | Design Epics | 3-7 theme từ PRD + epic-level AC. | `steps/step-02-design-epics.md` |
| 3 | Create Stories | 5-15 story / epic. | `steps/step-03-create-stories.md` |
| 4 | Final Validation | Coverage + dependency + sprint-fit. | `steps/step-04-final-validation.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{planning_artifacts}/`.
- Backlog: `epics-and-stories.md`
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **PRD chưa có functional requirement**: Đề xuất `vibekit-chinh-sua-prd` bổ sung trước.
- **Architecture chưa có module boundary**: Đề xuất `vibekit-tao-kien-truc` trước.
- **Epic > 3 sprint**: Cảnh báo + đề xuất split thành 2 epic nhỏ.
- **Story > 5 day**: Tự split thành 2 story nhỏ.
- **Circular dependency**: DỪNG, identify cycle, đề xuất resequence.
- **Coverage gap (PRD req không có story)**: Iterate với user thêm story hoặc note 'deferred'.

## Gợi ý chuyển tiếp

- `vibekit-tao-story`
- `vibekit-kiem-tra-san-sang-trien-khai`
- `vibekit-phat-trien-story`

## Liên Kết Skill (Mesh)

**Đọc vào (artifact cần có trước):**
- `architecture.md` (từ `vibekit-tao-kien-truc`)
- `prd.md` (từ `vibekit-tao-prd`) — **bắt buộc**
- Nếu artifact bắt buộc chưa có: đề nghị chạy skill tạo ra nó TRƯỚC, không hỏi lại user dữ liệu đã có.

**Ghi ra (artifact tạo ra):**
- `epics-stories.md`
- Sau khi tạo, cập nhật `_vibekitvn/project-state.yaml` (artifacts + completed_skills + decisions).

<!-- vbk-wm: 717a6f0475080977 · be49a543 -->
