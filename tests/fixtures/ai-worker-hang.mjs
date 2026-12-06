/**
 * Worker giả TREO — nhận message rồi không bao giờ trả lời.
 *
 * Dùng để mô phỏng một task AI dài (bàn 19, depth sâu) đang chiếm worker khi
 * `pool.close()` được gọi. Lỗi cần khoá: `close()` phải reject task ĐANG CHẠY
 * bằng `AiPoolClosedError` (shutdown bình thường), không phải để nó nhận lỗi
 * "worker đã thoát (code 1)" do `terminate()` bắn ra, và cũng không để nó treo.
 */
import { parentPort } from 'node:worker_threads'

parentPort?.on('message', () => {
  // Cố ý không trả lời và không thoát — giữ worker sống.
})
