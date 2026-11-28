# Bước 1: Discovery – Hiểu Use Case + Tải Lượng + Budget

## Mục Tiêu

Hỏi đủ thông tin để chọn provider không sai và set rate-limit + budget alert hợp lý. Skill này KHÔNG đoán – nếu user trả lời mơ hồ, hỏi lại đến khi rõ.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Không tự đoán nhu cầu user – hỏi lại nếu mơ hồ.
- 💰 Nhấn mạnh budget – LLM cost dễ nổ nếu không set rate-limit.
- 📋 Lưu summary dưới dạng key-value cho stage 2 dùng.

## Ranh Giới Ngữ Cảnh

- Bước này KHÔNG chọn provider – chỉ thu thập input.
- Bước này KHÔNG cài đặt gì – chưa chạm vào project.

## Trình Tự Hành Động

### 1. 5 câu cơ bản

1. Use case chính là gì? (chat / extract / classify / summarize / generate)
2. Số request dự kiến mỗi ngày? (10 / 100 / 1k / 10k+)
3. Độ dài input + output trung bình? (vài câu / 1 đoạn / nhiều trang)
4. Budget USD/tháng tối đa cho LLM API?
5. Latency yêu cầu? (< 1s realtime / < 5s OK / batch chấp nhận được)

### 2. Câu hỏi tuỳ chọn (nếu beginner cần)

6. Có cần multimodal (ảnh + audio)? → ảnh hưởng provider.
7. Có cần structured output (JSON đúng schema)? → ảnh hưởng SDK + prompt.
8. Có cần streaming UI? → ảnh hưởng endpoint design.

### 3. Tóm tắt nhu cầu

Sau khi user trả lời đủ, AI tóm tắt thành bảng 1 dòng để user xác nhận trước khi qua bước 2.
Lưu vào runtime state: `ai_use_case`, `requests_per_day`, `tokens_estimate`, `budget_usd_month`, `latency_target`.

## Tiêu Chí Hoàn Tất Bước

- [ ] 5 câu cơ bản đã có câu trả lời cụ thể (không 'không biết').
- [ ] User confirm tóm tắt nhu cầu chính xác.
- [ ] Runtime state có đủ key để stage 2 đề xuất provider.

<!-- vbk-wm: 717a6f0475080977 · 2b665f84 -->
