# Bước 6: Polish – Responsive + Edge Case + a11y

## Mục Tiêu

Winner mockup phải pass: mobile 375px không vỡ, text dài không vỡ, contrast WCAG AA.

## Quy Tắc Thực Thi Bắt Buộc

- 📱 Test viewport 375 / 768 / 1440. Vỡ chỗ nào fix.
- 📝 Test text dài (60+ ký tự Vietnamese có dấu) trong heading + button + nav.
- ♿ Contrast WCAG AA – text ≥4.5:1, UI ≥3:1.
- ⌨️ Tab order keyboard logic, focus ring nhìn thấy.

## Trình Tự Hành Động

### 1. Responsive sweep

Mở DevTools, đổi viewport 375 → 768 → 1440. Note vị trí vỡ.
Fix: hidden lg:block, flex-col sm:flex-row, text-2xl md:text-4xl...

### 2. Edge case text

Test 1 heading dài 80 ký tự + 1 button text dài 30 ký tự + 1 nav item dài 25 ký tự.
Fix: line-clamp / break-words / overflow-hidden text-ellipsis.

### 3. Accessibility audit

Contrast: dùng tool (Chrome DevTools Lighthouse hoặc axe). Note < AA fix.
Keyboard: tab thử – mọi interactive element phải reach + có focus ring.
Alt text: mọi `<img>` có `alt` mô tả ngữ cảnh, không 'image' chung chung.

### 4. Final acceptance test

5 quan sát thô (như stage capture của Design Review): user xem 5 giây nhớ message?
3 quick win đã apply (line-height, contrast, micro-spacing).

## Tiêu Chí Hoàn Tất Bước

- [ ] Winner mockup pass 4 audit (responsive / text-edge / contrast / keyboard).
- [ ] File winner có suffix `-final.html` để dễ tìm.
- [ ] `_decisions.md` updated với polish notes.

<!-- vbk-wm: 717a6f0475080977 · a8767ad7 -->
