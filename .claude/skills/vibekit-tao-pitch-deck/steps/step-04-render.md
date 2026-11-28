# Bước 4: Render HTML Deck

## Mục Tiêu

1 file HTML standalone 1920×1080 với keyboard nav + 14 slide đầy đủ.

## Quy Tắc Thực Thi Bắt Buộc

- 📐 Mỗi slide = `<section class=\"slide\">` width 1920px height 1080px (16:9 cinema).
- ⌨️ Keyboard arrow left/right next/prev, number 1-9 jump, F fullscreen, P presenter view, Esc exit.
- 🖼️ Reuse skeleton từ MK skill (`html-mockup-skeleton.md`) nhưng adapt cho deck context.
- 📊 Slide có data (Market/Traction/Financials) – đọc `references/data-slide-patterns.md`.

## Trình Tự Hành Động

### 1. Load deck skeleton

Đọc `references/deck-skeleton.md` – HTML structure + keyboard nav JS.

### 2. Render từng slide theo outline

14 slide tuần tự: Hook / Problem / Why Now / Insight / Solution / How / Market / Traction / Model / Competition / Team / Roadmap / Ask / Vision.
Mỗi slide có `data-slide-id` + `data-slide-name`.

### 3. Render data slides

Slide 7 Market (TAM/SAM/SOM): bar chart hoặc concentric circles.
Slide 8 Traction: line chart + 3 KPI big number.
Slide 9 Model: revenue formula + unit economics table.
Dùng inline SVG, không Chart.js dependency.

### 4. Self-review

Mở deck, F11 fullscreen, click qua từng slide.
Check: text dài có vỡ? CTA Ask rõ? Số liệu có nguồn?

## Tiêu Chí Hoàn Tất Bước

- [ ] File `decks/{deck-name}.html` đã render.
- [ ] Keyboard nav hoạt động.
- [ ] 14 slide đầy đủ.

<!-- vbk-wm: 717a6f0475080977 · 4f056972 -->
