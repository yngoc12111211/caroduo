---
name: vibekit-danh-gia-ma-nguon
description: "Đánh giá thay đổi code phản biện qua 3 lớp song song (Thợ Săn Mù Quáng, Thợ Săn Edge Case, Kiểm Toán Viên Chấp Nhận) với phân loại có cấu trúc (decision_needed / patch / defer / dismiss). Dùng khi user nói 'review code này' hoặc 'đánh giá diff'."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - đánh giá code
  - review code
  - code review
  - đánh giá mã nguồn
  - phản biện code
source_inspiration: structural-only
---

# Đánh Giá Mã Nguồn (Code Review)

## Tổng Quan

Skill thu thập diff từ nhiều nguồn (PR, commit, branch, staged, uncommitted, user-provided), spawn 3 sub-agent layer độc lập để review song song, sau đó normalize + dedupe + classify findings và trình bày kết quả actionable.

3 lớp review: Blind Hunter (chỉ nhận diff – không bias từ context), Edge Case Hunter (diff + project read access), Acceptance Auditor (diff + spec + context docs – chỉ chạy mode `full`).

**Nguyên tắc:** không nhiễu, không bịa. Khi phân vân giữa loại finding, chọn loại bảo thủ hơn. Báo rõ lớp nào fail nếu không thu được kết quả.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích diff mode + 3 layer + classification trước khi chạy. Tóm tắt từng phần dễ hiểu.

### Đi nhanh (cho người đã rành)

- Đi nhanh, dùng git command sẵn, focus vào findings.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Review code thay đổi qua 3 góc nhìn phản biện song song để tìm bug, edge case, vi phạm spec; sau đó phân loại findings để bạn biết cái nào sửa ngay, cái nào hỏi user, cái nào defer.

**Khi nào dùng:**

- Sau khi dev story xong, trước khi merge.
- Có PR / commit / branch cần đánh giá độc lập.
- Nghi có bug ẩn hoặc edge case bị bỏ qua.

**Ví dụ đơn giản:**

**Bạn nói:** "Review thay đổi đang staged trong branch hiện tại"

**Hệ thống sẽ làm:**

1. Xác định mục tiêu review từ context (PR / staged / branch diff …).
2. Build diff + load spec/story file (nếu có).
3. Spawn 3 layer: Blind Hunter, Edge Case Hunter, Acceptance Auditor.
4. Normalize + dedupe + classify findings (decision_needed / patch / defer / dismiss).
5. Trình bày actionable list với location + recommendation.

**Bạn nhận được:**

- Báo cáo review actionable với findings phân loại.
- Cảnh báo nếu lớp review nào fail.
- Recommendation cụ thể cho từng patch.

**Thuật ngữ quan trọng:**

- **diff:** Đầu ra git diff – thay đổi giữa 2 trạng thái code.
- **Blind Hunter:** Sub-agent CHỈ nhận diff, không có spec/context – tìm bug logic + smell mà không bias từ intent.
- **Edge Case Hunter:** Sub-agent nhận diff + read access – tìm boundary condition, null/empty/timeout/permission.
- **Acceptance Auditor:** Sub-agent nhận diff + spec + context – check vi phạm AC, lệch khỏi intent.
- **review_mode:** `full` (có spec) hoặc `no-spec` (không có spec → bỏ Auditor).

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ full**: Có spec/story file → chạy đủ 3 layer.
   - Load spec_file + frontmatter context docs.
   - Acceptance Auditor active.
   - decision_needed category được phép.
   - Định tuyến → `steps/step-01-gather-context.md` với `{mode}=full`

2. **Chế độ no_spec**: Không có spec → bỏ Acceptance Auditor, chỉ 2 layer còn lại.
   - decision_needed → demote thành patch (nếu fix rõ) hoặc defer (nếu không rõ).
   - Cảnh báo user 'Acceptance Auditor bị bỏ qua – không có spec'.
   - Định tuyến → `steps/step-01-gather-context.md` với `{mode}=no_spec`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{project_name}` tên dự án để dùng trong báo cáo.
   - Dùng `{user_name}` để cá nhân hoá hội thoại.
   - Dùng `{communication_language}` cho mọi câu thoại.
   - Dùng `{document_output_language}` cho báo cáo output.
   - Dùng `{user_skill_level}` phong cách hội thoại.
   - Dùng `{planning_artifacts}` có thể chứa spec file.
   - Dùng `{implementation_artifacts}` chứa story file + sprint-status.yaml + prompt files khi degraded.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Thu Thập Ngữ Cảnh** → `steps/step-01-gather-context.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Thu Thập Ngữ Cảnh | Xác định diff + load spec + story (nếu có). | `steps/step-01-gather-context.md` |
| 2 | Đánh Giá 3 Lớp Song Song | Spawn Blind / Edge Case / Acceptance Auditor. | `steps/step-02-review.md` |
| 3 | Phân Loại Findings | Normalize + dedupe + classify (decision_needed / patch / defer / dismiss). | `steps/step-03-triage.md` |
| 4 | Trình Bày Kết Quả | Báo cáo actionable với recommendation. | `steps/step-04-present.md` |

## Lưu file ở đâu

- Mặc định lưu vào `in-chat (mặc định) hoặc {implementation_artifacts}/`.
- Báo cáo review (markdown).
- Degraded prompts (nếu sub-agent unavailable): `review-prompt-<layer>.md`.
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Không xác định được mục tiêu review qua 4 tầng đầu**: Rơi xuống Tầng 5 – hỏi user 5 option.
- **Diff rỗng**: DỪNG: 'Không có gì để review.'
- **Diff > 3000 dòng**: Cảnh báo + đề xuất chia nhóm file.
- **Spec file không tồn tại / không đọc được**: Demote review_mode → no-spec, cảnh báo user.
- **Sub-agent spawning unavailable**: Degraded mode: tạo 3 prompt file + DỪNG chờ user paste kết quả.
- **Layer fail / rỗng**: Append vào failed_layers, tiếp tục layer khác. Cảnh báo ở step-03 + step-04.
- **Sau dedupe + dismiss còn 0 finding nhưng có failed_layers**: KHÔNG tuyên bố clean. Cảnh báo 'review có thể chưa đầy đủ'.

## Gợi ý chuyển tiếp

- `vibekit-phat-trien-story`
- `vibekit-chinh-sua-prd`

## Liên Kết Skill (Mesh)

**Gợi ý dùng skill khác (cùng cụm):**
- `@vibekit-go-roi` — khi: Phát hiện bug cần điều tra nguyên nhân sâu khi review
- **Cách làm (handoff minh bạch)**: KHÔNG tự chạy ngầm skill khác. Khi gặp tình huống trên, NÓI cho user biết và đề nghị họ gõ `@<tên-skill>` để mở skill đó, rồi quay lại tiếp tục. AI chỉ gợi ý, user là người kích hoạt.

<!-- vbk-wm: 717a6f0475080977 · 691c1746 -->
