# Bước 5: API Endpoint với Rate-Limit + Retry + Streaming

## Mục Tiêu

Tạo endpoint backend gọi LLM an toàn. Có rate-limit per-IP/per-user, có retry với exponential backoff, có option streaming nếu use case là chat.

## Quy Tắc Thực Thi Bắt Buộc

- 🚦 Rate-limit BẮT BUỘC – không bao giờ deploy endpoint LLM không có rate-limit.
- 🔁 Retry chỉ áp cho timeout / rate_limit – KHÔNG retry với invalid_key (cảnh báo cấu hình).
- 📣 Mọi error log đầy đủ (không chỉ message) để debug được.

## Ranh Giới Ngữ Cảnh

- Bước này KHÔNG track cost – stage 6 sẽ làm.
- Bước này KHÔNG hardening (moderation) – stage 8 sẽ làm.

## Trình Tự Hành Động

### 1. Endpoint pattern (Next.js App Router)

Tạo `app/api/<use-case>/route.ts` (POST).
Validate input bằng zod schema.
Rate-limit bằng `@upstash/ratelimit` + Redis (5-10 req/phút/IP cho free tier).
Gọi `aiClient.<function>` từ `lib/ai.ts`.
Catch `AIError` → trả status code phù hợp (429 rate, 500 invalid_key, 503 timeout).

### 2. Retry với exponential backoff

Retry 3 lần khi gặp `timeout` hoặc `rate_limit` từ provider.
Backoff: 1s → 2s → 4s.
Sau 3 lần fail → throw 503 + log full error.

### 3. Streaming (use case chat)

Trả `Response` với `body: stream` thay vì JSON tĩnh.
openai/anthropic/gemini đều có SDK helper streaming → tận dụng.
Client side dùng `useChat` từ `ai` package (Vercel AI SDK) để render.

### 4. Auth check

Nếu app có auth, require `userId` từ session trước khi gọi LLM.
Anonymous endpoint → rate-limit chặt hơn (5 req/phút/IP).

## Tiêu Chí Hoàn Tất Bước

- [ ] Endpoint trả 200 với input hợp lệ.
- [ ] Endpoint trả 400 với input invalid (zod fail).
- [ ] Endpoint trả 429 khi vượt rate-limit (test bằng vòng lặp).
- [ ] Retry hoạt động (test bằng mock provider trả timeout 1 lần).

<!-- vbk-wm: 717a6f0475080977 · effbd93a -->
