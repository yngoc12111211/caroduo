---
name: vibekit-tao-infographic
description: "Biến số liệu khô (báo cáo, KPI, thống kê) thành 1 file HTML infographic standalone in được A3/A4 portrait. Output gồm 5 archetype: stat-board, process flow, comparison, timeline, ecosystem map. Inline SVG chart không dependency. Dùng khi user nói 'làm infographic', 'data viz', 'biểu đồ thống kê', 'one-pager số liệu'."
category: planning
module: vbk
version: 1.0.0
trigger_keywords:
  - infographic
  - data viz
  - data visualization
  - biểu đồ thống kê
  - one-pager số liệu
  - bản đồ hệ sinh thái
  - làm infographic
  - trực quan hoá số liệu
source_inspiration: structural-only
---

# Tạo Infographic & Data Visualization (HTML Standalone)

## Tổng Quan

Infographic = số liệu + cấu trúc kể chuyện + visual nhịp. Số liệu rời = bảng Excel; số liệu có narrative = infographic. AI điều chỉnh archetype theo loại data.

5 archetype clean-room: (1) Stat Board – KPI big number lưới 3×3, (2) Process Flow – chuỗi bước có mũi tên, (3) Comparison – 2-3 cột so sánh cạnh nhau, (4) Timeline – mốc thời gian dọc/ngang, (5) Ecosystem Map – các khối liên kết theo cluster.

Output 1 file HTML standalone, A3 portrait (1240×1754) hoặc A4 portrait (827×1169) tuỳ context. Inline SVG, không Chart.js / D3 dependency – AI tự vẽ path để giữ purity và print-friendly.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích 5 archetype + lý do chọn 1. Show outline trước khi render.

### Đi nhanh (cho người đã rành)

- Skip giải thích, hỏi data + archetype, render.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Biến set số liệu (vd '10 KPI quý + 5 mốc thời gian + 3 segment so sánh') thành 1 file HTML infographic A3/A4 in được.

**Khi nào dùng:**

- Báo cáo cuối quý / cuối năm cần 1 trang trực quan.
- Pitch deck cần slide data-heavy tách riêng.
- Newsletter / bản tin nội bộ cần highlight 5-10 số.
- One-pager market research / competitor analysis.

**Ví dụ đơn giản:**

**Bạn nói:** "Infographic A3 báo cáo edtech VN 2025: 8 KPI thị trường + timeline 4 mốc luật giáo dục + so sánh 3 phân khúc K-12 / đại học / nghề."

**Hệ thống sẽ làm:**

1. Hỏi data + audience + định dạng (A3/A4).
2. Match data → 1-2 archetype phù hợp.
3. Outline cấu trúc khối + thứ tự đọc.
4. Chọn visual direction (link MK skill).
5. Render HTML standalone với inline SVG chart.
6. Self-review + export PNG/PDF.

**Bạn nhận được:**

- 1 file HTML infographic standalone (mở trình duyệt + Ctrl+P → PDF).
- PNG export (Playwright) cho paste social/deck.
- Outline markdown cấu trúc khối + data source.
- _decisions.md (archetype + direction + format chốt).

**Thuật ngữ quan trọng:**

- **archetype:** Khung cấu trúc infographic – stat-board / process / comparison / timeline / ecosystem. Mỗi archetype phù hợp 1 loại data.
- **stat-board:** Lưới 3×3 hoặc 2×4 các KPI big number + caption ngắn. Phù hợp khi data là 6-12 con số rời.
- **ecosystem map:** Bản đồ các khối/logo theo cluster – ai làm gì trong ngành. Phù hợp landscape competitor / partner network.
- **data ink ratio:** Tỷ lệ mực dùng để hiển thị data trên tổng mực. Cao = ít trang trí thừa. Vd Tufte. Mục tiêu ≥0.6.
- **A3 portrait:** 297×420mm = 1240×1754px @150dpi. Print 1 tờ A3, hoặc xem digital scroll dọc.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ full**: Infographic hi-fi A3/A4 in được + PNG export + outline.
   - Đủ 6 stage: brief → archetype → outline → direction → render → export.
   - Định tuyến → `steps/step-01-brief.md` với `{mode}=full`

2. **Chế độ quick**: Stat board 1 archetype, A4 portrait, render nhanh không direction iterate.
   - Mặc định direction Modern Calm. Render 1 archetype duy nhất.
   - Định tuyến → `steps/step-01-brief.md` với `{mode}=quick`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` thoại.
   - Dùng `{communication_language}` thoại.
   - Dùng `{planning_artifacts}` lưu HTML + PNG + outline.
   - Dùng `{brand_assets_path}` logo + màu (nếu có brand guidelines).
   - Dùng `{infographic_topic}` chủ đề (vd 'edtech VN 2025', 'roadmap startup year 1').
   - Dùng `{infographic_format}` A3 portrait / A4 portrait / square 1080.
   - Dùng `{infographic_archetype}` stat-board / process / comparison / timeline / ecosystem.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Brief Intake** → `steps/step-01-brief.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Brief Intake | Lấy data + audience + định dạng + chủ đề. | `steps/step-01-brief.md` |
| 2 | Archetype Match | Match data → 1-2 archetype phù hợp, user chọn 1. | `steps/step-02-archetype.md` |
| 3 | Outline | Cấu trúc khối + thứ tự đọc + data binding. | `steps/step-03-outline.md` |
| 4 | Visual Direction | Reuse direction-presets từ MK skill, lock palette + font. | `steps/step-04-direction.md` |
| 5 | Render HTML | HTML standalone với inline SVG chart, no JS dependency. | `steps/step-05-render.md` |
| 6 | Export | PNG (Playwright) + PDF (Ctrl+P) + checklist data nguồn. | `steps/step-06-export.md` |

## Lưu file ở đâu

- Mặc định lưu vào `planning_artifacts/infographics/`.
- {name}.html (infographic chính, in A3/A4 hoặc xem digital)
- {name}-outline.md (cấu trúc khối + data binding)
- {name}-export.png (PNG raster Playwright)
- {name}-checklist.md (checklist data source)
- _decisions.md (archetype + direction + format chốt)
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Data <5 số / sự kiện cụ thể**: KHÔNG render. Đề nghị quay lại research – infographic ít data sẽ trông trống và buồn cười.
- **Data không có nguồn**: Yêu cầu user cung cấp nguồn TRƯỚC khi render. Vẽ infographic không nguồn = mất uy tín pro audience.
- **Data hỗn hợp nhiều loại (KPI + timeline + comparison)**: Đề nghị split 2-3 infographic riêng. KHÔNG merge ép 1 trang – sẽ rối visual hierarchy.
- **User yêu cầu archetype không phù hợp data**: Cảnh báo lý do không phù hợp + đề nghị archetype thay thế. User vẫn có thể override.
- **Mode quick**: Bỏ stage 4 Direction (default Modern Calm), bỏ user feedback iterate stage 3.

## Gợi ý chuyển tiếp

- `vibekit-danh-gia-thiet-ke`
- `vibekit-thiet-ke-mockup-hi-fi`
- `vibekit-tao-pitch-deck`

## Liên Kết Skill (Mesh)

**Ghi ra (artifact tạo ra):**
- `infographic.html`
- Sau khi tạo, cập nhật `_vibekitvn/project-state.yaml` (artifacts + completed_skills + decisions).

**Gợi ý dùng skill khác (cùng cụm):**
- `@vibekit-dong-nao` — khi: Bí cách trình bày/sắp xếp số liệu thành câu chuyện
- **Cách làm (handoff minh bạch)**: KHÔNG tự chạy ngầm skill khác. Khi gặp tình huống trên, NÓI cho user biết và đề nghị họ gõ `@<tên-skill>` để mở skill đó, rồi quay lại tiếp tục. AI chỉ gợi ý, user là người kích hoạt.

<!-- vbk-wm: 717a6f0475080977 · 76523529 -->
