# Bước 2: Chọn Provider

## Mục Tiêu

Trình bày bảng so sánh 4 provider dựa vào nhu cầu đã thu thập, đưa đề xuất rõ ràng, cho user xác nhận hoặc chọn khác.

## Quy Tắc Thực Thi Bắt Buộc

- 📊 Luôn show bảng so sánh, không chỉ recommend khô khan.
- 💡 Giải thích ngắn 1 câu cho mỗi đề xuất ('chọn vì X').
- 🛑 Không tự chốt – để user xác nhận.

## Ranh Giới Ngữ Cảnh

- Bước này KHÔNG cài SDK – chỉ chốt provider.

## Trình Tự Hành Động

### 1. Bảng so sánh động

AI render bảng dựa vào ai_use_case + requests_per_day + budget từ stage 1.
Cột: provider, free tier, cost/1M token, multimodal, JSON mode, streaming, max context.
Hàng: openai (gpt-4o-mini), anthropic (Haiku), gemini (Flash), openrouter.

### 2. Đề xuất theo nhu cầu

Budget rất nhỏ + free tier ưu tiên → **gemini** (15 RPM free).
Cần JSON mode + reliable + nhiều SDK example → **openai**.
Cần long-context (> 100k tokens) hoặc viết tự nhiên → **anthropic**.
Muốn switch provider linh hoạt + A/B test → **openrouter**.

### 3. Confirm

User chọn 1 trong 4 hoặc yêu cầu giải thích thêm.
Lưu `ai_provider` vào runtime state, set mode skill = provider đã chọn.

## Tiêu Chí Hoàn Tất Bước

- [ ] User chốt 1 provider rõ ràng.
- [ ] `ai_provider` được set, các stage sau dùng giá trị này để render code template.

<!-- vbk-wm: 717a6f0475080977 · 9e32c718 -->
