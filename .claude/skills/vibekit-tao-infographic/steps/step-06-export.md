# Bước 6: Export PNG + PDF + Checklist

## Mục Tiêu

PNG raster (Playwright) + PDF (Ctrl+P) + checklist data source.

## Quy Tắc Thực Thi Bắt Buộc

- 📸 PNG export Playwright headless full canvas size. Tên file `{name}-export.png`.
- 📄 PDF export hướng dẫn user Ctrl+P → A3 portrait → no margin. (AI không tự gen PDF binary.)
- ✅ Checklist data – mỗi số có nguồn? Footer ghi rõ? Brand logo + URL?

## Trình Tự Hành Động

### 1. Export PNG

Dùng Playwright (`page.setViewportSize` + `page.screenshot fullPage`). Hoặc one-liner inline.
Output `infographics/{name}-export.png`.

### 2. Hướng dẫn PDF

Note cho user: Ctrl+P → 'Save as PDF' → Layout Portrait → Paper A3/A4 → Margins None → Background Graphics ON.

### 3. Checklist data source

Đọc `references/data-source-checklist.md`.
Save copy `infographics/{name}-checklist.md`.

## Tiêu Chí Hoàn Tất Bước

- [ ] PNG export có sẵn.
- [ ] User có hướng dẫn PDF.
- [ ] Checklist file lưu.

<!-- vbk-wm: 717a6f0475080977 · 78a3d632 -->
