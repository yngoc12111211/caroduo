# Workflow: Thiết Kế Mockup Hi-Fi (HTML Standalone)

## Mục Tiêu Workflow

Tạo 3 mockup HTML standalone cho 1 screen với 3 direction visual khác nhau, polish winner pass responsive + text edge + WCAG AA.

## Biến Vận Hành

- `{mockup_screen}`
- `{mockup_audience}`
- `{mockup_intent}`
- `{mockup_mood}`
- `{brand_assets_path}`
- `{planning_artifacts}`

## Cầu Nối Theo Chế Độ

- Chế độ `full` → 6 stage đầy đủ.
- Chế độ `quick` → chỉ stage 1 + 4 (1 mockup, không variation).
- Chế độ `responsive` → 6 stage nhưng mỗi mockup có 3 viewport iframe.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Brief

**Mục đích:** 4 câu định hướng + brand assets.

**Tệp liên quan:**
- `steps/step-01-brief.md`

**Điều kiện thoát:** 4 thông tin có + user ack.

### Giai đoạn 2: Direction

**Mục đích:** 3 hướng visual khác nhau, user chọn 1.

**Tệp liên quan:**
- `steps/step-02-direction.md`
- `references/direction-presets.md`

**Điều kiện thoát:** User chọn v1 + lưu _decisions.md.

### Giai đoạn 3: Wireframe

**Mục đích:** Low-fi structure confirm.

**Tệp liên quan:**
- `steps/step-03-wireframe.md`

**Điều kiện thoát:** User confirm structure.

### Giai đoạn 4: Hi-Fi v1

**Mục đích:** Render winner direction đầy đủ.

**Tệp liên quan:**
- `steps/step-04-hifi-v1.md`
- `references/html-mockup-skeleton.md`
- `references/asset-sources.md`

**Điều kiện thoát:** User mở file xem, ack thấy được.

### Giai đoạn 5: Variation

**Mục đích:** 2 mockup còn lại cùng cấu trúc khác direction.

**Tệp liên quan:**
- `steps/step-05-variation.md`

**Điều kiện thoát:** User chọn winner cuối hoặc kế hoạch trộn.

### Giai đoạn 6: Polish

**Mục đích:** Responsive + edge case + a11y.

**Tệp liên quan:**
- `steps/step-06-polish.md`
- `references/device-frames.md`

**Điều kiện thoát:** Winner -final.html pass 4 audit.

## Đầu Ra Workflow

- 3 mockup HTML standalone + 1 winner final + brief + decisions log.

<!-- vbk-wm: 717a6f0475080977 · 32861dbc -->
