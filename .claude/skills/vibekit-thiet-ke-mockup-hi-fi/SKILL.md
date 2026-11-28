---
name: vibekit-thiet-ke-mockup-hi-fi
description: "Tạo mockup hi-fi cho landing / app screen / dashboard bằng 1 file HTML standalone (React + Tailwind CDN) – mở trình duyệt thấy ngay, không build pipeline. Workflow 6 stage: Brief → Direction (3 hướng visual) → Wireframe → Hi-Fi v1 → 2 variation → Polish. Dùng khi user nói 'làm mockup', 'làm landing đẹp', 'design trang chủ'."
category: planning
module: vbk
version: 1.0.0
trigger_keywords:
  - mockup hi-fi
  - thiết kế mockup
  - làm landing đẹp
  - landing page
  - mockup html
  - thiết kế trang chủ
  - hi-fi prototype
  - htmlmockup
source_inspiration: structural-only
---

# Thiết Kế Mockup Hi-Fi (HTML Standalone)

## Tổng Quan

Mockup là tài liệu giao tiếp – không phải code production. Một HTML standalone 30 phút tốt hơn Figma 3 ngày: dev mở luôn được, copy được, inspect được, in screenshot được.

6 stage: Brief intake (audience/screen/brand) → Direction (3 hướng visual khác nhau) → Wireframe (low-fi structure) → Hi-Fi v1 (1 hướng đầy đủ) → Variation (2 hướng còn lại trên cùng cấu trúc) → Polish (responsive, edge case, a11y).

Ràng buộc: 1 HTML file = 1 mockup. React via esm.sh, Tailwind via CDN, ảnh từ public source (Unsplash CDN / Wikimedia Commons / Met Museum API). Honest placeholder ('ô xám + label' khi chưa có asset thật) > fake data.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích 6 stage + lý do 3 variation trước khi bắt đầu. Show stage 1-2 chậm, hỏi xác nhận.

### Đi nhanh (cho người đã rành)

- Skip giải thích, dump trực tiếp 3 mockup HTML kèm decision log.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Biến mô tả ngắn ('landing cho startup AI giáo dục VN, audience phụ huynh') thành 3 file HTML mockup mở trình duyệt thấy ngay – mỗi file 1 hướng visual khác nhau để chọn.

**Khi nào dùng:**

- Trước khi code – cần thấy sản phẩm trông ra sao.
- Pitch khách hàng / nhà đầu tư – cần demo trực quan.
- A/B 3 hướng visual để chọn 1 trước khi đầu tư code.
- Designer freelance vắng – AI làm draft trước.

**Ví dụ đơn giản:**

**Bạn nói:** "Landing cho startup AI giáo dục VN, audience phụ huynh có con 6-12 tuổi, mood đáng tin + ấm áp."

**Hệ thống sẽ làm:**

1. Hỏi audience + screen + brand spec + mood.
2. Đề xuất 3 hướng visual khác nhau (vd Editorial Trust / Warm Playful / Modern Calm).
3. Vẽ wireframe low-fi xác nhận cấu trúc.
4. Render Hi-Fi v1 cho hướng đầu tiên.
5. Render 2 variation cho 2 hướng còn lại.
6. Polish: mobile 375px, edge case text dài, contrast WCAG.

**Bạn nhận được:**

- 3 file HTML mockup standalone, mở trình duyệt thấy ngay.
- _brief.md ghi audience/intent đã capture.
- _decisions.md ghi direction đã chọn + lý do.
- Mỗi mockup chạy không cần npm install.

**Thuật ngữ quan trọng:**

- **direction:** Hướng visual – tổng hợp palette + typography + composition + tone. Vd 'Editorial Trust' = serif display + warm neutrals + grid 12-col + ảnh thật.
- **wireframe:** Low-fi layout chỉ có box + text + label, không màu/ảnh thật – để confirm cấu trúc trước khi tô màu.
- **variation:** Cùng cấu trúc, khác direction. Vd v1 Editorial, v2 Playful, v3 Brutalist – cùng section nhưng khác palette/font/composition.
- **honest placeholder:** Ô xám + label rõ ('logo client' / 'screenshot dashboard') thay vì fake data trông như thật. Đỡ user lầm tưởng đã có asset.
- **esm.sh:** CDN cho ESM module, dùng để import React/lucide-react vào HTML standalone không cần build.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ full**: Đủ 6 stage – cho landing / app screen quan trọng (1 mockup chính).
   - Hỏi 4 câu brief, đề xuất 3 direction, render đủ 3 variation.
   - Output: 3 HTML + _brief.md + _decisions.md.
   - Định tuyến → `steps/step-01-brief.md` với `{mode}=full`

2. **Chế độ quick**: Chỉ 1 variation – cho iterate nhanh hoặc internal tool screen.
   - Hỏi 2 câu (screen + mood), skip 3 direction, render 1 mockup.
   - Output: 1 HTML + _brief.md.
   - Định tuyến → `steps/step-01-brief.md` với `{mode}=quick`

3. **Chế độ responsive**: 1 mockup nhưng có 3 viewport (mobile 375 / tablet 768 / desktop 1440) trong cùng file.
   - Như full nhưng mỗi variation có 3 viewport iframe trong cùng HTML.
   - Output: 3 HTML × 3 viewport = 1 file/variation, scrollable.
   - Định tuyến → `steps/step-01-brief.md` với `{mode}=responsive`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` thoại.
   - Dùng `{communication_language}` thoại.
   - Dùng `{planning_artifacts}` lưu mockup HTML + brief + decisions.
   - Dùng `{brand_assets_path}` thư mục logo SVG / màu / font / screenshot tham chiếu (nếu user có).
   - Dùng `{mockup_screen}` screen cần thiết kế (landing / dashboard / login / pricing / app home / settings).
   - Dùng `{mockup_audience}` đối tượng đích.
   - Dùng `{mockup_intent}` hành động kỳ vọng từ user (mua / đăng ký / hiểu / quyết định).
   - Dùng `{mockup_mood}` 2-3 tính từ cảm xúc (vd 'đáng tin + ấm áp' / 'năng động + trẻ' / 'tinh tế + cao cấp').

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Brief Intake** → `steps/step-01-brief.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Brief Intake | Hỏi 4 câu (audience / screen / intent / mood) + brand assets nếu có. | `steps/step-01-brief.md` |
| 2 | Direction | Đề xuất 3 hướng visual khác nhau, user chọn 1 làm v1 chính. | `steps/step-02-direction.md` |
| 3 | Wireframe | Low-fi layout xác nhận cấu trúc trước khi tô màu. | `steps/step-03-wireframe.md` |
| 4 | Hi-Fi v1 | Render 1 mockup HTML đầy đủ cho direction chính. | `steps/step-04-hifi-v1.md` |
| 5 | Variation | Render 2 mockup còn lại cho 2 direction phụ. | `steps/step-05-variation.md` |
| 6 | Polish | Mobile 375px, edge case text dài, contrast WCAG, micro-interaction. | `steps/step-06-polish.md` |

## Lưu file ở đâu

- Mặc định lưu vào `planning_artifacts/design/mockups/`.
- {screen}-v1-{direction}.html (winner mockup)
- {screen}-v2-{direction}.html (variation 2)
- {screen}-v3-{direction}.html (variation 3)
- {screen}-final.html (winner sau polish)
- _wireframe-{screen}.html (low-fi structure)
- _brief.md (4 câu định hướng đã capture)
- _decisions.md (3 direction đã đề xuất + chọn + lý do)
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **User nói "làm landing đẹp" không brief**: Hỏi 4 câu định hướng trước (Q1-Q4 ở step-01). Không bắt đầu khi thiếu.
- **User chỉ cho 1 direction, không muốn 3 variation**: Đề nghị mode `quick` (1 mockup). Lưu ý user "chọn-trộn từ 3 variation thường tốt hơn 1 hướng cố định".
- **User không có brand assets**: Đề xuất tạo từ 0 dựa trên audience + mood. Set placeholder rõ cho logo (ô xám 120×40 + label 'logo client').
- **Audience yêu cầu mâu thuẫn mood**: Báo conflict (vd "phụ huynh + brutalist cyber"). Đề xuất 2 mood thay thế phù hợp hơn.
- **Mockup render xong user không hài lòng v1**: KHÔNG redo từ đầu. Hỏi cụ thể chiều nào sai (palette / hierarchy / tone), tweak chỉ chiều đó. Nếu sai direction tổng thể → quay stage 2 chọn direction khác.

## Gợi ý chuyển tiếp

- `vibekit-danh-gia-thiet-ke`
- `vibekit-agent-thiet-ke-hi-fi`
- `vibekit-tao-thiet-ke-ux`

## Liên Kết Skill (Mesh)

**Đọc vào (artifact cần có trước):**
- `ux-design.md` (từ `vibekit-tao-thiet-ke-ux`)
- Nếu artifact bắt buộc chưa có: đề nghị chạy skill tạo ra nó TRƯỚC, không hỏi lại user dữ liệu đã có.

**Ghi ra (artifact tạo ra):**
- `mockups.md`
- Sau khi tạo, cập nhật `_vibekitvn/project-state.yaml` (artifacts + completed_skills + decisions).

<!-- vbk-wm: 717a6f0475080977 · ab218b17 -->
