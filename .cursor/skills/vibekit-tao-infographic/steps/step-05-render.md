# Bước 5: Render HTML Standalone

## Mục Tiêu

1 file HTML infographic A3/A4 với inline SVG chart, no JS dep.

## Quy Tắc Thực Thi Bắt Buộc

- 📐 Canvas size cố định theo format. A3 portrait = 1240×1754px @150dpi.
- 🎨 Inline SVG cho chart (bar / line / pie / sankey nhỏ). KHÔNG Chart.js / D3.
- 🖨️ Print-friendly: `@page` CSS A3 portrait, `@media print` ẩn nav/footer screen.
- 🔠 Font tối thiểu 11pt body (in A3 đọc rõ), 36-72pt KPI big number.

## Trình Tự Hành Động

### 1. Load skeleton

Đọc `references/infographic-skeleton.md` – HTML structure A3/A4 + print CSS.

### 2. Render từng khối

Tuần tự theo outline. Inject SVG chart inline cho khối có data.
Pattern SVG chart trong `references/svg-chart-patterns.md` (bar/line/pie/timeline/sankey).

### 3. Footer source

Footer luôn có 'Nguồn: ...' nhỏ 9pt – không bịa data.

### 4. Self-review

Mở trình duyệt, Ctrl+P preview A3 portrait. Check không vỡ layout, font đọc rõ, KPI nổi bật.

## Tiêu Chí Hoàn Tất Bước

- [ ] File `infographics/{name}.html` đã render.
- [ ] Print preview A3/A4 portrait OK.
- [ ] Inline SVG, no external lib.

<!-- vbk-wm: 717a6f0475080977 · 66abefff -->
