---
name: vibekit-tao-pitch-deck
description: "Tạo pitch deck 14 slide cho fundraise (pre-seed → Series B) bằng 1 file HTML standalone 1920×1080 với keyboard navigation. Story arc clean-room: Hook → Problem → Why Now → Insight → Solution → How → Market → Traction → Model → Competition → Team → Roadmap → Ask → Vision. Output: HTML deck + speaker notes + export PNG sequence. Dùng khi user nói 'làm pitch deck', 'slide gọi vốn', 'fundraising deck'."
category: planning
module: vbk
version: 1.0.0
trigger_keywords:
  - pitch deck
  - làm pitch deck
  - slide gọi vốn
  - fundraising deck
  - investor deck
  - bộ slide đầu tư
  - tạo deck
source_inspiration: structural-only
---

# Tạo Pitch Deck (HTML Slide Deck)

## Tổng Quan

Pitch deck = 14 slide × 30-60s/slide = 7-14 phút thuyết trình. Story arc là xương sống – không phải template đẹp. Slide đẹp mà story sai = fail.

Story arc 14 slide: 4 phần (Hook setup / Problem-solution fit / Market & Traction / Team & Ask). Audience nhà đầu tư VN ưa số cụ thể + traction rõ; nhà đầu tư global ưa vision lớn + insight khác biệt – AI điều chỉnh weight theo audience.

Output 1 file HTML standalone 1920×1080, mỗi slide 1 section, navigate bằng arrow keys / click / number key. Speaker notes hidden in `<aside>`, presenter view tách riêng. Export PNG sequence qua Playwright headless.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích story arc 14 slide + lý do từng slide trước khi render. Show outline trước, render sau.

### Đi nhanh (cho người đã rành)

- Skip giải thích, hỏi 4 thông tin core, render deck + notes.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Biến brief gọi vốn ('startup AI giáo dục seed VN, raise 500K USD') thành 1 file HTML deck 14 slide đầy đủ story arc + speaker notes + export PNG.

**Khi nào dùng:**

- Chuẩn bị pitch nhà đầu tư seed / Series A.
- Demo Day, Pitch Competition VN (VinaCapital, ESP Capital, ThinkZone).
- Internal alignment trước khi bắt đầu fundraise.
- Cập nhật deck cũ cho round mới.

**Ví dụ đơn giản:**

**Bạn nói:** "Pitch deck cho startup AI tutoring VN, đang raise seed 500K USD, audience nhà đầu tư VN có thiện cảm với edtech."

**Hệ thống sẽ làm:**

1. Hỏi 4 câu brief: stage / ngành / số liệu / audience đầu tư.
2. Outline 14 slide với bullet content từng slide.
3. Chọn visual direction (link `vibekit-thiet-ke-mockup-hi-fi`).
4. Render deck HTML standalone.
5. Viết speaker notes 30-60s/slide.
6. Export PNG sequence + presenter view.

**Bạn nhận được:**

- 1 file HTML deck 14 slide standalone (mở trình duyệt, F11 fullscreen).
- Speaker notes markdown – kịch bản 30-60s/slide.
- PNG sequence 14 ảnh để paste vào PPTX nếu cần.
- Outline markdown để iterate trước khi render.

**Thuật ngữ quan trọng:**

- **story arc:** Xương sống deck – thứ tự slide kể chuyện gắn kết, không phải template rời. 14 slide chia 4 phần.
- **Hook:** Câu mở đầu 1-2 dòng thiết lập frame – không phải tagline. Vd 'Mỗi tháng 200,000 phụ huynh VN trả 3M để con học thêm – và 70% nói không hiệu quả.'
- **TAM/SAM/SOM:** Total/Serviceable/Obtainable Addressable Market – 3 layer cỡ thị trường. Số bullshit ≠ số có nguồn.
- **speaker notes:** Kịch bản 30-60s/slide nói. KHÔNG đọc slide – nói thêm context, không trùng text trên slide.
- **Ask:** Slide cuối: số tiền cụ thể × cho mục đích cụ thể × runway tháng. Không 'tuỳ NĐT'.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ full**: Đủ 14 slide cho fundraise round nghiêm túc.
   - Render đủ 14 slide + speaker notes + PNG export.
   - Output: HTML deck + speaker-notes.md + PNG sequence.
   - Định tuyến → `steps/step-01-brief.md` với `{mode}=full`

2. **Chế độ short**: 10 slide demo day (3 phút) – bỏ slide Why Now / How / Roadmap.
   - 10 slide: Hook / Problem / Insight / Solution / Market / Traction / Model / Competition / Team / Ask.
   - Speaker notes 20-30s/slide.
   - Định tuyến → `steps/step-01-brief.md` với `{mode}=short`

3. **Chế độ teaser**: 5 slide teaser email gửi NĐT cold – 30 giây xem xong.
   - 5 slide: Hook / Problem-Solution / Market / Traction / Ask.
   - Không speaker notes – tự đọc.
   - Định tuyến → `steps/step-01-brief.md` với `{mode}=teaser`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` thoại.
   - Dùng `{communication_language}` thoại.
   - Dùng `{planning_artifacts}` lưu deck HTML + notes + PNG.
   - Dùng `{brand_assets_path}` logo + màu + font (dùng làm visual direction).
   - Dùng `{pitch_stage}` round fundraise (pre-seed / seed / Series A / Series B).
   - Dùng `{pitch_industry}` ngành (edtech / fintech / SaaS / DTC / healthtech / climate / AI infra).
   - Dùng `{pitch_audience}` nhà đầu tư đích (VN local / SEA regional / global / strategic / individual angel).
   - Dùng `{pitch_ask_amount}` số tiền raise (vd '500K USD' / '10B VND' / '2M USD Series A').
   - Dùng `{pitch_traction}` số liệu đã có (revenue / user / partnership / waitlist).

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Brief Intake** → `steps/step-01-brief.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Brief Intake | 4 câu brief – stage / ngành / số liệu / audience đầu tư. | `steps/step-01-brief.md` |
| 2 | Story Outline | Viết outline 14 slide với bullet content – iterate trước khi render. | `steps/step-02-outline.md` |
| 3 | Visual Direction | Chọn direction từ MK skill (Editorial Trust / Modern Calm / Vietnamese Heritage…). | `steps/step-03-direction.md` |
| 4 | Render Deck | HTML deck standalone 1920×1080 với keyboard nav. | `steps/step-04-render.md` |
| 5 | Speaker Notes | Kịch bản 30-60s/slide – không đọc slide, nói thêm context. | `steps/step-05-notes.md` |
| 6 | Export | PNG sequence + presenter view + checklist trước pitch. | `steps/step-06-export.md` |

## Lưu file ở đâu

- Mặc định lưu vào `planning_artifacts/decks/`.
- {deck-name}.html (deck chính, F11 fullscreen)
- {deck-name}-outline.md (story outline iterate trước render)
- {deck-name}-speaker-notes.md (kịch bản 30-60s/slide)
- {deck-name}-presenter.html (presenter view tách)
- {deck-name}-checklist.md (10 mục pre-pitch)
- {deck-name}-export/slide-NN-name.png (PNG sequence)
- _decisions.md (direction + audience + ask đã chốt)
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **User không cho được số ask cụ thể**: KHÔNG render deck. Đề nghị 'tao tính giúp cho mày' – dựa runway × burn rate × buffer 30%. Nếu user không có burn rate → quay lại research.
- **Traction = 0 (pre-revenue, pre-product)**: Slide 8 Traction đổi thành 'Validation' – list waitlist, LOI, partnership signed, advisor NDA. KHÔNG bịa.
- **Audience mâu thuẫn (NĐT VN seed nhưng raise 5M USD)**: Báo conflict (NĐT VN hiếm cheque ≥1M USD seed). Đề xuất 2 hướng – chia round (VN seed + global Series A) hoặc đổi audience (SEA tier như Wavemaker / Insignia).
- **User muốn deck >14 slide**: Cảnh báo NĐT skim 30s/slide đầu. Đề nghị appendix slide riêng cuối deck (slide 15+ ẩn, hiện khi NĐT hỏi).
- **Mode short hoặc teaser**: Render đúng số slide mode quy định. KHÔNG mix.

## Gợi ý chuyển tiếp

- `vibekit-danh-gia-thiet-ke`
- `vibekit-thiet-ke-mockup-hi-fi`
- `vibekit-agent-thiet-ke-hi-fi`

## Liên Kết Skill (Mesh)

**Đọc vào (artifact cần có trước):**
- `infographic.html` (từ `vibekit-tao-infographic`)
- Nếu artifact bắt buộc chưa có: đề nghị chạy skill tạo ra nó TRƯỚC, không hỏi lại user dữ liệu đã có.

**Ghi ra (artifact tạo ra):**
- `pitch-deck.html`
- Sau khi tạo, cập nhật `_vibekitvn/project-state.yaml` (artifacts + completed_skills + decisions).

**Gợi ý dùng skill khác (cùng cụm):**
- `@vibekit-tao-infographic` — khi: Cần biểu đồ/số liệu trực quan cho slide market size, traction
- `@vibekit-dong-nao` — khi: Bí ý tưởng câu chuyện/góc pitch
- **Cách làm (handoff minh bạch)**: KHÔNG tự chạy ngầm skill khác. Khi gặp tình huống trên, NÓI cho user biết và đề nghị họ gõ `@<tên-skill>` để mở skill đó, rồi quay lại tiếp tục. AI chỉ gợi ý, user là người kích hoạt.

<!-- vbk-wm: 717a6f0475080977 · 5e3450da -->
