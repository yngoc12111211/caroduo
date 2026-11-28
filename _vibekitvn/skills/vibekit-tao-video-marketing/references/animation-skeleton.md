# Animation HTML Skeleton – 60fps Deterministic

> Frame-driven animation: dựa `window.__currentFrame` thay vì real time.
> Capture tool inject frame number → Playwright screenshot deterministic.

## Skeleton template (16:9 1920×1080)

```html
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>{Video Name}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    html, body { margin: 0; background: #000; overflow: hidden; }
    .stage {
      width: 1920px; height: 1080px;
      position: relative; overflow: hidden;
      background: #0f172a; color: #fff;
      font-family: 'Inter', system-ui, sans-serif;
    }
    /* ratio variants */
    .stage.ratio-9-16 { width: 1080px; height: 1920px; }
    .stage.ratio-1-1  { width: 1080px; height: 1080px; }
    /* fit to viewport (preview only) */
    @media (max-aspect-ratio: 16/9) {
      .stage { transform: scale(calc(100vw / 1920)); transform-origin: top left; }
    }
    .scene { position: absolute; inset: 0; opacity: 0; }
    .scene.visible { opacity: 1; }
  </style>
</head>
<body>
  <div class="stage" id="stage">
    <section class="scene" data-start="0"   data-end="180" id="hook">     <!-- 0-3s --> </section>
    <section class="scene" data-start="180" data-end="600" id="tension">  <!-- 3-10s --> </section>
    <section class="scene" data-start="600" data-end="1500" id="reveal">  <!-- 10-25s --> </section>
    <section class="scene" data-start="1500" data-end="1800" id="cta">    <!-- 25-30s --> </section>
  </div>

  <script>
    const TOTAL_FRAMES = 1800;   // 30s × 60fps
    const FPS = 60;
    const scenes = [...document.querySelectorAll('.scene')];

    function render(frame) {
      scenes.forEach(s => {
        const start = +s.dataset.start;
        const end   = +s.dataset.end;
        const visible = frame >= start && frame < end;
        s.classList.toggle('visible', visible);
        if (visible) {
          const localFrame = frame - start;
          const progress = localFrame / (end - start); // 0..1
          renderScene(s, localFrame, progress);
        }
      });
    }

    function renderScene(scene, f, p) {
      // example: text fade-in + slide
      const text = scene.querySelector('.headline');
      if (text) {
        const fadeIn = Math.min(1, f / 30);  // 0.5s fade
        text.style.opacity = fadeIn;
        text.style.transform = `translateY(${(1 - fadeIn) * 40}px)`;
      }
      const number = scene.querySelector('.count-up');
      if (number) {
        const target = +number.dataset.target;
        const easeP = 1 - Math.pow(1 - p, 3); // ease-out cubic
        number.textContent = Math.round(target * easeP).toLocaleString('vi-VN');
      }
    }

    // Capture mode: tool sets window.__currentFrame and calls render(frame)
    if (window.__capture === true) {
      window.__renderFrame = render;
    } else {
      // Preview mode: real-time loop
      const start = performance.now();
      function loop() {
        const elapsed = (performance.now() - start) / 1000;
        const frame = Math.floor(elapsed * FPS) % TOTAL_FRAMES;
        render(frame);
        requestAnimationFrame(loop);
      }
      loop();
    }
  </script>
</body>
</html>
```

## Easing functions

```js
const easeOutCubic   = p => 1 - Math.pow(1 - p, 3);
const easeInOutCubic = p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const easeOutBack    = p => { const c1 = 1.70158; const c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
const easeInOutSine  = p => -(Math.cos(Math.PI * p) - 1) / 2;
```

## Animation primitives

### Fade-in
```js
el.style.opacity = Math.min(1, f / FRAMES_FADE);
```

### Slide-in left
```js
const p = Math.min(1, f / FRAMES_SLIDE);
el.style.transform = `translateX(${(1 - easeOutCubic(p)) * -200}px)`;
el.style.opacity = p;
```

### Count-up number
```js
const p = easeOutCubic(Math.min(1, f / FRAMES_COUNT));
el.textContent = Math.round(target * p).toLocaleString('vi-VN');
```

### Scale pop (CTA button pulse)
```js
const pulse = 1 + Math.sin(f * 0.1) * 0.05;
btn.style.transform = `scale(${pulse})`;
```

### Cross-fade scene transition (overlap 18 frames = 0.3s)
```js
// Tại boundary scene N → N+1, cả 2 scene cùng visible 18 frame
// Scene N opacity giảm 1→0, scene N+1 opacity tăng 0→1
```

### Phone mockup screen swap
```js
const screens = ['screen-1.png', 'screen-2.png', 'screen-3.png'];
const idx = Math.floor(f / 60) % screens.length;
img.src = screens[idx];
```

## Multi-ratio adaptive

```css
.stage { --base: 1920px; }
.stage.ratio-9-16 {
  --base: 1080px;
  width: 1080px; height: 1920px;
}
.headline { font-size: calc(var(--base) / 28); } /* tự scale theo ratio */
.cta-button { padding: calc(var(--base) / 60); }
```

## Performance tips

- Tránh `box-shadow` lớn + `filter: blur` (capture chậm 5-10×).
- Image preload trước scene render.
- SVG inline thay vì external file – capture không cần chờ network.
- Không dùng `Date.now()` / `performance.now()` trong logic animation.

<!-- vbk-wm: 717a6f0475080977 · 9009aa7f -->
