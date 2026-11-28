# Bước 8: Setup Analytics Tối Thiểu

## Mục Tiêu

Bật analytics free để đo traffic thật ngay từ ngày deploy đầu tiên. Đề xuất giải pháp privacy-friendly (không cần consent banner GDPR phức tạp). Cuối stage, tổng kết deploy + đề xuất next step.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG cài analytics yêu cầu cookie consent mà không hỏi user.
- 🛑 Không tự đăng ký account ở dịch vụ thứ 3 mà chưa được user phép.
- 📂 Ưu tiên giải pháp built-in (Vercel Analytics, Cloudflare Web Analytics) trước khi đề xuất third-party.

## Trình Tự Hành Động

### 1. Đề xuất analytics theo platform

Vercel: bật Vercel Analytics (free tier 2.5k events/tháng, no cookie). Dashboard project → Analytics → Enable.
Cloudflare Pages: bật Cloudflare Web Analytics (free unlimited, no cookie). Dashboard → Web Analytics → Add a site.
Railway/Render: gợi ý Plausible.io (paid €9/m self-hosted free) hoặc Umami (self-hosted free).
Backup option (universal, free): Google Analytics 4 – nhưng cần cookie consent + setup phức tạp hơn.

### 2. Hướng dẫn cài Vercel Analytics (mode vercel)

Cài: `npm i @vercel/analytics`.
Trong layout root: `import { Analytics } from '@vercel/analytics/react'` rồi `<Analytics />`.
Commit + push → tự deploy lại.
Verify: vào Vercel dashboard → Analytics → đợi 2-3 phút có data.

### 3. Hướng dẫn cài Cloudflare Web Analytics (mode cloudflare-pages)

Dashboard → Web Analytics → Add a site → enter domain.
Lấy snippet `<script defer ...>` Cloudflare cấp.
Paste vào `<head>` của HTML root (vd `app/layout.tsx` cho Next.js, `src/app.html` cho SvelteKit).
Commit + push → tự deploy lại.

### 4. Tổng kết deploy

Show user tóm tắt: URL public, domain custom (nếu có), env vars đã khai, analytics đã bật.
File `deploy-log.md` đầy đủ ở `{output_folder}/deploy-log/<project>-<env>.md`.
Đề xuất commit milestone: `git tag deploy-v1` + `git push --tags`.

### 5. Đề xuất next step

Nếu chưa có database → gọi `vibekit-tich-hop-database`.
Nếu chưa có auth → gọi `vibekit-tich-hop-auth`.
Nếu sau deploy có lỗi → gọi `vibekit-go-roi`.
Nếu muốn share / launch → gợi ý Product Hunt, Reddit, Telegram VN, Facebook group cho non-tech founder VN.

## Cập Nhật Frontmatter Artifact

- Hoàn tất `deploy-log`: Analytics provider, snippet/SDK installed, dashboard URL.

## Tiêu Chí Hoàn Tất Bước

- [ ] Analytics đã bật + verify thấy 1 page view test.
- [ ] File deploy-log đã đầy đủ tất cả section.
- [ ] User đã được tóm tắt + hướng dẫn next step.

<!-- vbk-wm: 717a6f0475080977 · ea491324 -->
