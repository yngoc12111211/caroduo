/**
 * Kênh thông báo "phòng có thay đổi" — thay cho việc client poll liên tục.
 *
 * ── Vấn đề cần giải ────────────────────────────────────────────────────────
 * Màn hình kết quả cần biết khi đối thủ bấm "Đấu lại" để tự tải lại. Cách cũ là
 * `GET .../rematch` mỗi 2 giây. Đo 2026-12-02: 30 request/phút cho MỘT tab đang
 * chờ — với NFR-S3 khoá theo IP thì 3 người ngồi cạnh nhau đã chạm trần, và
 * 200 người trong một sự kiện là bất khả thi.
 *
 * ── Vì sao in-process emitter là đủ ───────────────────────────────────────
 * Cả route tạo rematch lẫn route SSE đều chạy trong CÙNG Next.js app (một
 * container). Không cần Redis/hàng đợi. WS gateway là process riêng nên không
 * dùng cơ chế này — nó có đường broadcast riêng của nó.
 *
 * ── Giới hạn có chủ đích ──────────────────────────────────────────────────
 * Nếu sau này chạy nhiều instance app sau load balancer thì emitter này chỉ
 * báo được trong instance nhận request. Lúc đó cần Redis pub/sub. Hiện tại
 * (1 container app) chưa cần, và ghi rõ ở đây để không ai tưởng nó scale ngang.
 *
 * ── Trần kết nối (chống giữ stream) ───────────────────────────────────────
 * Mỗi stream SSE là MỘT request rồi giữ mở, nên rate limit "100 request/phút"
 * KHÔNG chặn được việc mở nhiều kết nối — đo 2026-12-02: một cookie mở được 98
 * stream cùng lúc, và mỗi phút lại mở thêm được 100. Mỗi stream giữ 1 timer
 * heartbeat + 1 listener + 1 ReadableStream, nên không có trần là rò rỉ tài
 * nguyên. Vì vậy đếm số stream đang mở theo playerId và theo tổng toàn server.
 */

import { EventEmitter } from 'node:events'

/** Payload gửi cho subscriber — đủ để client quyết định tải lại. */
export interface RoomChange {
  readonly code: string
  /**
   * Row phòng phát sinh sự kiện. Mã phòng có thể bị phòng KHÁC dùng lại, nên
   * subscriber PHẢI so `roomId` với phòng nó đang xem trước khi tải lại — nếu
   * không, tab đang chờ ở phòng cũ sẽ reload và rơi vào ván của người lạ.
   */
  readonly roomId: string
  /** `rematch_created` = đã có ván mới trong phòng. */
  readonly reason: 'rematch_created'
  readonly atMs: number
}

/**
 * Trần số stream SSE đồng thời cho MỘT người chơi.
 *
 * Người thật chỉ cần đúng 1: họ chỉ ở một màn hình kết quả. Để 3 cho trường hợp
 * mở nhiều tab sau khi ván xong (đấu lại nhiều phòng). Vượt trần ⇒ 429.
 */
export const MAX_STREAMS_PER_PLAYER = 3

/**
 * Trần tổng số stream SSE toàn server.
 *
 * Mỗi stream ≈ vài chục KB (ReadableStream + timer + closure). 500 stream là
 * mức an toàn cho VPS 2GB; vượt thì từ chối thay vì để container tự chết vì
 * hết RAM — từ chối 1 tab là hỏng nhẹ, hết RAM là hỏng toàn bộ.
 */
export const MAX_STREAMS_TOTAL = 500

/**
 * Tuổi thọ tối đa của MỘT stream — chốt an toàn chống rò rỉ suất.
 *
 * ── Vì sao cần ────────────────────────────────────────────────────────────
 * Suất được trả khi `request.signal` bắn (client đóng tab) hoặc `cancel` được
 * gọi. Nhưng đo 2026-12-02: **không phải proxy nào cũng lan truyền abort**.
 * Qua Caddy thì abort tới sau ~500ms; qua Cloudflare Quick Tunnel thì KHÔNG
 * BAO GIỜ tới — suất bị giữ vĩnh viễn và người chơi đóng tab 3 lần là không
 * bao giờ mở lại được (hỏng im lặng, chỉ đúng người đó thấy).
 *
 * TTL biến "vĩnh viễn" thành "tối đa 3 phút": hết hạn thì server tự đóng
 * stream, trả suất. Client `EventSource` tự nối lại (1 request/3 phút) nên
 * người dùng không thấy gì bất thường.
 */
export const STREAM_MAX_LIFETIME_MS = 3 * 60 * 1000

class RoomEvents {
  // 0 = không giới hạn listener: mỗi tab đang chờ là 1 listener, phòng đông
  // có thể vượt mặc định 10 và in warning vô ích.
  private readonly emitter = new EventEmitter().setMaxListeners(0)

  /** Số stream đang mở của từng playerId. */
  private readonly perPlayer = new Map<string, number>()
  private total = 0

  /** Báo mọi subscriber của phòng này. Không throw nếu không ai nghe. */
  notify(change: RoomChange): void {
    this.emitter.emit(change.code, change)
  }

  /** Đăng ký nghe. Trả hàm huỷ đăng ký — PHẢI gọi khi đóng stream. */
  subscribe(code: string, listener: (change: RoomChange) => void): () => void {
    this.emitter.on(code, listener)
    return () => {
      this.emitter.off(code, listener)
    }
  }

  /**
   * Giữ một "suất" stream cho người chơi. Trả `null` khi vượt trần.
   *
   * Phải gọi TRƯỚC khi tạo timer/subscriber, và PHẢI gọi hàm `release` trả về
   * đúng một lần khi stream đóng — nếu không suất sẽ bị giữ mãi và người chơi
   * đó vĩnh viễn không mở lại được (rò rỉ ngược).
   */
  acquireSlot(playerId: string): { release: () => void } | null {
    const current = this.perPlayer.get(playerId) ?? 0
    if (current >= MAX_STREAMS_PER_PLAYER) return null
    if (this.total >= MAX_STREAMS_TOTAL) return null

    this.perPlayer.set(playerId, current + 1)
    this.total += 1

    let released = false
    return {
      release: () => {
        // Gọi 2 lần (vd abort + cancel cùng bắn) không được trừ 2 lần.
        if (released) return
        released = true
        const now = this.perPlayer.get(playerId)
        if (now === undefined || now <= 1) this.perPlayer.delete(playerId)
        else this.perPlayer.set(playerId, now - 1)
        this.total = Math.max(0, this.total - 1)
      },
    }
  }

  /** Test helper — số listener hiện có cho một phòng (kiểm rò rỉ). */
  listenerCount(code: string): number {
    return this.emitter.listenerCount(code)
  }

  /** Test helper — số stream đang mở của một người chơi. */
  streamsFor(playerId: string): number {
    return this.perPlayer.get(playerId) ?? 0
  }

  /** Test helper — tổng số stream đang mở. */
  streamCount(): number {
    return this.total
  }
}

/**
 * Singleton trên `globalThis` để Next hot-reload (dev) không tạo nhiều emitter
 * song song — nếu không, subscriber đăng ký ở module cũ sẽ không bao giờ nhận
 * được sự kiện phát từ module mới.
 */
const GLOBAL_KEY = '__caroduoRoomEvents'
type GlobalWithRoomEvents = typeof globalThis & { [GLOBAL_KEY]?: RoomEvents }

const store = globalThis as GlobalWithRoomEvents
export const roomEvents: RoomEvents = store[GLOBAL_KEY] ?? new RoomEvents()
store[GLOBAL_KEY] = roomEvents
