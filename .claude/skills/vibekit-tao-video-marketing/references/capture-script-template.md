# Capture Script Template – Playwright + FFmpeg

> Pipeline: HTML → Playwright PNG sequence → FFmpeg MP4.

## Yêu cầu cài đặt

```bash
npm i -D playwright
npx playwright install chromium
# FFmpeg cài hệ thống:
#   Windows: choco install ffmpeg / scoop install ffmpeg
#   macOS:   brew install ffmpeg
#   Linux:   sudo apt install ffmpeg
```

## capture.js – Playwright capture script

```js
// videos/{name}-capture.js
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const HTML_PATH    = path.resolve(__dirname, '{name}.html');
const OUTPUT_DIR   = path.resolve(__dirname, '{name}-frames');
const TOTAL_FRAMES = 1800;     // 30s × 60fps
const VIEWPORT     = { width: 1920, height: 1080 }; // ratio chính

(async () => {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  // Inject capture flag BEFORE page loads
  await page.addInitScript(() => { window.__capture = true; });
  await page.goto(`file://${HTML_PATH}`);
  await page.waitForFunction(() => typeof window.__renderFrame === 'function');

  console.log(`Capturing ${TOTAL_FRAMES} frames at ${VIEWPORT.width}×${VIEWPORT.height}…`);
  const startTime = Date.now();

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    await page.evaluate(frame => {
      window.__currentFrame = frame;
      window.__renderFrame(frame);
    }, f);

    // Wait one rAF tick for browser to paint
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));

    const filename = `frame_${String(f).padStart(5, '0')}.png`;
    await page.screenshot({
      path: path.join(OUTPUT_DIR, filename),
      omitBackground: false,
    });

    if (f % 60 === 0) {
      const elapsed = (Date.now() - startTime) / 1000;
      const eta = (elapsed / Math.max(1, f)) * (TOTAL_FRAMES - f);
      console.log(`  frame ${f}/${TOTAL_FRAMES}  elapsed=${elapsed.toFixed(0)}s  eta=${eta.toFixed(0)}s`);
    }
  }

  await browser.close();
  console.log(`✓ Saved ${TOTAL_FRAMES} frames to ${OUTPUT_DIR}`);
  console.log(`Next: run encode script.`);
})();
```

## encode.sh – FFmpeg ghép MP4 (Linux/Mac)

```bash
#!/bin/bash
# videos/{name}-encode.sh
set -e

NAME="{name}"
FRAMES_DIR="${NAME}-frames"
OUT_MP4="${NAME}.mp4"
OUT_WEBM="${NAME}.webm"

# H.264 MP4 – tương thích mọi platform
ffmpeg -y \
  -framerate 60 \
  -i "${FRAMES_DIR}/frame_%05d.png" \
  -c:v libx264 \
  -pix_fmt yuv420p \
  -preset slow \
  -crf 18 \
  -movflags +faststart \
  "${OUT_MP4}"

# VP9 WebM – web fallback nhỏ hơn
ffmpeg -y \
  -framerate 60 \
  -i "${FRAMES_DIR}/frame_%05d.png" \
  -c:v libvpx-vp9 \
  -pix_fmt yuv420p \
  -b:v 0 -crf 30 \
  "${OUT_WEBM}"

echo "✓ ${OUT_MP4} + ${OUT_WEBM} ready."
ls -lh "${OUT_MP4}" "${OUT_WEBM}"
```

## encode.bat – FFmpeg Windows

```bat
@echo off
set NAME={name}
set FRAMES_DIR=%NAME%-frames
set OUT_MP4=%NAME%.mp4

ffmpeg -y -framerate 60 -i "%FRAMES_DIR%\frame_%%05d.png" -c:v libx264 -pix_fmt yuv420p -preset slow -crf 18 -movflags +faststart "%OUT_MP4%"

if errorlevel 1 (echo Encode failed.& exit /b 1)
echo Done: %OUT_MP4%
dir "%OUT_MP4%"
```

## README.md hướng dẫn user

```markdown
# Video {Name} – Hướng dẫn render

## Cài 1 lần
```bash
npm i -D playwright
npx playwright install chromium
# FFmpeg: brew install ffmpeg / choco install ffmpeg / apt install ffmpeg
```

## Render
```bash
# 1. Capture PNG sequence (~3-8 phút cho 30s 60fps)
node {name}-capture.js

# 2. Ghép MP4 (~30-60s)
bash {name}-encode.sh   # Mac/Linux
{name}-encode.bat       # Windows

# 3. Output
# {name}.mp4   (H.264, share Facebook/Instagram/TikTok)
# {name}.webm  (VP9, embed website)
```

## Troubleshoot
- Frame trống / đen: Kiểm tra `window.__capture` đã set, `window.__renderFrame` đã expose.
- File MP4 quá to (>50MB): tăng `-crf` từ 18 → 23.
- Playback giật trên iOS: đảm bảo `-pix_fmt yuv420p` + `-movflags +faststart` có trong lệnh ffmpeg.
- TikTok upload báo lỗi: đổi `-c:v libx264` thành `-c:v libx264 -profile:v main -level 3.1`.
```

## Multi-ratio render

Loop 3 ratio:

```js
const RATIOS = [
  { name: '16-9',  w: 1920, h: 1080, suffix: '_16x9' },
  { name: '9-16',  w: 1080, h: 1920, suffix: '_9x16' },
  { name: '1-1',   w: 1080, h: 1080, suffix: '_1x1'  },
];

for (const r of RATIOS) {
  // newContext({viewport: {width: r.w, height: r.h}}) → capture
  // page.evaluate(ratio => document.getElementById('stage').className = `stage ratio-${ratio}`, r.name)
}
```

## File size benchmark

| Length | Ratio | Frames | PNG total | MP4 H.264 (crf 18) |
|---|---|---|---|---|
| 6s | 1080×1920 | 360 | ~250MB | ~2-4 MB |
| 15s | 1920×1080 | 900 | ~600MB | ~6-12 MB |
| 30s | 1920×1080 | 1800 | ~1.2GB | ~12-25 MB |
| 60s | 1920×1080 | 3600 | ~2.4GB | ~25-50 MB |

→ Nhớ xoá `{name}-frames/` sau khi render xong MP4 (chiếm dung lượng).

<!-- vbk-wm: 717a6f0475080977 · 0aa806af -->
