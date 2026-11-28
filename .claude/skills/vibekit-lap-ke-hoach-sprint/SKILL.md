---
name: vibekit-lap-ke-hoach-sprint
description: "Tạo file `sprint-status.yaml` từ epic files + phát hiện trạng thái story hiện tại. Phân tích epic, trích story_key, áp state machine."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - lập kế hoạch sprint
  - sprint planning
  - tạo sprint
  - sprint plan builder
source_inspiration: structural-only
---

# Lập Kế Hoạch Sprint

## Tổng Quan

Đầu vào: epic files (`*epic*.md` hoặc `epics/index.md` sharded).

Đầu ra: `sprint-status.yaml` với epic + story + retrospective entries + state machine định nghĩa.

Phát hiện trạng thái: nếu `<story-key>.md` tồn tại trong stories/ → ít nhất `ready-for-dev`. KHÔNG hạ trạng thái cao xuống thấp.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích state machine + story_key format.

### Đi nhanh (cho người đã rành)

- Direct.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Quét epic files + tạo file sprint-status.yaml để track trạng thái mọi story.

**Khi nào dùng:**

- Sau khi `vibekit-tao-epics-va-stories` xong.
- Cần file tracking để dev workflow biết story nào next.
- Refresh sau khi thêm epic/story mới.

**Ví dụ đơn giản:**

**Bạn nói:** "Tạo sprint-status từ epics-and-stories.md"

**Hệ thống sẽ làm:**

1. Parse epic
2. Build status structure
3. Detect status
4. Generate file
5. Validate

**Bạn nhận được:**

- sprint-status.yaml với epic_count + story_count + state machine định nghĩa.

**Thuật ngữ quan trọng:**

- **story_key:** Format `<epic>-<story>-<slug>` vd `1-2-user-auth`.
- **state machine:** Epic: backlog→in-progress→done. Story: backlog→ready-for-dev→in-progress→review→done.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ default**: 5 step quét + tạo file.
   - Tuần tự.
   - Định tuyến → `steps/step-01-parse-epics.md` với `{mode}=default`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{project_name}` metadata file.
   - Dùng `{user_name}` thoại.
   - Dùng `{communication_language}` thoại.
   - Dùng `{planning_artifacts}` epic location.
   - Dùng `{implementation_artifacts}` story + sprint-status location.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Parse Epics** → `steps/step-01-parse-epics.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Parse Epics | Quét epic + trích work item. | `steps/step-01-parse-epics.md` |
| 2 | Build Structure | Build sprint status structure. | `steps/step-02-build-structure.md` |
| 3 | Detect Status | Smart detect từ story files. | `steps/step-03-detect-status.md` |
| 4 | Generate | Tạo sprint-status.yaml. | `steps/step-04-generate.md` |
| 5 | Validate | Verify + report. | `steps/step-05-validate.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{implementation_artifacts}/`.
- sprint-status.yaml
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Không tìm thấy epic files**: Đề xuất chạy `vibekit-tao-epics-va-stories` trước.
- **Sharded epic thiếu file phần**: Cảnh báo + dùng available files; note missing.
- **Story key conflict**: Cảnh báo, hỏi user.
- **sprint-status.yaml cũ có entry orphan**: Hỏi user: keep / archive / remove.

## Gợi ý chuyển tiếp

- `vibekit-trang-thai-sprint`
- `vibekit-tao-story`
- `vibekit-phat-trien-story`

<!-- vbk-wm: 717a6f0475080977 · 6a5cd2f2 -->
