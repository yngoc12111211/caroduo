/**
 * Wrapper đo RED cho route handler — story 7-2 D2.
 *
 * ── Vì sao bọc handler thay vì middleware ────────────────────────────────
 * Next middleware chạy ở bundle/runtime riêng; state module (bộ đếm RAM) ở đó
 * KHÔNG chia sẻ với route handler đọc `/metrics` ⇒ số đo sẽ luôn 0. Bọc trực
 * tiếp handler bảo đảm cùng process, cùng module instance.
 *
 * ── Không bao giờ làm hỏng request ───────────────────────────────────────
 * Đo lường là phụ. Mọi lỗi khi ghi metric bị nuốt; handler ném lỗi thì vẫn
 * ném nguyên (đã ghi 500 trước khi ném để RED phản ánh đúng).
 */

import { recordRequest } from './metrics'

type Handler<Args extends unknown[]> = (...args: Args) => Response | Promise<Response>

export function withMetrics<Args extends unknown[]>(
  route: string,
  handler: Handler<Args>,
): (...args: Args) => Promise<Response> {
  return async (...args: Args): Promise<Response> => {
    const startedAt = Date.now()
    try {
      const response = await handler(...args)
      safeRecord(route, response.status, startedAt)
      return response
    } catch (err) {
      safeRecord(route, 500, startedAt)
      throw err
    }
  }
}

function safeRecord(route: string, status: number, startedAt: number): void {
  try {
    recordRequest({
      route,
      status,
      durationMs: Date.now() - startedAt,
      atMs: Date.now(),
    })
  } catch {
    // Metrics hỏng không được làm hỏng request của người chơi.
  }
}
