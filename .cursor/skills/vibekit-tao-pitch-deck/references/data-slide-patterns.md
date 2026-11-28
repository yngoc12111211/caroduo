# Data Slide Patterns – Pitch Deck

> Inline SVG cho 4 chart phổ biến nhất trên pitch deck. Không Chart.js / D3.

## 1. Bar Chart (Market sizing TAM/SAM/SOM)

```html
<svg viewBox="0 0 800 400" class="w-full">
  <!-- bars -->
  <rect x="50"  y="40"  width="120" height="320" fill="#0f172a" />
  <rect x="200" y="120" width="120" height="240" fill="#3b82f6" />
  <rect x="350" y="240" width="120" height="120" fill="#22d3ee" />
  <!-- labels -->
  <text x="110" y="32"  text-anchor="middle" font-size="20" font-weight="700">$10B TAM</text>
  <text x="260" y="112" text-anchor="middle" font-size="20" font-weight="700">$1.2B SAM</text>
  <text x="410" y="232" text-anchor="middle" font-size="20" font-weight="700">$240M SOM</text>
  <!-- baseline -->
  <line x1="40" y1="360" x2="500" y2="360" stroke="#94a3b8" />
</svg>
<p class="text-sm opacity-60 mt-2">Nguồn: Bộ GD-ĐT 2024, Statista, McKinsey VN edtech report 2025.</p>
```

## 2. Line Chart (Traction MRR growth)

```html
<svg viewBox="0 0 800 320" class="w-full">
  <!-- grid -->
  <g stroke="#e2e8f0" stroke-dasharray="4 4">
    <line x1="60" y1="60"  x2="780" y2="60"  />
    <line x1="60" y1="140" x2="780" y2="140" />
    <line x1="60" y1="220" x2="780" y2="220" />
    <line x1="60" y1="300" x2="780" y2="300" />
  </g>
  <!-- axis labels -->
  <g font-size="12" fill="#64748b">
    <text x="40" y="62"  text-anchor="end">$10K</text>
    <text x="40" y="222" text-anchor="end">$2K</text>
    <text x="40" y="302" text-anchor="end">$0</text>
  </g>
  <!-- line -->
  <polyline fill="none" stroke="#3b82f6" stroke-width="3"
    points="60,290 180,270 300,240 420,200 540,150 660,100 780,72" />
  <!-- dots -->
  <g fill="#3b82f6">
    <circle cx="60"  cy="290" r="4"/>
    <circle cx="180" cy="270" r="4"/>
    <circle cx="300" cy="240" r="4"/>
    <circle cx="420" cy="200" r="4"/>
    <circle cx="540" cy="150" r="4"/>
    <circle cx="660" cy="100" r="4"/>
    <circle cx="780" cy="72"  r="5" stroke="#0f172a" stroke-width="2"/>
  </g>
  <!-- last label -->
  <text x="780" y="58" text-anchor="end" font-size="14" font-weight="700">$8K MRR</text>
</svg>
```

## 3. Concentric Circles (TAM/SAM/SOM thay bar)

```html
<svg viewBox="0 0 400 400" class="w-80 h-80 mx-auto">
  <circle cx="200" cy="200" r="180" fill="#0f172a" />
  <circle cx="200" cy="200" r="120" fill="#3b82f6" />
  <circle cx="200" cy="200" r="60"  fill="#22d3ee" />
  <text x="200" y="50"  text-anchor="middle" fill="#fff" font-size="14">TAM $10B</text>
  <text x="200" y="115" text-anchor="middle" fill="#fff" font-size="14">SAM $1.2B</text>
  <text x="200" y="205" text-anchor="middle" fill="#000" font-size="14" font-weight="700">SOM $240M</text>
</svg>
```

## 4. 2x2 Competitive Matrix

```html
<svg viewBox="0 0 600 600" class="w-full">
  <!-- axes -->
  <line x1="300" y1="40"  x2="300" y2="560" stroke="#0f172a" stroke-width="2"/>
  <line x1="40"  y1="300" x2="560" y2="300" stroke="#0f172a" stroke-width="2"/>
  <!-- axis labels -->
  <text x="300" y="30"  text-anchor="middle" font-size="14">Cá nhân hoá AI ↑</text>
  <text x="300" y="585" text-anchor="middle" font-size="14">Nhóm lớp ↓</text>
  <text x="30"  y="305" text-anchor="end"    font-size="14">Giá rẻ</text>
  <text x="570" y="305" text-anchor="start"  font-size="14">Giá cao</text>
  <!-- competitors -->
  <circle cx="160" cy="430" r="22" fill="#94a3b8"/>
  <text   x="160" y="475" text-anchor="middle" font-size="12">Gia sư truyền thống</text>
  <circle cx="450" cy="200" r="22" fill="#94a3b8"/>
  <text   x="450" y="170" text-anchor="middle" font-size="12">Trường quốc tế</text>
  <!-- us -->
  <circle cx="180" cy="180" r="32" fill="#3b82f6" stroke="#0f172a" stroke-width="3"/>
  <text   x="180" y="135" text-anchor="middle" font-size="14" font-weight="700">Chúng tôi</text>
</svg>
```

## Quy tắc data slide

1. **Số liệu phải có nguồn footer**. Không nguồn = bịa.
2. **3-5 data point/slide max**. Nhiều hơn → split slide.
3. **1 chart = 1 message**. Không nhồi 2 series chồng nhau khi muốn nói "growth".
4. **Highlight last point** – data point quan trọng nhất to gấp đôi, label đậm.
5. **Đơn vị rõ** – $K vs ₫ vs %, không trộn.
6. **Color coding nhất quán**: us = primary brand, competitor = neutral grey, market = accent.

<!-- vbk-wm: 717a6f0475080977 · 3aaed01d -->
