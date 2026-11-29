# NFR-C1/C4 + F-13 AC5 — Trang quyền riêng tư & nút xoá dữ liệu (2026-11-30)

## Khoảng trống phát hiện

PRD yêu cầu **NFR-C1** (trang riêng giải thích dữ liệu thu thập, không bán)
và **NFR-C4** (thông báo rõ cookie essential), architecture đã lên kế hoạch
`src/app/privacy/page.tsx` — nhưng code chưa có. Ngoài ra endpoint
`POST /api/session/delete` đã tồn từ F-13 nhưng **không có nút UI nào gọi**,
nên người dùng thực không dùng được quyền xoá dữ liệu (F-13 AC5 / NFR-S6).

## Implement

| Thành phần | File |
|---|---|
| Trang `/privacy`, SSR tĩnh, metadata riêng, canonical, không cookie/DB | `src/app/privacy/page.tsx` |
| Entry OG `privacy` | `src/shared/og-meta.ts` |
| `/privacy` trong sitemap | `src/app/sitemap.ts` |
| Nút "Xóa dữ liệu của tôi" (confirm → POST → xoá cookie → reload) | `src/client/session/DeleteDataButton.tsx` |
| Link quyền riêng tư + nút xoá trên trang chủ | `src/app/page.tsx` |
| E2E pages mở rộng | `scripts/e2e-pages.mjs` |

Nội dung trang mô tả **đúng code hiện tại**: cookie `caroduo_pid` (UUID v4 +
HMAC, httpOnly, SameSite=Lax, secure trên HTTPS, 1 năm), dữ liệu ván/đ bài ngày/
cờ review (F-20), tên hiển thị tuỳ chọn, ads có thưởng tối đa 3 lượt/ngày,
TFAT=2 cho người < 18, không bán dữ liệu, anonymize < 24h nhưng giữ lịch sử
của đối thủ. Không lộ UUID ra HTML công khai.

## Kiểm chứng

- `pnpm verify`: 96 file / **1226 test pass**, coverage 100% (cập nhật
  `og-meta.test.ts`, `seo-files.test.ts`).
- Rebuild app + restart: route `/privacy` prerendered (○ static).
- E2E pages qua Caddy HTTPS: **30/30**, gồm link privacy, nút xoá dữ liệu,
  nội dung cookie/ad/minor/không bán dữ liệu, không lộ UUID.

## Ghi chú

Đây là bổ sung tài liệu/compliance, không phát sinh migration hay cấu hình mới.
Production vẫn cần domain thật + HTTPS Let's Encrypt (B2) để các cam kết
"secure cookie" và OG crawler có hiệu lực ngoài local.
