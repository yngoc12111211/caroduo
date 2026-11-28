# SVG Chart Patterns – Inline No Dependency

> 5 chart inline SVG cho infographic. Không Chart.js / D3. AI tự render path.

## 1. Horizontal bar chart

```html
<svg viewBox="0 0 600 300" class="w-full">
  <g font-size="14" font-family="system-ui">
    <!-- bar 1 -->
    <text x="0" y="38" font-weight="600">K-12 Online</text>
    <rect x="120" y="22" width="380" height="24" fill="#3b82f6" rx="4"/>
    <text x="510" y="38" font-weight="700">$120M</text>
    <!-- bar 2 -->
    <text x="0" y="80" font-weight="600">Đại học</text>
    <rect x="120" y="64" width="240" height="24" fill="#8b5cf6" rx="4"/>
    <text x="370" y="80" font-weight="700">$76M</text>
    <!-- bar 3 -->
    <text x="0" y="122" font-weight="600">Nghề / Skill</text>
    <rect x="120" y="106" width="140" height="24" fill="#22d3ee" rx="4"/>
    <text x="270" y="122" font-weight="700">$44M</text>
  </g>
</svg>
```

## 2. Vertical bar chart (column)

```html
<svg viewBox="0 0 500 300" class="w-full">
  <g font-size="13">
    <!-- columns -->
    <rect x="40"  y="200" width="60" height="80"  fill="#94a3b8" rx="4"/>
    <rect x="140" y="160" width="60" height="120" fill="#64748b" rx="4"/>
    <rect x="240" y="100" width="60" height="180" fill="#3b82f6" rx="4"/>
    <rect x="340" y="40"  width="60" height="240" fill="#1d4ed8" rx="4"/>
    <!-- value labels -->
    <text x="70"  y="190" text-anchor="middle" font-weight="700">$2K</text>
    <text x="170" y="150" text-anchor="middle" font-weight="700">$4K</text>
    <text x="270" y="90"  text-anchor="middle" font-weight="700">$7K</text>
    <text x="370" y="30"  text-anchor="middle" font-weight="700">$10K</text>
    <!-- x labels -->
    <text x="70"  y="298" text-anchor="middle">Q1</text>
    <text x="170" y="298" text-anchor="middle">Q2</text>
    <text x="270" y="298" text-anchor="middle">Q3</text>
    <text x="370" y="298" text-anchor="middle">Q4</text>
  </g>
</svg>
```

## 3. Pie / donut

```html
<svg viewBox="0 0 200 200" class="w-64 h-64 mx-auto">
  <!-- donut: stroke-dasharray = (% × circumference) (% còn lại) -->
  <!-- circumference = 2πr = 2π·80 ≈ 502.4 -->
  <circle cx="100" cy="100" r="80" fill="none" stroke="#e2e8f0" stroke-width="32"/>
  <!-- 60% blue -->
  <circle cx="100" cy="100" r="80" fill="none" stroke="#3b82f6" stroke-width="32"
    stroke-dasharray="301.4 502.4" transform="rotate(-90 100 100)"/>
  <!-- 25% violet, offset 60% -->
  <circle cx="100" cy="100" r="80" fill="none" stroke="#8b5cf6" stroke-width="32"
    stroke-dasharray="125.6 502.4" stroke-dashoffset="-301.4" transform="rotate(-90 100 100)"/>
  <!-- 15% cyan, offset 85% -->
  <circle cx="100" cy="100" r="80" fill="none" stroke="#22d3ee" stroke-width="32"
    stroke-dasharray="75.4 502.4" stroke-dashoffset="-427" transform="rotate(-90 100 100)"/>
  <!-- center label -->
  <text x="100" y="95"  text-anchor="middle" font-size="32" font-weight="900">$240M</text>
  <text x="100" y="118" text-anchor="middle" font-size="11" opacity="0.6">Tổng thị trường</text>
</svg>
```

## 4. Timeline horizontal

```html
<svg viewBox="0 0 800 160" class="w-full">
  <line x1="40" y1="80" x2="760" y2="80" stroke="#0f172a" stroke-width="3"/>
  <g font-size="13">
    <!-- node 1 -->
    <circle cx="100" cy="80" r="10" fill="#3b82f6"/>
    <text x="100" y="50" text-anchor="middle" font-weight="700">2020</text>
    <text x="100" y="110" text-anchor="middle">Founded</text>
    <!-- node 2 -->
    <circle cx="280" cy="80" r="10" fill="#3b82f6"/>
    <text x="280" y="50" text-anchor="middle" font-weight="700">2022</text>
    <text x="280" y="110" text-anchor="middle">Seed 500K</text>
    <!-- node 3 -->
    <circle cx="500" cy="80" r="10" fill="#3b82f6"/>
    <text x="500" y="50" text-anchor="middle" font-weight="700">2024</text>
    <text x="500" y="110" text-anchor="middle">Series A 5M</text>
    <!-- node 4 (highlight current) -->
    <circle cx="720" cy="80" r="14" fill="#1d4ed8" stroke="#0f172a" stroke-width="2"/>
    <text x="720" y="50" text-anchor="middle" font-weight="900">2026</text>
    <text x="720" y="110" text-anchor="middle" font-weight="700">Series B target</text>
  </g>
</svg>
```

## 5. Sankey nhỏ (flow diagram đơn giản)

```html
<svg viewBox="0 0 600 240" class="w-full">
  <!-- left nodes -->
  <rect x="20" y="40"  width="120" height="60" fill="#3b82f6" rx="6"/>
  <text x="80" y="76" fill="#fff" text-anchor="middle" font-weight="700">Organic 60%</text>
  <rect x="20" y="120" width="120" height="40" fill="#8b5cf6" rx="6"/>
  <text x="80" y="146" fill="#fff" text-anchor="middle" font-weight="700">Paid 30%</text>
  <rect x="20" y="180" width="120" height="20" fill="#22d3ee" rx="6"/>
  <text x="80" y="195" fill="#fff" text-anchor="middle" font-size="11">Referral 10%</text>
  <!-- flows -->
  <path d="M140,70  C300,70 300,90 460,90"   stroke="#3b82f6" stroke-width="60" fill="none" opacity="0.5"/>
  <path d="M140,140 C300,140 300,140 460,140" stroke="#8b5cf6" stroke-width="40" fill="none" opacity="0.5"/>
  <path d="M140,190 C300,190 300,180 460,180" stroke="#22d3ee" stroke-width="20" fill="none" opacity="0.5"/>
  <!-- right node -->
  <rect x="460" y="60"  width="120" height="140" fill="#0f172a" rx="6"/>
  <text x="520" y="125" fill="#fff" text-anchor="middle" font-weight="900" font-size="20">10,000</text>
  <text x="520" y="148" fill="#fff" text-anchor="middle" font-size="11">Signups Q4</text>
</svg>
```

## Quy tắc chung

1. **viewBox cố định** – không hard-code width/height. Responsive qua Tailwind `w-full` / `w-64`.
2. **Color palette** = primary + 2 accent + neutral grey. Không 5+ màu.
3. **Highlight last/current** to gấp 1.5×, stroke đậm.
4. **Label inline** – không legend tách rời (tăng cognitive load).
5. **Đơn vị rõ + nguồn footer** – mỗi chart 1 dòng nguồn 11pt.
6. **Animation tránh** – infographic print phải đứng yên. Animation chỉ cho version digital.

<!-- vbk-wm: 717a6f0475080977 · a62afc30 -->
