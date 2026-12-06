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
 *
 * ── Trần kết nối ──────────────────────────────────────────────────────────
 * Mỗi stream là MỘT request rồi giữ mở ⇒ rate limit 100 request/phút không
 * chặn được. Đo 2026-12-02: một cookie mở 98 stream cùng lúc. Vì vậy giữ suất
 * qua `roomEvents.acquireSlot` (3/người, 500 tổng); vượt ⇒ 429 kèm
 * `Retry-After` để client lùi về poll chậm thay vì retry dồn dập.
 */

import type { NextRequest } from 'next/server'

import { roomEvents, STREAM_MAX_LIFETIME_MS } from '../../../../../server/room-events'
import { getDb } from '../../../../../server/db/pool'
import { currentRoomIdForCode } from '../../../../../server/repo/room-lookup'
import { PLAYER_HEADER } from '../../../../../server/session'
import { isValidCode } from '../../../../../shared/join-code'

export const dynamic = 'force-dynamic'

/** Nhịp heartbeat — giữ kết nối sống qua proxy/tunnel có idle timeout. */
const HEARTBEAT_MS = 25_000

/** Client lùi 60s rồi thử lại khi bị từ chối vì hết suất. */
const RETRY_AFTER_SECONDS = 60

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ code: string }> },
): Promise<Response> {
  const { code } = await context.params
  if (!isValidCode(code)) {
    return new Response('invalid_code', { status: 400 })
  }

  // Middleware đã verify cookie và gắn header — route KHÔNG tự parse cookie.
  const playerId = request.headers.get(PLAYER_HEADER)
  if (playerId === null) {
    return new Response('missing_player_id', { status: 401 })
  }

  const slot = roomEvents.acquireSlot(playerId)
  if (slot === null) {
    return new Response('too_many_streams', {
      status: 429,
      headers: {
        'retry-after': String(RETRY_AFTER_SECONDS),
        'cache-control': 'no-store',
        'content-type': 'text/plain; charset=utf-8',
      },
    })
  }

  /**
   * Chốt phòng THẬT của stream tại thời điểm mở, để lọc sự kiện theo `roomId`.
   * `null` (mã chưa từng tồn tại / chỉ có phòng đã xoá) ⇒ stream vẫn mở để
   * client giữ nguyên cơ chế watchdog, nhưng không chuyển tiếp sự kiện nào.
   *
   * ── Vì sao phải trả suất khi tra hỏng (sửa 2026-12-06) ────────────────────
   * Suất được giữ TRƯỚC lời gọi này (để không cho spam DB bằng cách mở stream
   * rồi bỏ). Nhưng nếu lời gọi này ném (DB chập chờn, pool cạn, timeout), không
   * ai trả suất — vòng đời stream chưa hề bắt đầu nên `cancel`/`abort` không
   * bao giờ chạy. Ba lần DB chớp là người chơi đó vĩnh viễn nhận 429 ở màn
   * hình kết quả (hỏng im lặng, chỉ đúng người đó thấy, chỉ hết khi restart app).
   *
   * Phải `release()` trước khi ném tiếp để route trả 500 như mọi lỗi DB khác.
   */
  let streamRoomId: string | null
  try {
    streamRoomId = await currentRoomIdForCode(getDb(), code)
  } catch (err) {
    slot.release()
    throw err
  }

  const encoder = new TextEncoder()
  let unsubscribe: (() => void) | null = null
  let heartbeat: ReturnType<typeof setInterval> | null = null
  let lifetime: ReturnType<typeof setTimeout> | null = null
  // `cancel` và `abort` có thể cùng bắn ⇒ phải bảo đảm trả suất đúng 1 lần.
  let slotReleased = false
  const releaseSlot = (): void => {
    if (slotReleased) return
    slotReleased = true
    slot.release()
  }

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
        if (lifetime !== null) clearTimeout(lifetime)
        lifetime = null
        unsubscribe?.()
        unsubscribe = null
        releaseSlot()
        try {
          controller.close()
        } catch {
          // Đã đóng rồi — không sao.
        }
      }

      // SSE mở đầu: `retry` báo trình duyệt chờ 3s trước khi nối lại.
      send('retry: 3000\n\n')
      // `event: ready` là SỰ KIỆN THẬT (dispatch tới JS), khác comment `: ...`.
      // Client dùng nó để phân biệt "proxy đệm cả response" với "đang chạy":
      // đo 2026-12-02 qua Quick Tunnel, header 200 về ngay nhưng KHÔNG có byte
      // body nào trong 40s ⇒ cần một frame thật để chứng minh đường ống thông.
      send('event: ready\ndata: {}\n\n')
      send(': connected\n\n')

      unsubscribe = roomEvents.subscribe(code, (change) => {
        /**
         * Chỉ chuyển tiếp sự kiện của ĐÚNG phòng stream này đang phục vụ.
         *
         * Mã phòng được nhả khi phòng `finished`, nên một phòng KHÁC có thể nhận
         * lại mã đó và phát `rematch_created` cho cùng `code`. Nếu không lọc,
         * tab đang chờ của người chơi phòng CŨ sẽ tự tải lại rồi rơi vào ván
         * của người lạ (cùng lỗi như `rematchStatus` trước bản sửa 2026-12-03).
         */
        if (change.roomId !== streamRoomId) return
        /**
         * KHÔNG gửi `roomId` ra ngoài — nó là UUID nội bộ, và bất biến của dự án
         * là không render/không truyền UUID tới client (chỉ "Đen/Trắng", mã
         * phòng, lý do). `roomId` chỉ dùng để LỌC ở server (dòng trên).
         */
        send(
          `event: room_changed\ndata: ${JSON.stringify({
            code: change.code,
            reason: change.reason,
            atMs: change.atMs,
          })}\n\n`,
        )
      })

      /**
       * Heartbeat PHẢI là named event, không được là comment.
       *
       * Comment (`: ping`) giữ được kết nối TCP nhưng **không dispatch** sự kiện
       * nào tới JS — `EventSource` bỏ qua hoàn toàn. Bản đầu dùng comment nên
       * client không bao giờ thấy tín hiệu sống, và sau 60s lại tự chuyển sang
       * poll chậm dù stream vẫn tốt. Đây là lỗi im lặng: hạ tầng đúng vẫn bị
       * trả giá bằng request thừa.
       */
      heartbeat = setInterval(() => {
        send(`event: ping\ndata: ${JSON.stringify({ t: Date.now() })}\n\n`)
      }, HEARTBEAT_MS)

      // TTL — chốt chống rò rỉ khi proxy không lan truyền abort. Xem giải thích
      // dài ở `STREAM_MAX_LIFETIME_MS`.
      lifetime = setTimeout(() => {
        send('event: recycle\ndata: {}\n\n')
        cleanup()
      }, STREAM_MAX_LIFETIME_MS)

      // Client đóng tab / chuyển trang ⇒ huỷ subscriber, trả suất.
      request.signal.addEventListener('abort', cleanup, { once: true })
    },
    cancel() {
      unsubscribe?.()
      unsubscribe = null
      if (heartbeat !== null) clearInterval(heartbeat)
      heartbeat = null
      if (lifetime !== null) clearTimeout(lifetime)
      lifetime = null
      releaseSlot()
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
