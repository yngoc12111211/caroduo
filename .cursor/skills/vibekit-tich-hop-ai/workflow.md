# Workflow: Tích Hợp AI / LLM API

## Mục Tiêu Workflow

Đưa non-tech vibe coder từ trạng thái "muốn thêm AI" về "endpoint LLM production-ready có rate-limit + cost monitor + moderation + fallback", trong < 60 phút, với 4 provider option theo nhu cầu app.

## Biến Vận Hành

- `{project_name}`
- `{user_name}`
- `{communication_language}`
- `{document_output_language}`
- `{user_skill_level}`
- `{project_knowledge}`
- `{ai_provider}`
- `{ai_use_case}`
- `{ai_budget_usd_month}`

## Cầu Nối Theo Chế Độ

- Chế độ `openai` → Default cho 80% use case. JSON mode + Vision ổn định.
- Chế độ `anthropic` → Long-context + viết tự nhiên + code generation.
- Chế độ `gemini` → Free tier rộng + 1M context + multimodal mạnh.
- Chế độ `openrouter` → Switch provider linh hoạt + A/B test + fallback.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Discovery

**Mục đích:** Hiểu use case + tải lượng + budget.

**Tệp liên quan:**
- `steps/step-01-discovery.md`

**Điều kiện thoát:** 5 câu cơ bản trả lời rõ + tóm tắt confirmed.

### Giai đoạn 2: Choose Provider

**Mục đích:** Chốt 1 trong 4 provider qua bảng so sánh.

**Tệp liên quan:**
- `steps/step-02-choose-provider.md`

**Điều kiện thoát:** ai_provider được set.

### Giai đoạn 3: Setup Project

**Mục đích:** SDK + env + lib/ai.ts client wrapper.

**Tệp liên quan:**
- `steps/step-03-setup-project.md`

**Điều kiện thoát:** 1 call test hello-world thành công.

### Giai đoạn 4: Prompt Template

**Mục đích:** System + user + structured output schema.

**Tệp liên quan:**
- `steps/step-04-prompt-template.md`

**Điều kiện thoát:** 5 ví dụ thực tế pass.

### Giai đoạn 5: API Endpoint

**Mục đích:** Rate-limit + retry + (optional) streaming.

**Tệp liên quan:**
- `steps/step-05-api-endpoint.md`

**Điều kiện thoát:** Endpoint trả 200/400/429 đúng case.

### Giai đoạn 6: Cost Monitoring

**Mục đích:** Log token + USD per request + budget alert.

**Tệp liên quan:**
- `steps/step-06-cost-monitoring.md`

**Điều kiện thoát:** Mỗi call LLM đã ghi log đủ field.

### Giai đoạn 7: Testing

**Mục đích:** Mock fixture cho CI.

**Tệp liên quan:**
- `steps/step-07-testing.md`

**Điều kiện thoát:** 5 test case bắt buộc pass + CI xanh.

### Giai đoạn 8: Production Hardening

**Mục đích:** Moderation + abuse + fallback + checklist.

**Tệp liên quan:**
- `steps/step-08-production-hardening.md`

**Điều kiện thoát:** Checklist 8 mục verify pass.

## Đầu Ra Workflow

- Endpoint LLM production-ready tại `/api/<use-case>` với rate-limit + retry + moderation.
- Client wrapper `lib/ai.ts` reuse được trong toàn app.
- Cost monitoring + budget alert active.
- Test mock fixture pass trong CI.
- Checklist 8 mục đã verify.

<!-- vbk-wm: 717a6f0475080977 · 28c9120d -->
