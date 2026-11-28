# Bước 5: Capture Pipeline – Playwright + FFmpeg

## Mục Tiêu

Script Playwright capture PNG sequence + lệnh FFmpeg ghép MP4.

## Quy Tắc Thực Thi Bắt Buộc

- 📸 Playwright headless, viewport theo ratio. Loop frame 0..total, set `window.__currentFrame`, screenshot, save `frame_%04d.png`.
- 🎬 FFmpeg lệnh chuẩn H.264 yuv420p để Mac/Win/iOS/Android đều play. Bitrate ~6-10Mbps cho 1080p.
- 💾 Output `videos/{name}.mp4` (H.264) + `videos/{name}.webm` (VP9 fallback web).

## Trình Tự Hành Động

### 1. Generate capture script

File `videos/{name}-capture.js` – Playwright Node script.
Tham số: input HTML path, total frames, output PNG dir, viewport size.
Pattern trong `references/capture-script-template.md`.

### 2. Generate FFmpeg command

Output 1 file `videos/{name}-encode.sh` (Linux/Mac) + `.bat` (Windows) chạy FFmpeg.
Lệnh: `ffmpeg -y -framerate 60 -i frames/frame_%04d.png -c:v libx264 -pix_fmt yuv420p -b:v 8M -movflags +faststart out.mp4`

### 3. Hướng dẫn user chạy

AI KHÔNG tự chạy capture (cần Playwright + FFmpeg cài sẵn). Hướng dẫn user 3 lệnh tuần tự.
Lưu hướng dẫn `videos/{name}-README.md`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Capture script + FFmpeg script tạo xong.
- [ ] README hướng dẫn 3 bước rõ.

<!-- vbk-wm: 717a6f0475080977 · c850c6cd -->
