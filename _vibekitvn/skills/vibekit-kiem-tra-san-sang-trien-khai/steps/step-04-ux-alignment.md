# Bước 4: UX Alignment

## Mục Tiêu

Verify UX spec khớp PRD scope + journey.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Nếu dự án backend-only / API-only: skip stage này, note 'không áp dụng'.

## Trình Tự Hành Động

### 1. Persona alignment

Persona trong UX khớp PRD persona?
Mỗi persona có journey trong UX?

### 2. Feature ↔ component

Mỗi UI feature trong PRD có wireframe / component reference trong UX?
Component trong UX có map back tới feature?

### 3. Accessibility

WCAG level UX commit có match PRD NFR?
Edge case audience (older user, low-bandwidth, …) được cover?

### 4. Score

Full alignment + WCAG met → 5.
Minor gap → 4.
Major gap → 3.
Backend-only project → N/A.

## Cập Nhật Frontmatter Artifact

- Runtime: ux_score, ux_gaps.

## Tiêu Chí Hoàn Tất Bước

- [ ] Score hoặc N/A.
- [ ] Gap list.

<!-- vbk-wm: 717a6f0475080977 · 9c20cd58 -->
