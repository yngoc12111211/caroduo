# HTML Mockup Skeleton

**Mục đích:** Template HTML standalone (React 18 + Tailwind 3 via CDN) — mở trình duyệt thấy ngay, không build pipeline. Đây là baseline để AI render mockup; điều chỉnh theo direction đã chọn.

**Nguyên tắc:**
- 1 file `.html` = 1 mockup. Không tách CSS/JS riêng.
- Import React + Tailwind via esm.sh & cdn.tailwindcss.com.
- Custom font qua Google Fonts CDN.
- Inline tất cả: palette, type scale, spacing token trong `<script type="text/tailwindcss">` config.
- KHÔNG build process. KHÔNG npm install.

---

## Skeleton baseline

```html
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{SCREEN_NAME} – {DIRECTION}</title>

  <!-- Tailwind CSS via CDN -->
  <script src="https://cdn.tailwindcss.com/3.4.1"></script>

  <!-- Custom Tailwind config theo direction -->
  <script type="text/tailwindcss">
    @theme {
      /* PALETTE direction */
      --color-anchor: #0a0a0a;
      --color-paper: #f5f1e8;
      --color-accent: #c9472a;
      --color-mute: #5a5550;

      /* TYPE SCALE */
      --text-display: clamp(2.5rem, 5vw, 4.5rem);
      --text-h1: clamp(2rem, 4vw, 3rem);
      --text-h2: 1.5rem;
      --text-body: 1rem;
      --text-caption: 0.875rem;

      /* SPACING TOKEN (4px grid) */
      --spacing-section: 6rem; /* 96px */
      --spacing-block: 3rem;   /* 48px */
      --spacing-stack: 1.5rem; /* 24px */
    }
  </script>

  <!-- Font – Google Fonts đổi theo direction -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,400;8..60,600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">

  <style>
    body {
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      background: var(--color-paper);
      color: var(--color-anchor);
    }
    .font-display {
      font-family: 'Source Serif 4', Georgia, serif;
      font-optical-sizing: auto;
      letter-spacing: -0.02em;
    }
  </style>
</head>

<body class="antialiased">
  <div id="root"></div>

  <!-- React 18 + JSX via esm.sh -->
  <script type="module">
    import React from 'https://esm.sh/react@18.3.1';
    import { createRoot } from 'https://esm.sh/react-dom@18.3.1/client';
    import htm from 'https://esm.sh/htm@3.1.1';

    const html = htm.bind(React.createElement);

    function App() {
      return html`
        <main>
          <${Header} />
          <${Hero} />
          <${SocialProof} />
          <${Features} />
          <${CTA} />
          <${Footer} />
        </main>
      `;
    }

    function Header() {
      return html`
        <header class="border-b border-anchor/10 bg-paper/80 backdrop-blur sticky top-0 z-10">
          <nav class="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <!-- Honest placeholder logo -->
              <div class="w-8 h-8 bg-anchor rounded-sm" aria-label="logo placeholder"></div>
              <span class="font-display text-lg">{BRAND_NAME}</span>
            </div>
            <div class="hidden md:flex items-center gap-8 text-sm">
              <a href="#" class="hover:text-accent">Sản phẩm</a>
              <a href="#" class="hover:text-accent">Bảng giá</a>
              <a href="#" class="hover:text-accent">Khách hàng</a>
              <a href="#" class="px-4 py-2 bg-anchor text-paper rounded-sm hover:bg-accent transition-colors">
                {CTA_PRIMARY}
              </a>
            </div>
          </nav>
        </header>
      `;
    }

    function Hero() {
      return html`
        <section class="max-w-6xl mx-auto px-6 py-24">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div class="lg:col-span-7">
              <p class="text-sm uppercase tracking-wider text-accent mb-4">{EYEBROW}</p>
              <h1 class="font-display text-5xl lg:text-7xl leading-[1.05] mb-6">
                {HERO_HEADLINE}
              </h1>
              <p class="text-lg text-mute max-w-xl mb-8 leading-relaxed">
                {HERO_SUBHEAD}
              </p>
              <div class="flex flex-wrap gap-4">
                <a href="#" class="px-6 py-3 bg-anchor text-paper rounded-sm font-medium hover:bg-accent transition-colors">
                  {CTA_PRIMARY}
                </a>
                <a href="#" class="px-6 py-3 border border-anchor rounded-sm hover:bg-anchor hover:text-paper transition-colors">
                  {CTA_SECONDARY}
                </a>
              </div>
            </div>
            <div class="lg:col-span-5">
              <!-- Image: Unsplash CDN public hoặc honest placeholder -->
              <img
                src="https://images.unsplash.com/photo-XXXX?w=800&q=80"
                alt="{ALT_TEXT_DESCRIBE_CONTEXT}"
                class="w-full aspect-[4/5] object-cover rounded-sm"
                loading="lazy"
              />
            </div>
          </div>
        </section>
      `;
    }

    // ... các section còn lại theo wireframe

    createRoot(document.getElementById('root')).render(html\`<\${App} />\`);
  </script>
</body>
</html>
```

---

## Quy ước viết section

Mỗi section là 1 React component nhỏ:

```js
function SectionName() {
  return html\`
    <section class="..." data-section="hero|social-proof|features|...">
      ...
    </section>
  \`;
}
```

`data-section` giúp dev sau này dễ tìm.

## Quy ước placeholder honest

Khi user chưa có asset thật:

```html
<!-- LOGO placeholder -->
<div class="w-32 h-10 bg-anchor/10 border border-dashed border-anchor/30 flex items-center justify-center text-xs text-mute">
  logo client
</div>

<!-- SCREENSHOT placeholder -->
<div class="aspect-[16/10] bg-anchor/5 border border-anchor/10 flex items-center justify-center text-mute text-sm">
  screenshot dashboard 1440×900
</div>

<!-- AVATAR placeholder -->
<div class="w-12 h-12 rounded-full bg-anchor/10 flex items-center justify-center text-anchor font-display">
  N
</div>
```

KHÔNG dùng AI face generator (uifaces.co clone), KHÔNG dùng emoji thay icon.

## Quy ước ảnh

- **Ưu tiên**: Unsplash CDN trực tiếp (`https://images.unsplash.com/photo-XXX?w=...&q=80`).
- **Wikimedia Commons**: cho ảnh historical / artwork (URL trực tiếp file).
- **Met Museum API**: `https://collectionapi.metmuseum.org/public/collection/v1/objects/{id}` → `primaryImageSmall`.
- **KHÔNG**: AI generator (Midjourney/DALL-E) trong mockup – brand sẽ "sai".

Mọi `<img>` phải có:
- `alt="{description ngữ cảnh}"` (không "image" / "photo")
- `loading="lazy"`
- `class="..."` chứa aspect-ratio + object-cover

## Responsive class baseline

Tailwind:

- Mobile-first: viết base class cho mobile 375px.
- `sm:` ≥640 / `md:` ≥768 / `lg:` ≥1024 / `xl:` ≥1280
- Test 3 viewport: 375 / 768 / 1440.

## Animation baseline

Tránh AOS / Framer Motion. Dùng CSS transition đơn giản:

```html
<a class="transition-colors duration-200 hover:text-accent">...</a>
<button class="transition-transform hover:-translate-y-0.5">...</button>
```

Nếu cần entrance animation:

```html
<style>
  @media (prefers-reduced-motion: no-preference) {
    .fade-up {
      animation: fadeUp 0.6s ease-out both;
    }
    @keyframes fadeUp {
      from { opacity: 0; transform: translateY(12px); }
      to { opacity: 1; transform: translateY(0); }
    }
  }
</style>
```

Respect `prefers-reduced-motion` luôn.

## Accessibility baseline

- `<main>` wrap content chính.
- `<nav>` cho navigation, `<footer>` cho footer.
- Heading hierarchy h1 → h2 → h3 (không skip).
- `<button>` cho action, `<a>` cho navigation – không nhầm.
- Mọi icon-only button có `aria-label`.
- Focus ring: dùng default `focus-visible:ring-2 ring-accent ring-offset-2`.

<!-- vbk-wm: 717a6f0475080977 · 60d5ca9f -->
