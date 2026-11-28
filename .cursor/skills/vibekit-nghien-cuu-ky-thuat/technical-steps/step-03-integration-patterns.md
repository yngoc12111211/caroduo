# Bước 3: Integration Patterns

## Mục Tiêu

So sánh các integration pattern khả dĩ (transport, protocol, message contract, sync vs async). Mục tiêu: chọn được cách 2+ thành phần giao tiếp phù hợp NFR.

## Trình Tự Hành Động

### 1. Liệt kê integration option

REST/JSON over HTTP, GraphQL, gRPC, WebSocket, SSE, MQTT, AMQP, Kafka, Redis Streams, …
Chọn 4-6 option có khả năng cao phù hợp.

### 2. Bảng so sánh

Cột: option, transport, sync/async, message contract, throughput, latency, ops complexity, mature tooling.
Trình bày dưới dạng markdown table.

### 3. Khi dùng / khi tránh

Mỗi option có 'when to use' (1-3 ý) + 'when to avoid' (1-3 ý).
Đặc biệt nhấn mạnh edge case dễ bị sai (vd WebSocket khó load-balance, gRPC khó debug bằng curl, GraphQL N+1 trap).

### 4. Đề xuất sơ bộ

Đánh dấu 1-2 option phù hợp NFR đã xác định ở Bước 1.
Note rõ trade-off chấp nhận.

### 5. Cập nhật artifact section 2

Điền vào `## 2. Integration Patterns`.

## Cập Nhật Frontmatter Artifact

- `stepsCompleted: [1, 2, 3]`
- `integration_candidates: [<list 4-6 option>]`
- `integration_recommended: '<option>'`

## Tiêu Chí Hoàn Tất Bước

- [ ] Có ≥ 4 integration option trong bảng so sánh.
- [ ] Mỗi option có 'when to use / avoid'.
- [ ] Đề xuất 1-2 option khớp NFR.

<!-- vbk-wm: 717a6f0475080977 · 513c8211 -->
