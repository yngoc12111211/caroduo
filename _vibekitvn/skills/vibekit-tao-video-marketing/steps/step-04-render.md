# Bước 4: Render HTML Animation 60fps

## Mục Tiêu

1 file HTML standalone với animation deterministic frame-driven.

## Quy Tắc Thực Thi Bắt Buộc

- 🎞️ Animation phải deterministic – dựa `window.__currentFrame` chứ KHÔNG `Date.now()` / `performance.now()`. Capture tool sẽ inject frame số.
- 🚀 60fps timing scene N kéo dài frame `s*60` đến `e*60`. Vd Hook 0-3s = frame 0-180.
- 🎨 CSS animation `animation-play-state paused` mặc định. JS set `transform/opacity` theo frame.
- 📐 Canvas size theo ratio 16:9=1920×1080, 9:16=1080×1920, 1:1=1080×1080.

## Trình Tự Hành Động

### 1. Load skeleton

Đọc `references/animation-skeleton.md` – HTML structure + frame-driven animation pattern.

### 2. Render từng scene

4 scene tuần tự, mỗi scene 1 `<section class="scene" data-start="0" data-end="180">`.
Frame loop JS: `const f = window.__currentFrame ?? Math.floor((Date.now()-start)/16.667);` – preview chạy real-time, capture chạy frame-stepped.

### 3. Text overlay + transition

Text overlay font 60-100pt 9:16, 40-60pt 16:9. CTA scene cuối luôn có button + brand logo.
Transition cross-fade 0.3s giữa scene (frame stepping easing).

### 4. Self-review preview

Mở trình duyệt, video tự play (real-time mode). Check timing + text + CTA rõ trên ratio chính.

## Tiêu Chí Hoàn Tất Bước

- [ ] File `videos/{name}.html` render xong.
- [ ] Preview real-time chạy đúng độ dài.
- [ ] Animation deterministic (window.__currentFrame override OK).

<!-- vbk-wm: 717a6f0475080977 · 610cab0d -->
