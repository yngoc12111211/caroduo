---
name: vibekit-dieu-chinh-huong-di
description: "Quản lý các thay đổi quan trọng (scope shift, requirement change, technical blocker) trong quá trình thực thi sprint – đề xuất sprint change proposal có cấu trúc với impact analysis + decision option. Dùng khi user nói 'correct course' hoặc 'propose sprint change'."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - correct course
  - điều chỉnh hướng đi
  - sprint change
  - propose sprint change
  - course correction
  - scope change
source_inspiration: structural-only
---

# Điều Chỉnh Hướng Đi (Course Correction)

## Tổng Quan

Khác `vibekit-chinh-sua-prd` (sửa tài liệu kế hoạch dài hạn), skill này xử lý thay đổi GIỮA sprint – cần quyết nhanh nhưng có cấu trúc.

7 stage: Discovery (hiểu trigger thay đổi) → Impact Analysis (sprint state, AC violation, risk) → Option Generation (3-4 cách xử) → Decision Support (trade-off matrix) → Documentation (sprint change proposal) → Communication (notify stakeholder) → Followthrough (track action).

**Nguyên tắc:** không tự quyết – đưa option + trade-off cho user. Mọi decision phải được documented + traceable.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích các loại sprint change + impact lens trước khi đào sâu.

### Đi nhanh (cho người đã rành)

- Đi nhanh, focus vào decision support + trade-off.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Xử lý thay đổi quan trọng giữa sprint – phân tích impact, đưa option, hỗ trợ quyết định, document lại.

**Khi nào dùng:**

- Phát hiện scope quá lớn so với capacity sprint.
- Stakeholder yêu cầu change priority giữa sprint.
- Technical blocker bất ngờ làm task không khả thi.
- Bug critical phát sinh đẩy ra ngoài sprint plan.

**Ví dụ đơn giản:**

**Bạn nói:** "Propose sprint change – endpoint X bị deprecate, story 1-3 cần rework"

**Hệ thống sẽ làm:**

1. Discovery: hiểu trigger + magnitude.
2. Impact analysis: sprint state, AC, risk.
3. Option generation: 3-4 cách xử.
4. Decision support: trade-off matrix.
5. Documentation: sprint change proposal.
6. Communication: notify stakeholder.
7. Followthrough: track action item.

**Bạn nhận được:**

- Sprint change proposal với 3-4 option + trade-off.
- Impact assessment rõ.
- Communication template cho stakeholder.
- Action item tracker.

**Thuật ngữ quan trọng:**

- **sprint change proposal:** Tài liệu đề xuất thay đổi giữa sprint với impact + option + decision.
- **magnitude:** Mức độ ảnh hưởng (minor / moderate / major / blocker).
- **trade-off matrix:** Bảng so sánh option theo nhiều tiêu chí (cost, risk, schedule, quality).

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ proactive**: User chủ động propose change.
   - Discovery hỏi rõ trigger + magnitude.
   - Định tuyến → `steps/step-01-discovery.md` với `{mode}=proactive`

2. **Chế độ reactive**: Sprint đã gặp blocker, cần xử ngay.
   - Discovery rút ngắn, ưu tiên Impact + Option.
   - Định tuyến → `steps/step-01-discovery.md` với `{mode}=reactive`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` cá nhân hoá thoại.
   - Dùng `{communication_language}` thoại.
   - Dùng `{document_output_language}` artifact.
   - Dùng `{implementation_artifacts}` chứa sprint-status.yaml + story file.
   - Dùng `{planning_artifacts}` chứa PRD/architecture cần update theo thay đổi.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Discovery** → `steps/step-01-discovery.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Discovery | Hiểu trigger thay đổi + magnitude + stakeholder liên quan. | `steps/step-01-discovery.md` |
| 2 | Impact Analysis | Sprint state, AC violation, risk, dependency chain. | `steps/step-02-impact-analysis.md` |
| 3 | Option Generation | 3-4 cách xử lý thay đổi. | `steps/step-03-option-generation.md` |
| 4 | Decision Support | Trade-off matrix + recommendation. | `steps/step-04-decision-support.md` |
| 5 | Documentation | Sprint change proposal. | `steps/step-05-documentation.md` |
| 6 | Communication | Template notify stakeholder. | `steps/step-06-communication.md` |
| 7 | Followthrough | Track action item + revisit. | `steps/step-07-followthrough.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{implementation_artifacts}/`.
- Proposal: `sprint-change-<date>-<short-desc>.md`
- Sprint state synced trong `sprint-status.yaml`
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Trigger không có evidence cụ thể**: Hỏi user evidence; nếu không có, note 'unverified trigger' trong proposal.
- **Magnitude không rõ giữa moderate/major**: Default conservative – chọn level cao hơn.
- **User muốn skip option generation, đi thẳng decision**: Cảnh báo missed alternative, document explicit acceptance trong proposal.
- **Stakeholder approve authority offline**: Note proposal là 'pending approval', không update sprint-status đến khi ack.
- **Proposal mâu thuẫn với existing PRD/architecture**: Đề xuất chạy `vibekit-chinh-sua-prd` hoặc update architecture-decision sau khi merge proposal.

## Gợi ý chuyển tiếp

- `vibekit-nhin-lai`
- `vibekit-chinh-sua-prd`
- `vibekit-phat-trien-story`

<!-- vbk-wm: 717a6f0475080977 · 4707cc44 -->
