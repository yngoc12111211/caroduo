# Bước 4: Architectural Patterns

## Mục Tiêu

Đánh giá architectural pattern (monolith, microservice, modular monolith, serverless, event-driven, CQRS) cho bài toán. Mục tiêu: kiến trúc tổng thể.

## Trình Tự Hành Động

### 1. Liệt kê 3-5 architectural option

Chọn các pattern khả dĩ dựa trên scale + team size + ops capability.
Loại bỏ sớm pattern rõ ràng không phù hợp (vd microservice với team 2 người).

### 2. Bảng so sánh

Cột: pattern, độ phức tạp ops, dev velocity ban đầu vs lâu dài, scaling model, fault isolation, data consistency, cost.
Cho điểm 1-5 cho mỗi tiêu chí dựa trên context.

### 3. Scalability & failure mode

Mỗi option phân tích: scale unit (vertical/horizontal), bottleneck dự kiến.
Failure mode: cái gì hỏng dẫn đến cái gì hỏng theo (cascading failure).

### 4. Migration path

Nếu đi từ option đơn giản (monolith) lên phức tạp (microservice), migration story ra sao?
Có thể bắt đầu modular monolith và split sau không?

### 5. Đề xuất kiến trúc

Chọn 1 architectural option chính + lý do chính.
Nêu trade-off chấp nhận.

### 6. Cập nhật artifact section 3

Điền vào `## 3. Architectural Patterns`.

## Cập Nhật Frontmatter Artifact

- `stepsCompleted: [1, 2, 3, 4]`
- `architectural_candidates: [<list 3-5 pattern>]`
- `architectural_recommended: '<pattern>'`

## Tiêu Chí Hoàn Tất Bước

- [ ] Có 3-5 pattern trong bảng so sánh kèm điểm.
- [ ] Đã phân tích scale unit + failure mode.
- [ ] Đề xuất 1 pattern chính với lý do.

<!-- vbk-wm: 717a6f0475080977 · bd2900fe -->
