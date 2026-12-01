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
 */

import { EventEmitter } from 'node:events'

/** Payload gửi cho subscriber — đủ để client quyết định tải lại. */
export interface RoomChange {
  readonly code: string
  /** `rematch_created` = đã có ván mới trong phòng. */
  readonly reason: 'rematch_created'
  readonly atMs: number
}

class RoomEvents {
  // 0 = không giới hạn listener: mỗi tab đang chờ là 1 listener, phòng đông
  // có thể vượt mặc định 10 và in warning vô ích.
  private readonly emitter = new EventEmitter().setMaxListeners(0)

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

  /** Test helper — số listener hiện có cho một phòng (kiểm rò rỉ). */
  listenerCount(code: string): number {
    return this.emitter.listenerCount(code)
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
