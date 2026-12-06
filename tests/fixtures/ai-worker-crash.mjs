/**
 * Worker giả CHẾT theo YÊU CẦU — dùng để khoá lỗi "worker chết thì lane chết
 * vĩnh viễn" (không chỉ một promise treo).
 *
 * Quy ước: request có `depth === 1` ⇒ `process.exit(1)`. Request khác ⇒ trả
 * nước đi bình thường. Nhờ vậy test điều khiển được lần nào thì worker chết,
 * không phụ thuộc thứ tự message hay việc process có bị respawn hay không.
 *
 * Vì sao cần fixture này (không dùng `compute` inject): lỗi cần khoá nằm ở
 * `makeWorkerCompute` — chỗ tạo `new Worker(...)`. Đường `compute` inject bỏ
 * qua toàn bộ phần đó nên không thể phát hiện lỗi.
 */
import { parentPort } from 'node:worker_threads'

parentPort?.on('message', (request) => {
  if (request?.depth === 1) {
    process.exit(1)
  }
  parentPort?.postMessage({
    id: request.id,
    move: { row: 7, col: 7 },
    nodes: 1,
  })
})
