# Anti-AI-Slop Rules (CRITICAL)

**Mục đích:** AI slop = mẫu số chung của training corpus = không mang brand info. Default AI output = pha loãng brand thành "lại một trang AI làm". File này là checklist bắt buộc đọc TRƯỚC khi render Hi-Fi mockup.

---

## Bảng cấm

| # | Pattern | Vì sao tránh |
|---|---------|-------------|
| 1 | **Purple gradient hung hãn** | Công thức "tech-feel" gặp ở mọi SaaS landing. Mở 10 trang AI startup → 8 trang có gradient tím. |
| 2 | **Emoji làm icon** | "Không pro thì độn emoji" — emoji không có brand info, scale kém trên print/dark mode. |
| 3 | **Card bo tròn + left border accent** | Cliché Material/Tailwind 2020-2024. Mọi template free đều dùng pattern này. |
| 4 | **SVG vẽ người/vật** | Tỷ lệ kỳ dị, uncanny valley — dùng ảnh thật hoặc honest placeholder. |
| 5 | **CSS silhouette thay product thật** | Brand-zero: xoá ảnh sản phẩm đi thì landing nào cũng giống nhau. |
| 6 | **Inter/Roboto/Arial làm display font** | Trông như demo chưa polish. Display cần font có tính cách (serif, slab, display sans). |
| 7 | **Cyber-neon `#0D1117`** | Bản sao GitHub dark mode. Mọi "dark theme" AI đều converge về tone này. |
| 8 | **Gradient background toàn trang** | Che giấu việc thiếu content hierarchy. Gradient chỉ OK khi có lý do (brand spec, focal point). |
| 9 | **"Hero image" là blob/mesh gradient** | Không ai nhớ blob gradient. Hero phải có message hoặc product shot. |
| 10 | **Stock illustration style unDraw/Storyset** | 2019-2023 mọi startup dùng → nhận ra ngay "landing template". |

## Phá lệ hợp lệ duy nhất

Brand spec viết rõ dùng pattern đó. Ví dụ: Notion dùng emoji → OK. Linear dùng gradient tím → OK vì là brand color, không phải "AI default".

## Thay vào đâu

| Thay vì | Dùng |
|---------|------|
| Gradient tím generic | `oklch()` gradient từ brand palette, hoặc solid color + texture subtle |
| Emoji icon | Lucide / Phosphor SVG icon, hoặc honest placeholder ô vuông + label |
| Card bo tròn + border | Grid layout rõ ràng, hoặc border-bottom thin, hoặc negative space phân vùng |
| SVG illustration người | Ảnh thật (Unsplash/Wikimedia) hoặc placeholder xám + label |
| CSS silhouette | `<img src>` ảnh sản phẩm thật từ press kit / App Store |
| Inter display | Serif display (Source Serif 4, Newsreader, EB Garamond) hoặc display sans có tính cách (Geist, Söhne) |
| `#0D1117` dark theme | Dark tone từ brand palette, vd `#0a0e1a` (deep navy) hoặc `#1c1917` (warm ink) |

## Self-check 3 câu trước khi giao

1. **Nếu xoá tên brand + logo**, landing này có khác gì 1000 landing AI khác không? Nếu không khác → slop.
2. **Mỗi gradient/emoji/border-accent** trong file → hỏi "có cần thật không?" Nếu xoá đi trang vẫn OK → xoá.
3. **Screenshot 5 giây**: user xem 5s nhớ gì? Nếu chỉ nhớ "trang tím đẹp" mà không nhớ message → slop.

## Quy tắc density

- **System-first, no filler**: mỗi element phải earn its place. White space là design problem, dùng composition giải, không độn content.
- Cảnh giác "data slop" (số liệu random), "iconography slop" (icon grid 6 cái chỉ vì có 6 feature), "gradient slop" (gradient che thiếu hierarchy).

<!-- vbk-wm: 717a6f0475080977 · dee90006 -->
