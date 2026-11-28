---
story_key: '7-3'
epic_key: 'E7'
title: 'Trang luật chơi SSR + SEO + bảng R1–R8 + so sánh 4 ruleset (F-17)'
status: review
created: '2026-11-29'
priority: 'P0'
sprint: 'S7'
depends_on: ['1-5', '7-1']
blocks: []
ac_verified: '4/5'
test_count: 26
---

# Story: Trang luật chơi (SEO)

**Status:** review

## Yêu cầu (F-17)

- AC1: Google crawl được — render server-side, có title + meta description + heading.
- AC2: bảng R1–R8 dễ hiểu + minh hoạ bằng hình (hàng mẫu quân).
- AC3: bảng so sánh luật VN vs quốc tế.
- AC4: Lighthouse SEO ≥ 95.

## Quyết định

### D1 — `src/shared/rule-sheet.ts`: dữ liệu thuần, test parity với engine

Trang luật là **hợp đồng công khai**. Nếu nó nói một đằng mà engine chạy một
nẻo thì sản phẩm mất uy tín đúng ở điểm khác biệt #1. Vì vậy nội dung nằm ở
dữ liệu thuần trong `shared/` (không phải JSX), và `tests/unit/rule-sheet.test.ts`
đối chiếu với `core/rules/rulesets.ts` + chạy engine thật trên pattern minh hoạ.

`shared/` KHÔNG import `core/` (I1/I2) ⇒ khai báo literal rồi ràng buộc bằng
test — cùng pattern `shared/room-options.ts` ↔ `rulesets-db-parity`.

### D2 — `/rules` SSR, không client component, không fetch

Trang tĩnh hoàn toàn (`export const metadata`). Không đọc cookie, không DB ⇒
crawl được, cache được, không cần `dynamic`. `generateStaticParams` không cần vì
chỉ một route.

### D3 — Minh hoạ bằng SVG/CSS thuần, không ảnh

Mỗi pattern (`_XXXXX_`, `OXXXXXO`, `_XXXXXX_`) render thành dải ô 7 cột bằng
`div`. Không dùng ảnh: crawler đọc được text, không tốn băng thông, không cần
asset pipeline, và hiển thị đúng ở mọi DPI.

### D4 — Structured data (JSON-LD) `FAQPage` + `WebPage`

Thêm `<script type="application/ld+json">` để Google hiểu đây là trang giải
thích luật. Chỉ dùng dữ liệu tĩnh từ `RULE_ROWS` — không phải nội dung do
người dùng tạo.

### D5 — SEO ngoài meta: canonical + `sitemap.ts` + `robots.ts`

- `alternates.canonical = '/rules'` — tránh trùng lặp nếu có query string.
- `src/app/sitemap.ts` liệt kê `/`, `/rules`, `/leaderboard`.
- `src/app/robots.ts` cho crawl, chặn `/api/`, `/metrics`, `/r/` (mã phòng là
  link riêng tư — KHÔNG được vào index).

## Acceptance Criteria

- AC1: `/rules` SSR — HTML trả về đã có `<h1>`, title, meta description, và
  toàn bộ nội dung R1–R8 (không cần JS). Có canonical + JSON-LD hợp lệ.
- AC2: 8 hàng R1–R8 render đủ; hàng nào có pattern thì render minh hoạ đúng số ô;
  `outcome` khớp bảng PRD §8.0.
- AC3: bảng so sánh 5 tình huống × 4 luật; nội dung khớp `RULESETS`.
- AC4: các yếu tố Lighthouse SEO (title, meta description, `lang`, canonical,
  heading hierarchy, link text có nghĩa, robots cho phép index) đều có mặt và
  test được bằng unit test trên metadata + HTML. **Số điểm Lighthouse thật cần
  Chrome — ENV1.**
- AC5: verify + build exit 0; `/rules` xuất hiện trong build output.

## Tasks

- [x] Task 1 — `shared/rule-sheet.ts` + test parity với engine (AC2/AC3).
- [x] Task 2 — `src/app/rules/page.tsx` SSR + JSON-LD + og-meta key (AC1/AC2).
- [x] Task 3 — `sitemap.ts` + `robots.ts` + test metadata (AC4) + verify.

## Dev Agent Record

**Ngày:** 2026-11-29

### Kết quả

- **AC1 — PASS.** `next build` cho `○ /rules` (prerender tĩnh). Smoke trên
  `next start`: `status 200`, `<title>Luật chơi caro Việt Nam — CaroDuo</title>`,
  `<h1>Luật caro Việt Nam</h1>`, meta description đầy đủ, canonical
  `/rules`, đúng một `<h1>` và 5 `<h2>`.
- **AC2 — PASS.** 8 hàng R1–R8 render; mỗi pattern minh hoạ đúng số ô
  (test đếm `border-radius:50%` = tổng độ dài pattern). Hàng không có pattern
  (R5/R7/R8) hiện `—`. Bảng có `<caption>` + `scope="col"/"row"`.
- **AC3 — PASS.** Bảng so sánh 5 tình huống × 4 luật; test đối chiếu **engine
  thật**: `OXXXXXO` → VN no-win, Standard/Free-style win; `_XXXXXX_` → VN win,
  Standard no-win, Free-style win.
- **AC4 — MỘT PHẦN.** Các yếu tố Lighthouse SEO đã kiểm bằng unit test trên
  HTML thật: title, description, canonical, `lang="vi"` (layout), heading
  hierarchy, link text có nghĩa, `robots` cho index. **Số điểm Lighthouse thật
  chưa đo — cần Chrome, ENV1.**
- **AC5 — PASS.** `pnpm verify`: **77 file / 1026 test**, coverage
  `100/100/100/100`. `pnpm build` exit 0; `/rules`, `/robots.txt`,
  `/sitemap.xml` đều prerender.

### Điểm quan trọng nhất: trang luật được TEST BẰNG ENGINE

`tests/unit/rule-sheet.test.ts` dựng bàn thật từ mỗi pattern minh hoạ rồi chạy
`detectOutcomeForSpec`. Nếu ai sửa `core/rules` mà quên trang luật (hoặc ngược
lại), test đỏ. Đây là cách duy nhất để "trang luật nói đúng" không phụ thuộc
vào việc có người đọc lại nó.

### Vấn đề hạ tầng phát hiện khi test

`vitest` biên dịch `.tsx` bằng esbuild classic runtime ⇒ `ReferenceError: React
is not defined` khi `renderToStaticMarkup`. Thêm `esbuild: { jsx: 'automatic' }`
vào `vitest.config.ts` để test được HTML thật của mọi trang (dùng lại cho các
story UI sau). Không ảnh hưởng build Next (Next tự cấu hình runtime).

### Quyết định SEO: chặn `/r/` ở cả robots và sitemap

Mã phòng là link riêng tư. Nếu Google index `/r/123456` thì ván của người chơi
khác xuất hiện trong kết quả tìm kiếm. `robots.ts` disallow `/r/` và `sitemap.ts`
không liệt kê route này — hai lớp độc lập, test khoá cả hai.

### Giới hạn

- Lighthouse SEO thật (≥95) chưa đo — cần Chrome headless + domain thật (B2).
- Chưa có `hreflang`: v1 chỉ tiếng Việt dù sản phẩm định launch quốc tế. Khi làm
  bản tiếng Anh (sau v1) phải thêm `alternates.languages`, nếu không Google sẽ
  chọn sai bản cho người dùng quốc tế.
- Trang luật hard-code tiếng Việt trong `shared/rule-sheet.ts`; i18n chưa có
  (ngoài scope story này).

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/shared/rule-sheet.ts` | Mới | RULE_ROWS + COMPARISON_ROWS + RULESET_SUMMARIES + parsePattern |
| `src/app/rules/page.tsx` | Mới | SSR, JSON-LD, minh hoạ CSS |
| `src/app/sitemap.ts` | Mới | `/`, `/rules`, `/leaderboard`, `/join` |
| `src/app/robots.ts` | Mới | chặn `/api/`, `/metrics`, `/r/` |
| `src/shared/og-meta.ts` | Sửa | key `rules` |
| `src/app/page.tsx` | Sửa | link `/rules` |
| `vitest.config.ts` | Sửa | `esbuild.jsx: 'automatic'` để test SSR |
| `tests/unit/rule-sheet.test.ts` | Mới | parity engine — 17 test |
| `tests/unit/rules-page.test.ts` | Mới | SSR HTML + SEO — 16 test |
| `tests/unit/seo-files.test.ts` | Mới | sitemap + robots — 7 test |
| `tests/unit/og-meta.test.ts` | Sửa | key `rules` |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-29 | Story tạo. Chốt D1–D5: rule sheet là dữ liệu thuần có test parity với engine, trang tĩnh SSR, minh hoạ CSS không ảnh, JSON-LD, sitemap/robots chặn link phòng riêng tư. |
| 2026-11-29 | Triển khai xong. 26 test mới (1026 tổng). Verify 77 file/1026 test, coverage 100/100/100/100, build exit 0 (`○ /rules`, `○ /robots.txt`, `○ /sitemap.xml`). Smoke `next start`: title/h1/description/canonical/R1–R8/so sánh/JSON-LD đều đúng. AC4 chỉ đạt phần test được — Lighthouse thật cần Chrome (ENV1). |
