# Bước 6: Export PNG + Presenter View + Checklist

## Mục Tiêu

Export PNG sequence (paste PPTX) + presenter view tách riêng + pre-pitch checklist.

## Quy Tắc Thực Thi Bắt Buộc

- 📸 PNG export qua Playwright headless 1920×1080. Mỗi slide 1 ảnh, đặt tên `slide-01-hook.png`.
- 🖥️ Presenter view 1 HTML thứ 2 hiển thị slide hiện tại + slide kế + speaker notes + timer.
- ✅ Pre-pitch checklist – 10 mục founder check trước khi vào phòng.

## Trình Tự Hành Động

### 1. Export PNG sequence

Dùng Playwright script (`tools/export-deck-png.js` nếu có; hoặc one-liner inline).
Output `decks/{deck-name}-export/slide-{NN}-{name}.png`.

### 2. Generate presenter view

1 file `decks/{deck-name}-presenter.html` – split-screen current/next + notes + timer.
Sync với deck chính qua localStorage hoặc BroadcastChannel.

### 3. Pre-pitch checklist

Đọc `references/pre-pitch-checklist.md`.
Save copy vào `decks/{deck-name}-checklist.md` cho user mark off.

## Tiêu Chí Hoàn Tất Bước

- [ ] PNG sequence 14 ảnh có sẵn.
- [ ] Presenter view chạy được.
- [ ] Checklist file.

<!-- vbk-wm: 717a6f0475080977 · c9206ea0 -->
