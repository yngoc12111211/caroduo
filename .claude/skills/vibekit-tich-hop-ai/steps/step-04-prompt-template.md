# Bước 4: Prompt Template – System + User + Structured Output

## Mục Tiêu

Viết prompt rõ ràng + version-control được. Tách system message (ổn định) khỏi user message (động). Nếu cần structured output, định nghĩa schema + JSON mode.

## Quy Tắc Thực Thi Bắt Buộc

- 📝 KHÔNG hard-code prompt trong file business logic.
- 🎯 System message phải rõ ràng về format output – không 'có thể trả lời tự do'.
- 🧪 Test với edge case input rỗng, input dài, input có ký tự đặc biệt.

## Ranh Giới Ngữ Cảnh

- Bước này KHÔNG implement endpoint – chỉ chuẩn bị prompt + test isolated.

## Trình Tự Hành Động

### 1. Tách system vs user

System message: vai trò + ràng buộc + format output. Lưu file `prompts/<use-case>.system.md`.
User template: placeholder `{{input}}` cho data động. Lưu file `prompts/<use-case>.user.md`.
Lý do tách: dễ A/B test, dễ review, không hard-code prompt trong code business.

### 2. Few-shot example (nếu cần)

Use case extract / classify nên có 2-3 ví dụ trong system message.
Mỗi ví dụ: input cụ thể → output đúng format.
Lưu `prompts/<use-case>.examples.json`.

### 3. Structured output

Use case extract / classify nên dùng JSON mode.
openai → `response_format: { type: 'json_schema', json_schema: { ... } }`.
anthropic → prompt 'output JSON only' + parse + retry nếu không parse được.
gemini → `responseSchema` trong generationConfig.
Định nghĩa schema bằng zod hoặc TypeScript interface, generate JSON Schema từ đó.

### 4. Test prompt

Chạy 5 ví dụ thực tế qua CLI script `scripts/test-prompt.ts`.
Đếm token input/output. Note cost ước tính cho 1k request/ngày.
Iterate prompt cho đến khi 5/5 ví dụ output đúng.

## Tiêu Chí Hoàn Tất Bước

- [ ] File system + user template tồn tại trong `prompts/`.
- [ ] Schema (nếu structured) đã define qua zod/TS.
- [ ] 5 ví dụ thực tế đã pass.
- [ ] Cost ước tính được note trong comment file prompt.

<!-- vbk-wm: 717a6f0475080977 · 6929bef6 -->
