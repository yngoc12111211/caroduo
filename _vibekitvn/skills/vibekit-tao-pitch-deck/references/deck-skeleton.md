# HTML Deck Skeleton – Pitch Deck Standalone

> Clean-room HTML pattern: 1 file standalone 1920×1080, keyboard navigation,
> presenter view inject, không dependency ngoài React/Tailwind CDN.

## Cấu trúc HTML

```html
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>{Deck Name}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    @page { size: 1920px 1080px landscape; margin: 0; }
    html, body { margin: 0; background: #000; overflow: hidden; }
    .deck { width: 100vw; height: 100vh; position: relative; }
    .slide {
      width: 1920px; height: 1080px;
      position: absolute; top: 50%; left: 50%;
      transform: translate(-50%, -50%) scale(var(--scale, 1));
      transform-origin: center;
      display: none; padding: 80px 120px;
      box-sizing: border-box;
    }
    .slide.active { display: flex; flex-direction: column; }
    .slide-num { position: absolute; bottom: 24px; right: 32px; opacity: 0.4; font-size: 14px; }
    .speaker-notes { display: none; }
    @media print { .slide { display: flex !important; page-break-after: always; } }
  </style>
</head>
<body class="font-sans">
  <div class="deck" id="deck">
    <!-- Slide 1 -->
    <section class="slide active" data-slide-id="1" data-slide-name="hook">
      <h1 class="text-7xl font-bold leading-tight">…hook headline…</h1>
      <p class="text-2xl mt-6 opacity-70">…sub copy…</p>
      <span class="slide-num">1 / 14</span>
      <aside class="speaker-notes">…30-60s script…</aside>
    </section>

    <!-- Slide 2..14 -->
  </div>

  <script>
    const slides = document.querySelectorAll('.slide');
    let cur = 0;
    function show(i) {
      slides.forEach(s => s.classList.remove('active'));
      cur = (i + slides.length) % slides.length;
      slides[cur].classList.add('active');
      localStorage.setItem('deck-cur', cur);
    }
    function fitScale() {
      const sx = window.innerWidth / 1920;
      const sy = window.innerHeight / 1080;
      document.documentElement.style.setProperty('--scale', Math.min(sx, sy));
    }
    window.addEventListener('resize', fitScale); fitScale();
    document.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === ' ') show(cur + 1);
      if (e.key === 'ArrowLeft') show(cur - 1);
      if (e.key >= '1' && e.key <= '9') show(parseInt(e.key) - 1);
      if (e.key === 'f' || e.key === 'F') document.documentElement.requestFullscreen();
      if (e.key === 'p' || e.key === 'P') window.open(location.pathname.replace('.html', '-presenter.html'));
    });
  </script>
</body>
</html>
```

## Auto-fit logic

Slide cố định 1920×1080. Container tính scale = min(viewport_w/1920, viewport_h/1080) để vừa khung mọi màn hình. Audience xem trên 1366×768 vẫn thấy đúng tỉ lệ.

## Keyboard map

| Key | Action |
|---|---|
| → / Space | Next slide |
| ← | Previous slide |
| 1-9 | Jump slide |
| F | Fullscreen |
| P | Open presenter view |
| Esc | Exit fullscreen |

## Slide layout patterns

### Pattern A: Hero text full-bleed
```html
<section class="slide active items-center justify-center text-center">
  <h1 class="text-8xl font-black">70% phụ huynh VN từ bỏ học thêm trong 6 tuần.</h1>
</section>
```

### Pattern B: Headline + 3 bullets
```html
<section class="slide active">
  <h2 class="text-5xl font-bold">Vì sao bây giờ?</h2>
  <ul class="mt-8 space-y-4 text-2xl">
    <li>📱 70% phụ huynh đã quen Zalo Pay từ 2023.</li>
    <li>🤖 GPT-4 tutor cost giảm 100× từ 2024.</li>
    <li>📚 Luật giáo dục mới có hiệu lực Q3 2026.</li>
  </ul>
</section>
```

### Pattern C: KPI big number grid
```html
<section class="slide active">
  <h2 class="text-4xl font-bold">Traction 12 tháng</h2>
  <div class="grid grid-cols-3 gap-12 mt-12 flex-1">
    <div><div class="text-7xl font-black">$8K</div><div class="opacity-70">MRR (Stripe)</div></div>
    <div><div class="text-7xl font-black">1,200</div><div class="opacity-70">Paying users</div></div>
    <div><div class="text-7xl font-black">65%</div><div class="opacity-70">M3 retention</div></div>
  </div>
</section>
```

### Pattern D: Photo + headline overlay
```html
<section class="slide active relative p-0">
  <img src="https://images.unsplash.com/photo-XXX" class="absolute inset-0 w-full h-full object-cover" />
  <div class="absolute inset-0 bg-black/50"></div>
  <div class="relative z-10 m-20 text-white">
    <h1 class="text-7xl font-black">…</h1>
  </div>
</section>
```

## Speaker notes inject

Mỗi `<section class="slide">` có 1 `<aside class="speaker-notes">…</aside>` ẩn trên screen, hiển thị trong presenter view qua BroadcastChannel sync.

## Print to PDF

Ctrl+P → Layout Landscape → Paper Size 1920×1080 (custom) → Margins None → Background Graphics ON → Save as PDF.

<!-- vbk-wm: 717a6f0475080977 · 1eb96016 -->
