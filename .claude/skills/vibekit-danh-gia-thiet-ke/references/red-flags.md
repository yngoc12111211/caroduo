# Red Flags – AI-Slop Patterns

**Mục đích:** Mẫu số chung của AI training data → làm mất bản sắc brand. Khi reviewer thấy pattern này, hạ điểm chiều 4 (Bản Sắc Thương Hiệu).

Reviewer phải kiểm `brand_assets_path` trước khi gán slop – brand spec có thể quy định pattern là chủ ý (vd Notion dùng emoji icon là chủ đích).

---

## Color & Gradient

| Pattern | Vì sao là slop |
|---|---|
| Gradient `#6B46C1 → #EC4899` (tím-hồng) | Công thức "tech-feel" gặp ở mọi SaaS landing 2020-2024 |
| Gradient `#3B82F6 → #8B5CF6` (xanh-tím) | Tailwind default gradient, brand-zero |
| Cyber-neon `#0D1117` background | GitHub dark mode clone |
| Pure black `#000000` | Lazy default, thiếu nhiệt độ – chọn `#0a0a0a` hoặc `#0d0d0e` warm hơn |
| Glow purple `box-shadow: 0 0 80px purple` | Cliché "AI startup glow" |

## Typography

| Pattern | Vì sao là slop |
|---|---|
| Inter làm display | Demo chưa polish – Inter là body font, không phải display |
| Roboto làm display | Material Design default, brand-zero |
| Arial / Helvetica làm display | Fallback an toàn nhưng không có character |
| Font weight ≥800 cho hero | Cliché 2018-2022, không tinh tế |
| Tracking `letter-spacing: -0.05em` cho display lớn | Cliché Apple-imitate, không hợp đa số brand |

## Component

| Pattern | Vì sao là slop |
|---|---|
| Card `border-radius: 12px` + `border-left: 4px solid blue` | Material/Tailwind cliché 2020-2024 |
| Glassmorphism (`backdrop-blur` + transparency) | Đã hết thời, dùng phải chủ đích |
| Icon = emoji (vd 🚀 cho "launch", 💡 cho "idea") | "Không pro thì độn emoji" |
| SVG vẽ người/vật bằng tay | Tỷ lệ kỳ dị – dùng ảnh thật hoặc honest placeholder |
| CSS silhouette thay product thật | Brand-zero – luôn dùng ảnh sản phẩm thật |
| Lucide-react icon mặc định không edit | Generic – brand mạnh thường có icon system riêng |

## Layout

| Pattern | Vì sao là slop |
|---|---|
| Hero giữa, 2 cột, image phải | Default landing template 2020-2024 |
| "Trusted by" logo grid 5-6 logo random | Cliché – chỉ dùng nếu có 3 logo recognizable |
| Pricing 3 card "Free / Pro / Enterprise" middle highlighted | Default SaaS pricing template |
| Footer 4 cột (Product / Company / Resources / Legal) | Default footer, không có character |
| FAQ accordion 6-8 items đặt cuối page | Cliché – chỉ dùng nếu user thật sự hỏi |

## Copy

| Pattern | Vì sao là slop |
|---|---|
| "Khám phá hành trình của bạn" | Dịch máy "Discover your journey" |
| "Click vào đây để bắt đầu" | Tiếng Việt giả – nói "Bắt đầu ngay" |
| "Trao quyền cho bạn..." | Dịch "Empower you..." – tiếng Việt không dùng vậy |
| "Mở khoá tiềm năng" | Dịch "Unlock potential" – sáo rỗng |
| Heading bắt đầu bằng "Cách / Tại sao / Khi nào" toàn bộ section | Listicle-feel, không storytelling |

## Motion

| Pattern | Vì sao là slop |
|---|---|
| Fade-in từ dưới lên cho mọi section khi scroll | Cliché AOS/Framer default |
| Parallax layer 0.5x slow | Cliché 2015-2020, gây motion sickness |
| Spinner gradient quay vô tận | Generic loading – nên có brand loading |
| Hover lift `translateY(-4px)` cho mọi card | Default Tailwind, không có character |

---

## Khi nào phá lệ hợp lệ

Brand spec viết rõ dùng (vd Notion dùng emoji làm icon là chủ ý). Reviewer check brand spec trước khi gán slop. Nếu brand chưa có spec, designer được khuyến khích **né slop làm baseline**, ngay cả khi nó "phổ biến và an toàn".

## Thay vào, dùng gì?

| Thay vì slop | Dùng |
|---|---|
| Gradient tím-hồng | 1 màu nền có nhiệt độ + 1 accent xuyên suốt |
| Inter display | Display serif (Newsreader / Source Serif / EB Garamond / Playfair) |
| Emoji icon | Icon system riêng (Tabler / Lucide có edit) hoặc pictogram custom |
| SVG vẽ người | Ảnh thật (Wikimedia Commons PD, Met Museum API, Unsplash) |
| Card bo tròn left-border | Card phẳng + typography nhấn |
| Cyber-neon `#0D1117` | Nền có nhiệt (`#0a0e0f` cool, `#0e0a0a` warm, `#0d0c0a` paper-dark) |

<!-- vbk-wm: 717a6f0475080977 · 30d79b63 -->
