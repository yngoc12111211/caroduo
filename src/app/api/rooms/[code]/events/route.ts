/**
 * GET /api/rooms/[code]/events — luồng sự kiện của phòng (Server-Sent Events).
 *
 * Thay cho việc màn hình kết quả poll `GET .../rematch` mỗi 2 giây (30
 * request/phút/tab). Một kết nối SSE giữ mở suốt thời gian chờ, phát sự kiện
 * khi có ván mới ⇒ gần như 0 request.
 *
 * ── Vì sao SSE, không phải WebSocket ──────────────────────────────────────
 * SSE đi qua HTTP thường (không cần Upgrade), nên Caddy/tunnel/proxy hiện có
 * chạy được ngay, không cần sửa Caddyfile. Đây là luồng một chiều
 * (server→client) đúng nhu cầu. Trình duyệt tự reconnect khi mất mạng.
 *
 * ── Không lộ dữ liệu ──────────────────────────────────────────────────────
 * Sự kiện chỉ chứa mã phòng và lý do — không UUID, không trạng thái bàn. Mã
 * phòng vốn đã công khai (nằm trong URL).
 */

import type { NextRequest } from 'next/server'

import { roomEvents } from '../../../../../server/room-events'
import { isValidCode } from '../../../../../shared/join-code'

export const dynamic = 'force-dynamic'

/** Nhịp heartbeat — giữ kết nối sống qua proxy/tunnel có idle timeout. */
const HEARTBEAT_MS = 25_000
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ code: string }> },
): Promise<Response> {
  const { code } = await context.params
  if (!isValidCode(code)) {
    return new Response('invalid_code', { status: 400 })
  }

  const encoder = new TextEncoder()
  let unsubscribe: (() => void) | null = null
  let heartbeat: ReturnType<typeof setInterval> | null = null

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false

      const send = (payload: string): void => {
        if (closed) return
        try {
          controller.enqueue(encoder.encode(payload))
        } catch {
          cleanup()
        }
      }

      const cleanup = (): void => {
        if (closed) return
        closed = true
        if (heartbeat !== null) clearInterval(heartbeat)
        heartbeat = null
        unsubscribe?.()
        unsubscribe = null
        try {
          controller.close()
        } catch {
          // Đã đóng rồi — không sao.
        }
      }

      // SSE mở đầu: `retry` báo trình duyệt chờ 3s trước khi nối lại.
      send('retry: 3000\n\n')
      send(': connected\n\n')

      unsubscribe = roomEvents.subscribe(code, (change) => {
        send(`event: room_changed\ndata: ${JSON.stringify(change)}\n\n`)
      })

      heartbeat = setInterval(() => send(': ping\n\n'), HEARTBEAT_MS)

      // Client đóng tab / chuyển trang ⇒ huỷ subscriber, tránh rò rỉ listener.
      request.signal.addEventListener('abort', cleanup, { once: true })
    },
    cancel() {
      unsubscribe?.()
      unsubscribe = null
      if (heartbeat !== null) clearInterval(heartbeat)
      heartbeat = null
    },
  })

  return new Response(stream, {
    status: 200,
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-store, no-transform',
      connection: 'keep-alive',
      // Tắt buffering của proxy (Caddy/nginx) để sự kiện tới ngay.
      'x-accel-buffering': 'no',
    },
  })
}
