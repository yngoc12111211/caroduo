---
story_key: '3-5'
epic_key: 'E3'
title: 'OG meta tĩnh cho link phòng (F-05)'
status: review
created: '2026-11-28'
priority: 'P1'
sprint: 'S2'
depends_on: ['3-2']
blocks: ['7-3']
ac_verified: '4/4'
test_count: 14
---

# Story: OG preview

**Status:** review

## Yêu cầu F-05

- AC1: paste link phòng vào Zalo/Facebook/Messenger ⇒ có title, description, ảnh bàn cờ.
- AC2: ảnh 1200×630, < 300KB.
- AC3: trang khác (chủ, join, new-room) có preview đúng trang.

## Quyết định

- D1: **TĨNH** — một ảnh `public/og-cover.png` cho mọi phòng. Không sinh ảnh theo mã (B2 domain chưa mua, OG dynamic crawler tốn tài nguyên). Title/description tĩnh, không lộ UUID hay trạng thái ván.
- D2: Ảnh PNG vẽ bằng Node thuần (`zlib` + CRC32) trong `scripts/generate-og.mjs` — không dependency, không canvas, không font ngoài. Chữ "CARODUO" vẽ bằng bitmap font 5×7 tự define. Commit file PNG vào repo; script chỉ chạy lại khi đổi brand.
- D3: `metadataBase` lấy `NEXT_PUBLIC_SITE_URL`, fallback `https://caroduo.com` (placeholder B2). Khi mua domain chỉ đổi env — không sửa metadata.
- D4: Dùng `openGraph.type='website'`, `twitter.card='summary_large_image'`. `robots` mặc định. Không set `og:url` theo request (tránh crawler poison).
- D5: Mọi trang có metadata riêng: `/` (brand), `/join`, `/new-room`, `/r/[code]` (title "Vào phòng CaroDuo"), `/board` (xem thử). `r/[code]/generateMetadata` KHÔNG query DB (giữ đúng D1 tĩnh).

## Acceptance Criteria

- AC1: HTML SSR `/r/123456` (khi có DB) chứa `og:title`, `og:description`, `og:image`, `twitter:card`. Unit test hàm `ogFor(page)` trả đủ.
- AC2: `public/og-cover.png` tồn tại, PNG signature, IHDR width=1200 height=630, size < 300KB. Test đọc header file.
- AC3: metadata 5 trang khác nhau đúng tên; không trang nào fallback chung chung.
- AC4: `verify` + `build` exit 0.

## Tasks

- [x] Task 1 — `scripts/generate-og.mjs` + tạo PNG.
- [x] Task 2 — `src/shared/og-meta.ts` + wire layout/pages.
- [x] Task 3 — test + verify + artifact.

## Dev Agent Record

### Implementation Plan

1. `scripts/generate-og.mjs` — PNG 1200×630 thuần zlib + bitmap font 5×7, chạy 1 lần, commit ảnh.
2. `shared/og-meta.ts` — `OG_PAGES` + `ogMetadata(key)`, `metadataBase` từ env.
3. Wire layout + 4 page (`/`, `/join`, `/new-room`, `/r/[code]`, `/board`) — mỗi trang export metadata riêng.
4. Test unit metadata shape + PNG header/size + HTTP SSR `<meta>` thật.

### Debug Log

**1. Verify tsc: `openGraph.images` là union `OGImage | OGImage[]`.**

`expect(Array.isArray(images))` không narrow kiểu ⇒ `images?.[0]` lỗi TS7053. Sửa bằng guard `if (!Array.isArray(images)) throw ...` rồi dùng `images[0]`. Bài học: `expect(...)` của vitest KHÔNG narrow type cho tsc.

**2. PowerShell đọc/ghi file làm hỏng tiếng Việt (mojibake).**

Thay metadata block trong `app/page.tsx` bằng `$c -replace` + `Set-Content -Encoding UTF8` (Windows PowerShell 5.1) ⇒ toàn bộ tiếng Việt trong file thành `Chua c? v?n...` + thêm BOM. Đã rewrite full file bằng tool `write`. Khi cần sửa many-file dùng node script `readFileSync(path,'utf8')` / `writeFileSync(path, src, 'utf8')` — KHÔNG qua PowerShell `Set-Content`. Script wire tạm `scripts/wire-og-temp.mjs` đã xóa sau khi chạy.

**3. `/r/abc` (404) có OGP fallback + `robots=noindex`.**

Next render `notFound()` với metadata từ layout. Đúng kỳ vọng: link sai không nên được crawler index. Không phải lỗi.

### Completion Notes

**AC1 — PASS.** HTTP SSR thật: mọi trang có `og:title`, `og:description`, `og:image`, `og:image:width=1200`, `og:image:height=630`, `og:type=website`, `twitter:card=summary_large_image`, `twitter:image`. Unit 14 test kiểm shape + không lộ UUID/trạng thái ván. `generateMetadata` KHÔNG query DB.

**AC2 — PASS.** `public/og-cover.png`: PNG signature đúng, IHDR `1200×630`, bit depth 8, truecolor RGB, có IDAT/IEND, **6.558 bytes** (< 300KB). HTTP `GET /og-cover.png` ⇒ 200, size_download 6558. Generator thuần zlib, không dependency, không canvas.

**AC3 — PASS.** 5 trang metadata riêng: `/` = "CaroDuo — cờ caro online bằng link", `/join` = "Nhập mã phòng — CaroDuo", `/new-room` = "Tạo phòng — CaroDuo", `/board` = "Xem thử bàn cờ — CaroDuo", `/r/<code>` = "Vào phòng CaroDuo". Unit test đảm bảo không trùng title.

**AC4 — PASS.** `pnpm build` exit 0, `pnpm verify` exit 0 — **30 file, 619 test**, coverage `100/100/100/100`.

**Giới hạn môi trường:** Chưa verify bằng crawler Zalo/Facebook/Messenger thật (cần domain B2 + public URL). HTML `<meta>` đã đúng chuẩn OG/Twitter — crawler đọc `<head>` là đủ. Khi mua domain: set `NEXT_PUBLIC_SITE_URL` ⇒ mọi `og:image` tự đổi, không sửa code.

**Ranh giới giữ được:** D1 tĩnh — 1 ảnh cho mọi phòng, không sinh theo mã, không lộ trạng thái. D3 env-driven base URL. D5 mỗi page metadata riêng, `layout` chỉ fallback.

---

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `scripts/generate-og.mjs` | Mới | PNG generator thuần zlib + bitmap font 5×7 |
| `public/og-cover.png` | Mới | 1200×630, 6.558 bytes |
| `src/shared/og-meta.ts` | Mới | `OG_PAGES`, `ogMetadata`, `SITE_URL` |
| `src/app/layout.tsx` | Sửa | metadata fallback + viewport |
| `src/app/page.tsx` | Sửa | `ogMetadata('home')` |
| `src/app/join/page.tsx` | Sửa | `ogMetadata('join')` |
| `src/app/new-room/page.tsx` | Sửa | `ogMetadata('newRoom')` |
| `src/app/r/[code]/page.tsx` | Sửa | `ogMetadata('room')` — không DB |
| `src/app/board/page.tsx` | Sửa | `ogMetadata('board')` |
| `tests/unit/og-meta.test.ts` | Mới | 14 test — AC1, AC2, AC3 |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo. Chốt D1–D5: ảnh tĩnh 1 cho mọi phòng, PNG thuần zlib, metadataBase env fallback caroduo.com, mọi trang metadata riêng, generateMetadata không đụng DB. |
| 2026-11-28 | Triển khai xong. 4/4 AC PASS, 14 test mới (619 tổng), verify/build exit 0. Debug: TS union images cần Array.isArray guard; PowerShell Set-Content làm mojibake tiếng Việt ⇒ rewrite bằng tool write. HTTP xác nhận OGP 4 trang + ảnh PNG 6558 bytes. |
