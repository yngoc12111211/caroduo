# Bước 8: Production Hardening – Moderation + Abuse + Fallback

## Mục Tiêu

Trước khi mở public, thêm 4 lớp bảo vệ: content moderation, abuse rate-limit (per-user strict hơn), fallback provider khi primary down, và checklist 8 mục verify.

## Quy Tắc Thực Thi Bắt Buộc

- 🛡️ Moderation KHÔNG optional cho app public.
- 🚪 Fallback provider phải test thực tế (kill primary giả lập).
- ✅ Mọi mục checklist phải tick được mới qua – không 'sẽ làm sau'.

## Ranh Giới Ngữ Cảnh

- Bước này CHỐT skill – sau đây user có thể deploy hoặc gọi `vibekit-trien-khai-len-mang`.

## Trình Tự Hành Động

### 1. Content moderation

openai → `moderations` endpoint free, chạy trước khi gọi chat.
anthropic/gemini → tự built-in safety filter; có thể thêm custom keyword block.
Block input có chứa: PII (số CMND/thẻ), hate speech, child harm, medical/legal advice nếu app không phải chuyên ngành.

### 2. Abuse rate-limit

Per-user (đã login): 100 req/ngày free, 1000 req/ngày paid.
Per-IP (anonymous): 10 req/giờ.
Detect pattern abuse: > 50 req trong 5 phút từ 1 user → temp ban 1 giờ.

### 3. Fallback provider

Nếu primary fail 3 lần liên tiếp → switch sang provider 2 (đã setup sẵn trong `lib/ai.ts`).
Log incident để review.
Auto-recovery sau 10 phút thử lại primary.

### 4. Checklist 8 mục

[ ] Env API key: server-side only, đã verify bằng grep client bundle.
[ ] Rate-limit: per-IP + per-user enforced.
[ ] Cost monitor: log token + USD mỗi request.
[ ] Budget alert: setup email/Telegram khi sát limit.
[ ] Moderation: block PII + content harm trước khi gọi LLM.
[ ] Retry: timeout/rate_limit → exponential backoff 3 lần.
[ ] Fallback: provider 2 sẵn sàng switch tự động.
[ ] Test: mock fixture pass trong CI, live smoke test cron riêng.

## Tiêu Chí Hoàn Tất Bước

- [ ] 4 lớp hardening đều enforced (test bằng adversarial input).
- [ ] Checklist 8 mục verify pass.
- [ ] User confirm sẵn sàng deploy.

<!-- vbk-wm: 717a6f0475080977 · 89f61dc4 -->
