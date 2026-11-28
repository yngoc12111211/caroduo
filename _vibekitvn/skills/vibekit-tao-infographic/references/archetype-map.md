# Archetype Map – Match Data → Infographic Type

> Clean-room rebuild dựa trên public knowledge: Edward Tufte "Visual Display
> of Quantitative Information", Stephen Few "Information Dashboard Design",
> Cole Nussbaumer "Storytelling with Data".

## 5 Archetype clean-room

| ID | Archetype | Phù hợp data | Format chính | Khi NÊN dùng | Khi KHÔNG dùng |
|---|---|---|---|---|---|
| A1 | **Stat Board** | 6-12 KPI rời | A3/A4 portrait | Báo cáo quý/năm, dashboard print | Khi data có quan hệ thời gian |
| A2 | **Process Flow** | 4-8 bước tuần tự | A3 portrait/landscape | Quy trình onboarding, customer journey | Khi bước >10 (chia 2 trang) |
| A3 | **Comparison** | 2-4 cột song song | A3/A4 portrait | So sánh phân khúc, plan pricing, before/after | Khi >5 cột (chuyển bảng) |
| A4 | **Timeline** | 4-12 mốc theo thời gian | A3 landscape hoặc dọc | Lịch sử công ty, roadmap, mốc luật | Khi mốc >15 (chia decade) |
| A5 | **Ecosystem Map** | 8-30 entity theo cluster | A3 landscape | Landscape competitor, partner network, market map | Khi <5 entity (overkill) |

## Quy tắc match

### Bước 1 – Phân loại data point

Đếm số data có trong brief:
- Số đơn (KPI): 100M revenue / 80% retention / $5K MRR
- Bước tuần tự: signup → verify → onboard → activate
- Cặp so sánh: gói A vs gói B vs gói C
- Sự kiện thời gian: 2020 founded / 2022 series A / 2024 expand SEA
- Entity có quan hệ: Stripe / Shopify / Klarna trong cluster fintech

### Bước 2 – Map theo loại đa số

| Đa số data là... | Archetype |
|---|---|
| ≥70% KPI rời | A1 Stat Board |
| ≥70% bước tuần tự | A2 Process Flow |
| ≥70% cặp so sánh | A3 Comparison |
| ≥70% mốc thời gian | A4 Timeline |
| ≥70% entity cluster | A5 Ecosystem |

### Bước 3 – Hỗn hợp xử lý

Nếu data dưới 70% 1 loại → **đề nghị split 2 infographic riêng**, không ép merge.

Ví dụ: 9 KPI + 4 mốc timeline → split:
- Infographic 1: A1 stat board 9 KPI.
- Infographic 2: A4 timeline 4 mốc.

## Layout chuẩn từng archetype (A3 portrait 1240×1754)

### A1 – Stat Board

```
┌─────────────────────────────────┐
│ HEADER (h=180)                  │ ← title + subtitle + brand
├─────┬─────┬─────┬─────────────┤
│ KPI │ KPI │ KPI │  HERO KPI    │ ← row 1: 3 normal + 1 big
│  1  │  2  │  3  │  (số to nhất)│
├─────┴─────┴─────┴─────────────┤
│ NARRATIVE BLOCK (h=200)         │ ← 2-3 dòng paragraph
├─────┬─────┬─────┬─────────────┤
│ KPI │ KPI │ KPI │ KPI          │ ← row 2: 4 KPI nhỏ hơn
│  4  │  5  │  6  │  7           │
├─────────────────────────────────┤
│ FOOTER (h=120)                  │ ← source + URL + date
└─────────────────────────────────┘
```

### A2 – Process Flow

```
┌─────────────────────────────────┐
│ HEADER                          │
├─────────────────────────────────┤
│  ① ──▶ ② ──▶ ③ ──▶ ④          │ ← 4 step horizontal
│  desc  desc  desc  desc         │
├─────────────────────────────────┤
│  Detail block step 1 (zoom in)  │
│  Detail block step 2            │
│  Detail block step 3            │
│  Detail block step 4            │
├─────────────────────────────────┤
│ FOOTER                          │
└─────────────────────────────────┘
```

### A3 – Comparison (3 cột)

```
┌──────┬──────┬──────┐
│ COL1 │ COL2 │ COL3 │ ← header tag
├──────┼──────┼──────┤
│ Crit │ Crit │ Crit │
│ Crit │ Crit │ Crit │ ← rows criteria
│ Crit │ Crit │ Crit │
├──────┴──────┴──────┤
│ Conclusion / verdict│
└─────────────────────┘
```

### A4 – Timeline dọc

```
HEADER
│
●─2020 founded
│
●─2022 series A 5M
│
●─2024 expand SEA
│
●─2026 IPO target
│
FOOTER
```

### A5 – Ecosystem Map

```
┌─────────────────────────────────┐
│ HEADER                          │
├─────────────────────────────────┤
│   ┌─Cluster A──┐ ┌─Cluster B──┐│
│   │ E1  E2     │ │ E5  E6     ││
│   │   E3       │ │   E7       ││
│   └────────────┘ └────────────┘│
│   ┌─Cluster C──┐ ┌─Cluster D──┐│
│   │ E8  E9     │ │ E12 E13    ││
│   │   E10 E11  │ │   E14      ││
│   └────────────┘ └────────────┘│
├─────────────────────────────────┤
│ FOOTER                          │
└─────────────────────────────────┘
```

## Decision tree

```
Data <5? → KHÔNG render, quay về research.
Data ≥5?
  ├─ Đa số KPI → A1 Stat Board
  ├─ Đa số bước → A2 Process Flow
  ├─ Đa số cặp → A3 Comparison
  ├─ Đa số mốc → A4 Timeline
  ├─ Đa số entity → A5 Ecosystem Map
  └─ Hỗn hợp → split 2 infographic
```

<!-- vbk-wm: 717a6f0475080977 · 458a729c -->
