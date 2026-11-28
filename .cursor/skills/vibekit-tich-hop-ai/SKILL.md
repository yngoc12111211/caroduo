---
name: vibekit-tich-hop-ai
description: "Setup tích hợp LLM (OpenAI / Anthropic / Gemini / OpenRouter) vào app non-tech vibe coder trong < 60 phút. Bao gồm chọn provider theo nhu cầu + budget, cấu hình SDK + env, viết prompt template (system + user + structured output), tạo API endpoint với rate-limit + retry, theo dõi chi phí token, viết test với mock fixture, và hardening trước khi đưa lên production. Dùng khi user nói 'thêm AI vào app', 'tích hợp ChatGPT', 'gọi LLM từ backend' hoặc tương tự."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - tích hợp AI
  - tích hợp LLM
  - thêm ChatGPT
  - tích hợp Claude
  - gọi OpenAI
  - LLM API
  - AI chatbot
  - ai integration
source_inspiration: structural-only
---

# Tích Hợp AI / LLM API

## Tổng Quan

Skill này là 'người setup AI an toàn' cho non-tech vibe coder – KHÔNG bao giờ để API key lộ ra client bundle, KHÔNG cho phép endpoint LLM chạy không rate-limit, KHÔNG bỏ qua cost monitoring (vì LLM cost dễ nổ nếu spam). Mỗi quyết định provider, model, prompt template, rate-limit threshold đều có lý do nghiệp vụ rõ ràng từ stage discovery.

Stack-agnostic: hoạt động với bất kỳ project Node.js / Next.js / Express / Fastify nào đã có UI và DB. 4 provider được hỗ trợ chính thức (openai, anthropic, gemini, openrouter); các provider khác (Mistral, Ollama, Cohere) có thể adapt nhưng cần user tự research SDK.

Output cuối cùng là endpoint LLM production-ready với 4 lớp bảo vệ (rate-limit, cost monitor, content moderation, fallback provider) đã verify qua checklist 8 mục, sẵn sàng chuyển skill `vibekit-trien-khai-len-mang` để deploy lên public URL.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích thuật ngữ ngay lần đầu (token, prompt, system message, temperature, JSON mode). Mỗi quyết định giải thích 'tại sao chọn X' với ví dụ cụ thể. Đưa command sao chép-dán được cho từng bước. Cảnh báo rõ về cost mỗi lần thay đổi config có thể tăng tiền.

### Đi nhanh (cho người đã rành)

- Direct: provider chọn → SDK install → env → endpoint pattern → rate-limit + retry + moderation snippet. Không lặp lại context.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Giúp bạn thêm "trí thông minh AI" vào app: hỏi-đáp, sinh nội dung, tóm tắt, phân loại, extract data, hoặc làm chatbot. Skill chọn provider phù hợp theo nhu cầu, setup an toàn, có theo dõi chi phí + retry khi lỗi.

**Khi nào dùng:**

- Muốn user app chat được với AI hoặc nhận câu trả lời tự nhiên.
- Cần extract / classify / summarize văn bản tự động.
- Muốn sinh nội dung (mô tả sản phẩm, email template, alt text).
- Đã có UI + DB, giờ thêm phần AI để tăng giá trị app.

**Ví dụ đơn giản:**

**Bạn nói:** "Tôi muốn thêm chatbot tư vấn sản phẩm vào shop của tôi, chạy bằng GPT."

**Hệ thống sẽ làm:**

1. Hỏi 5 câu để hiểu use case (số request/ngày, budget, latency yêu cầu).
2. Chọn provider phù hợp (OpenAI / Claude / Gemini / OpenRouter) qua bảng so sánh.
3. Cài SDK + setup env + viết file `lib/ai.ts` với client đã wrapped.
4. Viết prompt template (system + user + structured output JSON nếu cần).
5. Tạo API endpoint `/api/chat` với rate-limit + error handling + retry.
6. Thêm cost tracking (token count + USD per request) vào logger.
7. Viết test với mock fixture để CI không gọi LLM thật.
8. Hardening content moderation + abuse rate-limit + fallback provider.

**Bạn nhận được:**

- File `lib/ai.ts` (client wrapper, ~50 dòng) sẵn dùng trong mọi route.
- API endpoint mẫu `/api/chat` hoặc `/api/extract` với rate-limit + retry.
- Prompt template trong `prompts/` (system + user + few-shot).
- Cost tracker logging token usage + USD per request.
- Test fixture mock không gọi LLM thật (CI an toàn).
- Production checklist 8 mục đã verify.

**Thuật ngữ quan trọng:**

- **token:** Đơn vị tính phí LLM. ~4 ký tự tiếng Anh = 1 token. Tiếng Việt ~2-3 ký tự = 1 token.
- **system message:** Prompt 'tính cách' AI – đặt vai trò, giọng văn, ràng buộc. Không thay đổi giữa các lần gọi.
- **user message:** Câu hỏi/yêu cầu cụ thể từ user, thay đổi mỗi request.
- **temperature:** 0 = deterministic (extract data). 0.7 = sáng tạo (chat). 1+ = ngẫu nhiên cao.
- **structured output / JSON mode:** Bắt LLM trả về JSON đúng schema, parse được an toàn không cần regex.
- **rate-limit:** Giới hạn số request/phút để tránh spam + tránh chi phí phát nổ.
- **streaming:** Trả từng token thay vì chờ trả lời hoàn chỉnh. UX tốt hơn cho chat dài.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ openai**: OpenAI GPT-4o / GPT-4o-mini. Chuẩn nhất, nhiều feature, có Vision + Audio.
   - SDK: `openai` npm package.
   - Env: OPENAI_API_KEY.
   - Default model: gpt-4o-mini (rẻ, đủ tốt cho 80% use case).
   - Cost: $0.15/1M input + $0.60/1M output (gpt-4o-mini, 2026-04 giá).
   - Khi nào upgrade gpt-4o: cần multimodal (image), reasoning phức tạp.
   - Định tuyến → `steps/step-01-discovery.md` với `{mode}=openai`

2. **Chế độ anthropic**: Claude 3.5 Sonnet / Haiku. Tốt nhất cho long-context + viết tự nhiên.
   - SDK: `@anthropic-ai/sdk` npm package.
   - Env: ANTHROPIC_API_KEY.
   - Default model: claude-3-5-haiku-latest (rẻ + nhanh).
   - Khi nào upgrade Sonnet: code generation, phân tích văn bản dài (200k context).
   - Cost: $0.80/1M input + $4/1M output (Haiku, 2026-04).
   - Định tuyến → `steps/step-01-discovery.md` với `{mode}=anthropic`

3. **Chế độ gemini**: Google Gemini 1.5 Flash / Pro. Free tier rộng, multimodal mạnh, 1M context.
   - SDK: `@google/generative-ai` npm package.
   - Env: GOOGLE_GENERATIVE_AI_API_KEY.
   - Default model: gemini-1.5-flash (free 15 RPM, 1M token/ngày).
   - Cost: $0/1M input đến 15 RPM, $0.075/1M sau (Flash, 2026-04).
   - Khi nào upgrade Pro: tasks cần reasoning sâu, code generation phức tạp.
   - Định tuyến → `steps/step-01-discovery.md` với `{mode}=gemini`

4. **Chế độ openrouter**: OpenRouter – proxy đa provider (OpenAI + Claude + Gemini + Llama + ...).
   - SDK: dùng `openai` npm package với base URL custom (OpenAI compatible).
   - Env: OPENROUTER_API_KEY.
   - Default model: openai/gpt-4o-mini (qua proxy).
   - Khi nào dùng: muốn switch provider không sửa code, A/B test, fallback.
   - Cost: cộng ~5% margin so với gọi trực tiếp.
   - Định tuyến → `steps/step-01-discovery.md` với `{mode}=openrouter`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{project_name}` Tên project, dùng trong log + comment file.
   - Dùng `{user_name}` Xưng hô khi guide user.
   - Dùng `{communication_language}` Ngôn ngữ thoại với user.
   - Dùng `{document_output_language}` Ngôn ngữ comment trong code + prompt template.
   - Dùng `{user_skill_level}` Điều chỉnh chi tiết phản hồi.
   - Dùng `{project_knowledge}` Đọc context dự án để hiểu use case (PRD, kiến trúc).
   - Dùng `{ai_provider}` Provider được chọn ở stage 2: openai | anthropic | gemini | openrouter.
   - Dùng `{ai_use_case}` Use case chính: chat | extract | classify | summarize | generate.
   - Dùng `{ai_budget_usd_month}` Ngân sách tối đa USD/tháng để tính rate-limit + alert.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Discovery** → `steps/step-01-discovery.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Discovery | Hỏi 5-7 câu để hiểu use case, tải lượng, budget, latency yêu cầu. | `steps/step-01-discovery.md` |
| 2 | Choose Provider | Đưa bảng so sánh 4 provider, đề xuất + chốt mode. | `steps/step-02-choose-provider.md` |
| 3 | Setup Project | Cài SDK, set env, viết `lib/ai.ts` client wrapper. | `steps/step-03-setup-project.md` |
| 4 | Prompt Template | Viết system + user template, structured output schema nếu cần. | `steps/step-04-prompt-template.md` |
| 5 | API Endpoint | Tạo endpoint với rate-limit + error handling + retry + streaming option. | `steps/step-05-api-endpoint.md` |
| 6 | Cost Monitoring | Log token usage + USD per request, alert khi sát budget. | `steps/step-06-cost-monitoring.md` |
| 7 | Testing | Mock fixture cho CI không gọi LLM thật. | `steps/step-07-testing.md` |
| 8 | Production Hardening | Moderation + abuse rate-limit + fallback provider + checklist 8 mục. | `steps/step-08-production-hardening.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{output_folder}/tich-hop-ai`.
- lib/ai.ts
- lib/ai.config.ts
- lib/ai.pricing.ts
- prompts/<use-case>.system.md
- prompts/<use-case>.user.md
- app/api/<use-case>/route.ts
- tests/fixtures/ai/*.json
- logs/ai-usage.jsonl
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **User chưa biết cần provider nào**: Quay lại stage 1, hỏi thêm về use case + budget. KHÔNG random chọn.
- **API key không hợp lệ ở stage 3**: STOP. Hướng dẫn user kiểm tra key đã copy đúng + chưa expire. KHÔNG retry.
- **Provider primary down ở production**: Trigger fallback provider (đã setup ở stage 8). Log incident.
- **Chi phí 1 request > $0.10 (cảnh báo bất thường)**: STOP. Review prompt + max_tokens. Có thể prompt rò context dẫn tới infinite loop.
- **Output JSON parse fail liên tục**: Review prompt template – có thể system message chưa đủ rõ về format. Consider thêm few-shot.
- **Rate-limit hit liên tục dù đã set**: Tăng tier hoặc switch sang openrouter để load-balance qua nhiều provider.
- **User muốn dùng provider ngoài 4 mode (vd local Ollama, Mistral)**: Cảnh báo skill chỉ tối ưu cho 4 mode. Có thể adapt nhưng phải tự research SDK.
- **Test mock fixture không khớp response thật**: Re-capture fixture. Note ngày capture vào file để biết khi nào outdated.

## Gợi ý chuyển tiếp

- `vibekit-trien-khai-len-mang`
- `vibekit-go-roi`
- `vibekit-danh-gia-ma-nguon`

## Liên Kết Skill (Mesh)

**Đọc vào (artifact cần có trước):**
- `architecture.md` (từ `vibekit-tao-kien-truc`)
- Nếu artifact bắt buộc chưa có: đề nghị chạy skill tạo ra nó TRƯỚC, không hỏi lại user dữ liệu đã có.

**Gợi ý dùng skill khác (cùng cụm):**
- `@vibekit-go-roi` — khi: Tích hợp lỗi, cần điều tra nguyên nhân
- **Cách làm (handoff minh bạch)**: KHÔNG tự chạy ngầm skill khác. Khi gặp tình huống trên, NÓI cho user biết và đề nghị họ gõ `@<tên-skill>` để mở skill đó, rồi quay lại tiếp tục. AI chỉ gợi ý, user là người kích hoạt.

<!-- vbk-wm: 717a6f0475080977 · a4af2c8b -->
