# Device Frames – iOS / Android / Desktop

**Mục đích:** Khi mockup là app screen (không phải landing web), cần wrap nội dung trong device frame để user thấy "đây là app trên điện thoại". Frame viết bằng pure CSS theo spec public Apple HIG / Material Design.

**Nguyên tắc:**
- Frame là dụng cụ giao tiếp – không cần pixel-perfect Apple device. Cần đủ để user nhận ra "iPhone-like" / "Android-like".
- Spec dimension lấy từ HIG public (developer.apple.com/design/human-interface-guidelines).
- KHÔNG copy frame có sẵn từ asset library bên thứ 3 (rủi ro license).

---

## 1. iPhone 15 Pro Frame (CSS-only)

**Reference dimension** (HIG public):
- Outer width: 393pt × 852pt
- Border radius: 47.33pt
- Dynamic Island: 124pt × 36pt, top offset 12pt
- Safe area top: 59pt (status bar + dynamic island region)
- Safe area bottom: 34pt (home indicator)

**HTML/CSS frame:**

```html
<style>
  .iphone-15-pro {
    width: 393px;
    height: 852px;
    background: #000;
    border-radius: 47px;
    padding: 8px;
    box-shadow:
      0 0 0 2px #2a2a2a,
      0 24px 48px -12px rgba(0,0,0,0.4);
    position: relative;
    margin: 0 auto;
  }

  .iphone-15-pro__screen {
    width: 100%;
    height: 100%;
    background: #fff;
    border-radius: 40px;
    overflow: hidden;
    position: relative;
  }

  .iphone-15-pro__island {
    position: absolute;
    top: 12px;
    left: 50%;
    transform: translateX(-50%);
    width: 124px;
    height: 36px;
    background: #000;
    border-radius: 18px;
    z-index: 50;
  }

  .iphone-15-pro__status-bar {
    position: absolute;
    top: 12px;
    left: 0;
    right: 0;
    height: 47px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 32px;
    font-family: -apple-system, sans-serif;
    font-size: 17px;
    font-weight: 600;
    color: #000;
    z-index: 40;
  }

  .iphone-15-pro__home-indicator {
    position: absolute;
    bottom: 8px;
    left: 50%;
    transform: translateX(-50%);
    width: 134px;
    height: 5px;
    background: #000;
    border-radius: 3px;
    opacity: 0.4;
  }

  .iphone-15-pro__content {
    padding-top: 59px;
    padding-bottom: 34px;
    height: 100%;
    overflow-y: auto;
  }
</style>

<div class="iphone-15-pro">
  <div class="iphone-15-pro__screen">
    <div class="iphone-15-pro__island"></div>
    <div class="iphone-15-pro__status-bar">
      <span>9:41</span>
      <span>● ▲ ▮▮</span>
    </div>
    <div class="iphone-15-pro__content">
      <!-- App content here -->
    </div>
    <div class="iphone-15-pro__home-indicator"></div>
  </div>
</div>
```

**Lưu ý:**
- Time `9:41` là time chuẩn Apple dùng trong mọi marketing material.
- Status bar icons (●▲▮▮) là mockup symbol, không phải SF Symbols thật (license).

## 2. Android 15 Frame

**Reference dimension** (Material Design 3 public):
- Outer width: 412dp × 915dp (Pixel 8 baseline)
- Border radius: 28dp
- Status bar height: 24dp
- Navigation bar height: 48dp (gesture) / 56dp (3-button)
- Punch hole camera: top center, 12dp diameter

**HTML/CSS frame:**

```html
<style>
  .android-15 {
    width: 412px;
    height: 915px;
    background: #1c1c1c;
    border-radius: 32px;
    padding: 6px;
    box-shadow: 0 24px 48px -12px rgba(0,0,0,0.4);
    margin: 0 auto;
  }

  .android-15__screen {
    width: 100%;
    height: 100%;
    background: #fff;
    border-radius: 26px;
    overflow: hidden;
    position: relative;
  }

  .android-15__camera-hole {
    position: absolute;
    top: 14px;
    left: 50%;
    transform: translateX(-50%);
    width: 12px;
    height: 12px;
    background: #000;
    border-radius: 50%;
    z-index: 50;
  }

  .android-15__status-bar {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 36px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 16px;
    font-family: 'Roboto', sans-serif;
    font-size: 14px;
    color: #000;
    z-index: 40;
  }

  .android-15__nav-bar {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 48px;
    background: #fff;
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .android-15__nav-bar::after {
    content: '';
    width: 108px;
    height: 4px;
    background: #1c1c1c;
    border-radius: 2px;
  }

  .android-15__content {
    padding-top: 36px;
    padding-bottom: 48px;
    height: 100%;
    overflow-y: auto;
  }
</style>

<div class="android-15">
  <div class="android-15__screen">
    <div class="android-15__camera-hole"></div>
    <div class="android-15__status-bar">
      <span>09:41</span>
      <span>📶 📡 🔋</span>
    </div>
    <div class="android-15__content">
      <!-- App content here -->
    </div>
    <div class="android-15__nav-bar"></div>
  </div>
</div>
```

## 3. Desktop Browser Frame (macOS Safari-like)

**Mục đích:** Wrap landing/SaaS screen trong browser frame để user thấy "đây là website".

```html
<style>
  .browser-frame {
    width: 100%;
    max-width: 1280px;
    margin: 0 auto;
    background: #f0f0f0;
    border-radius: 12px 12px 0 0;
    box-shadow: 0 24px 48px -12px rgba(0,0,0,0.2);
    overflow: hidden;
  }

  .browser-frame__chrome {
    background: #e8e8e8;
    padding: 12px 16px;
    display: flex;
    align-items: center;
    gap: 8px;
    border-bottom: 1px solid #d0d0d0;
  }

  .browser-frame__dots {
    display: flex;
    gap: 6px;
  }

  .browser-frame__dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
  }

  .browser-frame__dot--red { background: #ff5f57; }
  .browser-frame__dot--yellow { background: #ffbd2e; }
  .browser-frame__dot--green { background: #28c840; }

  .browser-frame__url {
    flex: 1;
    background: #fff;
    border-radius: 6px;
    padding: 4px 12px;
    font-family: -apple-system, sans-serif;
    font-size: 12px;
    color: #555;
    text-align: center;
  }

  .browser-frame__content {
    background: #fff;
    aspect-ratio: 16/10;
    overflow: hidden;
  }
</style>

<div class="browser-frame">
  <div class="browser-frame__chrome">
    <div class="browser-frame__dots">
      <div class="browser-frame__dot browser-frame__dot--red"></div>
      <div class="browser-frame__dot browser-frame__dot--yellow"></div>
      <div class="browser-frame__dot browser-frame__dot--green"></div>
    </div>
    <div class="browser-frame__url">{BRAND_DOMAIN}.com</div>
  </div>
  <div class="browser-frame__content">
    <!-- Web content here -->
  </div>
</div>
```

## 4. Tablet Frame (iPad-like)

```html
<style>
  .tablet-frame {
    width: 820px;
    height: 1180px;
    background: #1c1c1c;
    border-radius: 24px;
    padding: 16px;
    box-shadow: 0 24px 48px -12px rgba(0,0,0,0.4);
    margin: 0 auto;
  }

  .tablet-frame__screen {
    width: 100%;
    height: 100%;
    background: #fff;
    border-radius: 12px;
    overflow: hidden;
  }
</style>

<div class="tablet-frame">
  <div class="tablet-frame__screen">
    <!-- iPad content here -->
  </div>
</div>
```

---

## Khi nào KHÔNG dùng device frame

- Landing web → dùng browser frame (#3) hoặc full-bleed
- Email design → render trong email client preview, không phone frame
- Print artwork → no frame
- Pitch deck → slide thường full-bleed, không phone frame trừ khi đang demo app

## Khi PHẢI dùng device frame

- App screen (mobile / tablet) – luôn wrap trong frame
- Marketing video screen capture – wrap trong frame để rõ context
- App store screenshot mockup – frame bắt buộc

## Quy ước scale

Frame có thể scale xuống bằng `transform: scale(0.6)` để fit container, nhưng giữ nguyên dimension gốc để aspect-ratio chuẩn.

<!-- vbk-wm: 717a6f0475080977 · dd4f084b -->
