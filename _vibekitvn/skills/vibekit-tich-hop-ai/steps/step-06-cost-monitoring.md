# Bước 6: Cost Monitoring – Log Token Usage + USD

## Mục Tiêu

Mỗi request log: token input, token output, USD ước tính, latency. Giúp user biết app sắp vượt budget hay không, dashboard 'tổng tiền tháng này'.

## Quy Tắc Thực Thi Bắt Buộc

- 💰 KHÔNG bỏ qua step này – nhiều startup đã sạt nghiệp vì để LLM cost không kiểm soát.
- 📊 Pricing config phải có ngày update + link doc.
- 🚨 Budget alert phải actionable – không chỉ log silently.

## Ranh Giới Ngữ Cảnh

- Bước này KHÔNG xử moderation – stage 8 lo.

## Trình Tự Hành Động

### 1. Token counter

Mọi response từ provider đều có usage object (input_tokens, output_tokens).
Wrap trong `lib/ai.ts` để mọi call đều ghi: timestamp, user_id, model, input_tokens, output_tokens, cost_usd, latency_ms.
Lưu vào DB (`ai_logs` table) hoặc file `logs/ai-usage.jsonl` nếu chưa có DB.

### 2. Cost calculation

File `lib/ai.pricing.ts` chứa price per 1M token theo model + provider.
Update khi giá thay đổi (link doc: vendor pricing page).
Function `estimateCost(model, in_tok, out_tok) → usd`.

### 3. Budget alert

Cron job hàng ngày sum cost_usd tháng hiện tại.
Nếu > 80% budget → email/Telegram alert.
Nếu > 100% → tắt endpoint (return 503 'Budget exceeded') hoặc switch sang model rẻ hơn.

### 4. Dashboard tóm tắt

Trang admin `/admin/ai-usage` show: tổng request hôm nay, tổng USD tháng, top 10 user tốn nhất.
Pattern đơn giản: query DB rồi render bảng. Không cần Grafana cho start.

## Tiêu Chí Hoàn Tất Bước

- [ ] Mỗi call LLM ghi đủ field vào log.
- [ ] File `lib/ai.pricing.ts` có giá đúng cho model đang dùng.
- [ ] Cron alert đã setup hoặc tay manual check ít nhất tuần 1 lần.

<!-- vbk-wm: 717a6f0475080977 · a592b331 -->
