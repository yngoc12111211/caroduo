# Asset Sources – Public Domain & Free Image

**Mục đích:** Danh mục nguồn ảnh public dùng được cho mockup hi-fi mà không vi phạm bản quyền. Ưu tiên direct CDN URL để mockup standalone không phải tải file về.

---

## 1. Unsplash (Recommended)

- **URL pattern**: `https://images.unsplash.com/photo-{ID}?w={WIDTH}&q={QUALITY}&auto=format&fit=crop`
- **License**: Unsplash License – tự do dùng, không cần attribution (nhưng khuyến khích).
- **Phù hợp**: Lifestyle, business, nature, food, technology, people (consent unclear cho 1 số ảnh có người).
- **Cảnh báo**: Tránh ảnh "stock-feel" (nhân viên cười toét bắt tay) – chọn ảnh "documentary-feel" tự nhiên.

**Cách lấy ID:**
1. Mở `unsplash.com`, search keyword.
2. Click ảnh → URL có dạng `https://unsplash.com/photos/SLUG-{ID}`.
3. Trong mockup dùng `https://images.unsplash.com/photo-{ID}?w=1200&q=80&auto=format&fit=crop`.

**Ví dụ direct URL (không cần download):**
```
https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&q=80
https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80
```

## 2. Wikimedia Commons

- **URL**: `https://commons.wikimedia.org/wiki/File:{name}.jpg`
- **Direct image**: `https://upload.wikimedia.org/wikipedia/commons/{path}`
- **License**: chủ yếu Public Domain hoặc Creative Commons – ĐỌC license từng ảnh.
- **Phù hợp**: Historical, artwork, architecture, landmark VN, cultural heritage.

**Tip cho brand VN**: Search "Vietnam" + "Hanoi" / "lacquerware" / "Đông Sơn" → có nhiều ảnh PD chất lượng cao.

## 3. Met Museum Open Access

- **API**: `https://collectionapi.metmuseum.org/public/collection/v1/objects/{id}`
- **License**: CC0 – tự do hoàn toàn.
- **Phù hợp**: Editorial, art-driven brand, Japanese Zen / Editorial Trust direction.

**Cách lấy:**
1. Browse `metmuseum.org/art/collection/search` → chọn `Open Access` only.
2. Object ID trong URL → dùng API endpoint trên → field `primaryImage` / `primaryImageSmall`.

**Ví dụ direct URL:**
```
https://images.metmuseum.org/CRDImages/as/original/DP-32395-001.jpg
```

## 4. Smithsonian Open Access

- **URL**: `collections.si.edu`
- **License**: CC0 – tự do hoàn toàn.
- **Phù hợp**: Science, history, natural history, Americana editorial.

## 5. Pexels (Free, attribution optional)

- **URL pattern**: `https://images.pexels.com/photos/{id}/pexels-photo-{id}.jpeg?w={W}`
- **License**: Pexels License – tự do, attribution optional.
- **Phù hợp**: Lifestyle, business stock – tương tự Unsplash, library nhỏ hơn.

## 6. NASA Image Library

- **URL**: `images.nasa.gov`
- **License**: Public Domain (đa số).
- **Phù hợp**: Space, science, tech aspirational, AI/data brand.

## 7. National Library of Vietnam (Thư viện Quốc gia VN)

- **URL**: `nlv.gov.vn`
- **License**: Tuỳ ảnh – check.
- **Phù hợp**: Brand heritage VN cần ảnh historical Việt Nam.

## 8. Pixabay

- **URL**: `pixabay.com`
- **License**: Pixabay License – tự do, attribution optional.
- **Phù hợp**: General stock, illustration vector free.

## 9. Lorem Picsum (Lorem Ipsum cho ảnh)

- **URL**: `https://picsum.photos/{w}/{h}` hoặc `https://picsum.photos/seed/{seed}/{w}/{h}`
- **License**: Public.
- **Phù hợp**: PROTOTYPE chỉ – ảnh random không liên quan content. Dùng khi chưa biết chọn gì.

**Ví dụ:**
```
https://picsum.photos/seed/landing-hero/1200/800
https://picsum.photos/seed/feature-1/600/400
```

## 10. Avatar Placeholder – DiceBear

- **URL**: `https://api.dicebear.com/7.x/{style}/svg?seed={name}&size={size}`
- **License**: Free for commercial use (xem từng style).
- **Style nên dùng**: `notionists`, `lorelei`, `personas`, `shapes`.
- **Cảnh báo**: KHÔNG dùng cho final brand. OK cho mockup honest placeholder.

**Ví dụ:**
```
https://api.dicebear.com/7.x/notionists/svg?seed=Nguyen%20Van%20A&size=64
https://api.dicebear.com/7.x/shapes/svg?seed=user-001
```

---

## Nguồn KHÔNG nên dùng

| Nguồn | Vì sao |
|---|---|
| Google Images | Không rõ license, đa số có bản quyền |
| Pinterest | Bản quyền không rõ |
| AI image (Midjourney/DALL-E) trong mockup | Brand sai, "uncanny valley" tay 6 ngón |
| ui-faces.co clone (avatar AI face) | "AI face" có thể tạo similarity với người thật |
| Stock library trả phí (Shutterstock/Getty) | Không có license trong mockup |

## Quy ước attribution

Mọi mockup có ảnh public phải có comment HTML đầu file:

```html
<!--
  Asset credits:
  - Hero image: Unsplash @photographer-name (https://unsplash.com/photos/XXX) – Unsplash License
  - Feature 1: Wikimedia Commons "File:Hanoi-Vietnam.jpg" – Public Domain
  - Avatar: DiceBear notionists style – CC0
-->
```

Khi giao mockup cho dev: dev biết source để đổi thành asset thật của brand sau.

## Quy ước resolution

Mockup hi-fi:
- **Hero image**: ≥1200px width, q=80
- **Feature image**: 600-800px width, q=80
- **Avatar**: 48-96px (square)
- **Logo client placeholder**: 120-200px width
- **Background hero**: ≥1920px width nếu full-bleed

Tránh request ảnh quá lớn (≥4000px) → load chậm, mockup mở chậm.

<!-- vbk-wm: 717a6f0475080977 · 4ead20f3 -->
