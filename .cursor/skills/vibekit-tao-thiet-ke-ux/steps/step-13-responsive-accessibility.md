# Bước 13: Responsive & Accessibility

## Mục Tiêu

Breakpoint strategy + adaptation pattern + WCAG checklist.

## Trình Tự Hành Động

### 1. Breakpoints

Mobile (≤ 640), tablet (≤ 1024), desktop (≤ 1440), wide (> 1440).
Mỗi breakpoint: layout adaptation (vd sidebar collapse → drawer trên mobile).

### 2. Touch vs cursor

Touch target ≥ 44px.
Hover-only interaction phải có alternative cho touch (vd long-press menu).

### 3. WCAG checklist

Contrast ratio: text ≥ 4.5:1, large text ≥ 3:1.
Keyboard navigation: tab order logical, focus visible, skip link cho main content.
Screen reader: aria-label cho icon-only button, semantic HTML, live region cho update.
Motion: respect `prefers-reduced-motion`, không flashing > 3 lần/giây.
Form: label luôn có, error tied via aria-describedby.

### 4. Localization & RTL

Text expansion 30% (Đức/Tiếng Việt thường dài hơn).
RTL nếu support Arabic/Hebrew – đối xứng layout.

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted` thêm `'step-13'`, `breakpoints`, `wcag_level`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Breakpoint + adaptation rule rõ ràng.
- [ ] WCAG AA checklist xác nhận.
- [ ] Localization plan nếu cần.

<!-- vbk-wm: 717a6f0475080977 · 1da82671 -->
