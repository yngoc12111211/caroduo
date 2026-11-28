# Bước 2: Phân Tích Phong Cách

## Mục Tiêu

Phân tích style + tone + voice của tác giả để bảo toàn.

## Quy Tắc Thực Thi Bắt Buộc

- ❓ Nếu user yêu cầu vượt phạm vi step, đề xuất skill phù hợp thay vì tự xử lý.
- 🛑 Tuân thủ phạm vi step – không tự lan sang phần việc của step khác.
- 🗒️ Output trung gian được ghi vào runtime state để các step sau dùng, không in ra hết.

## Ranh Giới Ngữ Cảnh

- Step này có ranh giới rõ ràng – không lan sang phần việc của step trước/sau.
- Mọi runtime state cập nhật phải được ghi lại để step kế dùng được.

## Trình Tự Hành Động

### 1. Phân tích

Style: formal / informal / technical / conversational.
Tone: authoritative / friendly / neutral.
Voice patterns: rhetoric, signature phrases, intentional choices.

### 2. Hiệu chỉnh approach theo reader_type

**llm:** ưu tiên tham chiếu rõ + thuật ngữ nhất quán + structure rõ + không mơ hồ.
**humans:** ưu tiên rõ ràng + mạch lạc + dễ đọc + tiến trình tự nhiên.

## Tiêu Chí Hoàn Tất Bước

- [ ] Style + tone + voice ghi nhận.
- [ ] Output trung gian đã được ghi vào runtime state.
- [ ] Step kế tiếp có đủ dữ liệu để bắt đầu mà không cần hỏi lại.

<!-- vbk-wm: 717a6f0475080977 · 0489220d -->
