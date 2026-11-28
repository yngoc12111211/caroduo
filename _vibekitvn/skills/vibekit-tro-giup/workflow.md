# Workflow: Trợ Giúp Vibekit

## Tổng Quan

Skill chạy inline — toàn bộ 5 giai đoạn xử lý trong cùng một lượt phản hồi, không tách ra file step riêng.

## 5 Giai Đoạn (Inline)

| # | Giai Đoạn | Mô Tả |
|---|-----------|-------|
| 1 | Load Catalog + Config | Đọc `skill-manifest.csv` + `core/config.yaml`, resolve output-location, communication_language, user_skill_level. |
| 2 | Detect State | Quét artifact trong output-location, fuzzy-match vs `outputs` pattern, xác định phase hiện tại. |
| 3 | Match Query | Phân loại: next-step request hay general question hay hybrid. |
| 4 | Recommend / Answer | Đề xuất skill theo phase + dependency, hoặc trả lời câu hỏi với context module docs. |
| 5 | Format Response | Format theo user_skill_level (beginner / intermediate / expert). In Inline Progress Markers trước output chính. |

## Điều Kiện Hoàn Tất

- Catalog + config nạp thành công.
- Phase hiện tại xác định rõ (hoặc hỏi user clarify nếu ambiguous).
- Recommendation cụ thể (skill name + menu code + args) hoặc câu trả lời có nguồn dẫn.
- Response format đúng skill_level.

## Quy Tắc Ưu Tiên

- Nếu user hỏi "tiếp theo làm gì", ưu tiên đề xuất 1 skill kế tiếp thay vì liệt kê dài.
- Nếu artifact thiếu, chỉ rõ file cần tạo trước và skill phù hợp để tạo.
- Nếu câu hỏi nằm ngoài catalog, trả lời ngắn rồi gợi ý skill gần nhất nếu có.

## Ranh Giới

- Không tự chạy skill khác khi user chỉ hỏi tư vấn.
- Không ghi file; skill này chỉ định hướng và trả lời inline.

<!-- vbk-wm: 717a6f0475080977 · bd7153d5 -->
