# Bước 3: Setup Project – Install SDK + Env + Client Wrapper

## Mục Tiêu

Cài SDK đúng provider, set env (.env.local + .env.example), viết file `lib/ai.ts` với client đã wrapped (export sẵn function `chat`, `complete`, `extract`).

## Quy Tắc Thực Thi Bắt Buộc

- 🔐 KEY luôn server-side. Nếu phát hiện env ở `next.config.js` exposing client → STOP cảnh báo.
- 📦 Pin version SDK chính xác (không dùng `^` cho production-critical).
- 🧪 Verify bằng 1 call test trước khi qua bước 4.

## Ranh Giới Ngữ Cảnh

- Bước này KHÔNG viết prompt template – chỉ wire SDK.
- Bước này KHÔNG tạo API endpoint – stage 5 mới làm.

## Trình Tự Hành Động

### 1. Install SDK

openai → `npm install openai`
anthropic → `npm install @anthropic-ai/sdk`
gemini → `npm install @google/generative-ai`
openrouter → `npm install openai` (cùng SDK với base URL khác)

### 2. Env setup

Thêm vào `.env.local`: `<PROVIDER>_API_KEY=<key user dán>`
Thêm vào `.env.example`: `<PROVIDER>_API_KEY=` (placeholder rỗng)
Cảnh báo: KHÔNG commit `.env.local`. KHÔNG dùng API key ở client-side bundle.
Nếu deploy Vercel/Railway/Render: nhắc user dán env trên dashboard luôn (link tới skill `vibekit-trien-khai-len-mang` step 4).

### 3. Client wrapper

Tạo `lib/ai.ts` export `aiClient` đã init.
Wrap thêm function helper: `chat(messages)`, `extract(text, schema)`, `summarize(text)`.
Mỗi function tự catch error → throw `AIError` với code: `rate_limit | invalid_key | timeout | other`.
Default model + temperature lấy từ `lib/ai.config.ts` để dễ tweak.

## Tiêu Chí Hoàn Tất Bước

- [ ] SDK đã `npm install` thành công.
- [ ] Env đã set ở `.env.local` + `.env.example`.
- [ ] File `lib/ai.ts` + `lib/ai.config.ts` tồn tại.
- [ ] User thử chạy `node -e "require('./lib/ai').chat([{role:'user',content:'hi'}])"` không lỗi.

<!-- vbk-wm: 717a6f0475080977 · dbee28f6 -->
