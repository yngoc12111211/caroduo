---
name: vibekit-tao-thiet-ke-ux
description: "Xây đặc tả thiết kế UX toàn diện qua 15 bước cộng tác – từ khám phá insight cảm xúc, design system, visual foundation, đến component strategy, journey responsive, accessibility. Đầu ra phục vụ cho design hand-off + AI agent triển khai UI nhất quán. Dùng khi user yêu cầu 'tạo thiết kế UX' hoặc 'tạo đặc tả UX'."
category: planning
module: vbk
version: 1.0.0
trigger_keywords:
  - tạo thiết kế UX
  - tạo đặc tả UX
  - UX design
  - UX specification
  - design system
source_inspiration: structural-only
---

# Tạo Đặc Tả Thiết Kế UX

## Tổng Quan

Skill xây ux-design-specification.md theo phương pháp micro-file: mỗi bước 1 file độc lập, tài liệu append-only, frontmatter `stepsCompleted` để hỗ trợ resume. Phù hợp cho UX designer hoặc PM cần định hình UX có cấu trúc trước khi vẽ Figma.

Đầu ra: ux-design-specification.md với 15 section điền dần qua các stage – từ discovery, core experience, visual foundation đến accessibility.

**Nguyên tắc:** mỗi quyết định visual/UX phải có lý do dẫn từ user journey hoặc emotion target – tránh 'vẽ vì đẹp'.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích thuật ngữ design system / heuristic / accessibility trước khi đào sâu.

### Đi nhanh (cho người đã rành)

- Có thể thảo luận motion design + micro-interaction sớm.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Đi từ ý tưởng / PRD đến đặc tả thiết kế UX đầy đủ – emotion target, design system, component, journey, responsive, accessibility.

**Khi nào dùng:**

- Đã có PRD và cần định hình UX trước khi vẽ Figma.
- Cần đặc tả UX cho team frontend triển khai nhất quán.
- Cần định hình design system cho product mới.

**Ví dụ đơn giản:**

**Bạn nói:** "Tạo thiết kế UX cho app đặt đồ ăn cho sinh viên (theo PRD đã có)"

**Hệ thống sẽ làm:**

1. Khám phá ngữ cảnh + emotion target.
2. Xác định core experience + emotional response.
3. Tìm inspiration + design directions.
4. Xây design system + visual foundation.
5. Vẽ user journeys + component strategy + UX patterns.
6. Responsive + accessibility.

**Bạn nhận được:**

- ux-design-specification.md ~200-300 dòng.
- Design system tóm tắt (color, type, spacing, motion).
- Component inventory + state matrix.
- User journey + responsive + WCAG.

**Thuật ngữ quan trọng:**

- **design system:** Bộ quy tắc + token (color, type, spacing, …) + component dùng nhất quán toàn product.
- **user journey:** Chuỗi các touch point + state user đi qua để đạt mục tiêu.
- **heuristic (Nielsen):** 10 nguyên tắc UX cổ điển: visibility of system status, match real world, …
- **WCAG:** Web Content Accessibility Guidelines – chuẩn accessibility (mức A / AA / AAA).
- **design token:** Giá trị cấu hình design (vd `color.primary.500 = #FF5722`) tách khỏi component.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ guided**: Mặc định. 15 step tuần tự với xác nhận user.
   - Dừng tương tác sau mỗi step lớn.
   - Định tuyến → `steps/step-01-init.md` với `{mode}=guided`

2. **Chế độ resume**: Tiếp tục workflow đã có sẵn.
   - Đọc `stepsCompleted` từ artifact, nhảy đến step kế.
   - Định tuyến → `steps/step-01b-continue.md` với `{mode}=resume`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` để cá nhân hoá hội thoại.
   - Dùng `{communication_language}` cho mọi câu thoại.
   - Dùng `{document_output_language}` cho artifact UX.
   - Dùng `{planning_artifacts}` lưu artifact + quét PRD đầu vào.
   - Dùng `{project_knowledge}` context dài hạn.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Init** → `steps/step-01-init.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Init | Phát hiện artifact + tạo template + chào hỏi. | `steps/step-01-init.md` |
| 2 | Resume (conditional) | Nạp lại trạng thái. | `steps/step-01b-continue.md` |
| 3 | Discovery | Persona + bối cảnh sử dụng + ràng buộc. | `steps/step-02-discovery.md` |
| 4 | Core Experience | Trải nghiệm cốt lõi user phải nhận được. | `steps/step-03-core-experience.md` |
| 5 | Emotional Response | Cảm xúc target ở mỗi touch point. | `steps/step-04-emotional-response.md` |
| 6 | Inspiration | Tham khảo product khác làm tốt + bài học. | `steps/step-05-inspiration.md` |
| 7 | Design System | Token + component nguyên tử + foundation. | `steps/step-06-design-system.md` |
| 8 | Defining Experience | Trải nghiệm signature làm sản phẩm khác biệt. | `steps/step-07-defining-experience.md` |
| 9 | Visual Foundation | Color palette + typography + iconography + imagery. | `steps/step-08-visual-foundation.md` |
| 10 | Design Directions | 2-3 hướng thiết kế khả dĩ + chọn 1. | `steps/step-09-design-directions.md` |
| 11 | User Journeys | 3-5 journey chính với touch point + state. | `steps/step-10-user-journeys.md` |
| 12 | Component Strategy | Bộ component cần xây + state matrix. | `steps/step-11-component-strategy.md` |
| 13 | UX Patterns | Pattern điều hướng, form, feedback, empty state, error. | `steps/step-12-ux-patterns.md` |
| 14 | Responsive & Accessibility | Breakpoints + adaptation strategy + WCAG. | `steps/step-13-responsive-accessibility.md` |
| 15 | Complete | Đóng artifact + tóm tắt + next. | `steps/step-14-complete.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{planning_artifacts}`.
- Đặc tả UX: `ux-design-specification.md`
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Chưa có PRD hoặc brief**: Đề xuất chạy `vibekit-tao-prd` hoặc cho user nhập brief tóm tắt làm input.
- **Brand guideline xung đột với design direction đề xuất**: Cảnh báo, ưu tiên brand guideline + tìm direction trong constraint đó.
- **WCAG check fail ở contrast**: DỪNG step-13, quay lại step-08 sửa color palette.
- **User muốn skip step**: Cảnh báo skip có thể làm artifact thiếu thông tin downstream cần. Cho phép skip nhưng note lại trong frontmatter.
- **Artifact dang dở > 7 ngày**: Xác nhận với user còn relevance không, đề xuất review lại các quyết định cũ trước khi tiếp tục.

## Gợi ý chuyển tiếp

- `vibekit-tao-kien-truc`
- `vibekit-phat-trien-story`
- `vibekit-tao-prd`
- `vibekit-chinh-sua-prd`

## Liên Kết Skill (Mesh)

**Đọc vào (artifact cần có trước):**
- `prd.md` (từ `vibekit-tao-prd`)
- Nếu artifact bắt buộc chưa có: đề nghị chạy skill tạo ra nó TRƯỚC, không hỏi lại user dữ liệu đã có.

**Ghi ra (artifact tạo ra):**
- `ux-design.md`
- Sau khi tạo, cập nhật `_vibekitvn/project-state.yaml` (artifacts + completed_skills + decisions).

<!-- vbk-wm: 717a6f0475080977 · 15093ada -->
