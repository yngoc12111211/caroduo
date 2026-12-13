'use client'

/**
 * Entry point "Chơi ngay" — mở WS, gửi `play_ai` / `match`, đợi `matched`.
 *
 * ── Vì sao GIỮ socket thay vì đóng sau khi có mã phòng ────────────────────
 * Gateway mark disconnected trong handler `close` nếu socket vẫn là subscriber
 * hiện tại. Nếu launcher đóng socket lúc chuyển trang, đối thủ thấy banner
 * "mất kết nối" dù người chơi vừa vào phòng. Vì vậy socket được GIỮ lại và
 * trao cho `LiveRoom` qua `takeQuickPlaySocket(code)` — cùng socket join lại
 * phòng, `RoomRegistry.attach` thấy previous === socket nên KHÔNG terminate,
 * KHÔNG mark rớt. LiveRoom đóng socket khi rời phòng (hành vi cũ).
 *
 * Chỉ có 1 phiên quick-play tại một thời điểm; request thứ 2 hủy request trước.
 */

export type QuickPlayMode = 'ai' | 'match'

/**
 * Hết 15s mà server không tìm được đối thủ (F-10 AC3).
 *
 * Tách riêng khỏi lỗi chung để UI mời được "Tiếp tục chờ" thay vì chỉ hiện câu
 * lỗi. Server đã GỠ người chơi khỏi queue khi bắn `match_timeout`, nên phải
 * enqueue lại từ đầu — không thể "chờ tiếp" trên cùng queue entry.
 */
export class MatchTimeoutError extends Error {
  constructor() {
    super('Không tìm thấy đối thủ. Thử "Đánh với AI" hoặc chờ thêm nhé.')
    this.name = 'MatchTimeoutError'
  }
}

export interface QuickPlayResult {
  readonly code: string
  readonly color: 'black' | 'white'
}

interface Pending {
  readonly socket: WebSocket
  readonly mode: QuickPlayMode
  resolve: (value: QuickPlayResult) => void
  reject: (error: Error) => void
  timer: ReturnType<typeof setTimeout> | null
  onMessage: (event: MessageEvent<string>) => void
  onClose: () => void
  onError: () => void
}

const MATCH_WAIT_MS = 20_000

let pending: Pending | null = null
/** Socket đã matched, chờ LiveRoom lấy lại theo đúng mã phòng. */
let handedOff: { socket: WebSocket; code: string } | null = null

function wsUrl(): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}/ws`
}

function detach(p: Pending): void {
  if (p.timer !== null) clearTimeout(p.timer)
  p.socket.removeEventListener('message', p.onMessage)
  p.socket.removeEventListener('close', p.onClose)
  p.socket.removeEventListener('error', p.onError)
}

/** Hủy phiên quick-play trước đó (nếu người dùng bấm nút khác / rời trang). */
export function cancelQuickPlay(): void {
  if (pending !== null) {
    const old = pending
    pending = null
    detach(old)
    // Reject TRƯỚC khi close — nếu không, promise treo tới timeout rồi reject
    // unhandled (listener đã gỡ nên event close không báo gì nữa).
    old.reject(new Error('Đã hủy phiên chơi trước đó.'))
    old.socket.close()
  }
  // Socket đã matched mà chưa ai lấy cũng phải đóng để không rò rỉ.
  if (handedOff !== null) {
    handedOff.socket.close()
    handedOff = null
  }
}

export function quickPlay(mode: QuickPlayMode): Promise<QuickPlayResult> {
  cancelQuickPlay()

  return new Promise<QuickPlayResult>((resolve, reject) => {
    const socket = new WebSocket(wsUrl())
    const entry: Pending = {
      socket,
      mode,
      resolve,
      reject,
      timer: null,
      onMessage: (event: MessageEvent<string>) => {
        if (pending?.socket !== socket) return
        let message: { type?: unknown; code?: unknown; color?: unknown; message?: unknown }
        try {
          message = JSON.parse(event.data) as typeof message
        } catch {
          return
        }
        if (
          message.type === 'matched' &&
          typeof message.code === 'string' &&
          (message.color === 'black' || message.color === 'white')
        ) {
          const done = pending
          pending = null
          if (done !== null) detach(done)
          // Giữ socket cho LiveRoom; KHÔNG close ở đây (xem ghi chú đầu file).
          handedOff = { socket, code: message.code }
          done?.resolve({ code: message.code, color: message.color })
          return
        }
        if (message.type === 'error') {
          const failed = pending
          pending = null
          if (failed !== null) detach(failed)
          socket.close()
          failed?.reject(new Error(
            typeof message.message === 'string' ? message.message : 'Không bắt đầu được ván.',
          ))
        }
        /**
         * Server bắn `match_timeout` ở 15s rồi GỠ khỏi queue (F-10 AC3).
         *
         * Bản cũ bỏ qua tin này ⇒ launcher chờ tiếp tới timer riêng 20s mới
         * reject. Người chơi đợi thêm 5s vô ích trong khi server đã nói rõ là
         * hết người, và mất lựa chọn "Tiếp tục chờ" mà F-10 AC3 yêu cầu.
         *
         * Đóng socket: server đã gỡ entry, giữ kết nối chỉ tốn tài nguyên. Lần
         * "Tiếp tục chờ" mở phiên quick-play mới (đúng hành vi mong muốn).
         */
        if (message.type === 'match_timeout') {
          const failed = pending
          pending = null
          if (failed !== null) detach(failed)
          socket.close()
          failed?.reject(new MatchTimeoutError())
        }
      },
      onClose: () => {
        if (pending?.socket !== socket) return
        const failed = pending
        pending = null
        if (failed !== null) detach(failed)
        failed?.reject(new Error('Mất kết nối. Thử lại nhé.'))
      },
      onError: () => {
        // `close` luôn đi sau — không reject ở đây để tránh double settle.
      },
    }

    pending = entry
    entry.timer = setTimeout(() => {
      if (pending?.socket !== socket) return
      const failed = pending
      pending = null
      detach(entry)
      /**
       * Timer này là **đường thoát cuối** — chỉ chạy khi server im lặng (F-10
       * AC3). Nó càng quan trọng đúng lúc socket CHƯA mở: proxy không nâng cấp
       * được `/ws`, tường lửa chặn, hoặc container `ws` chết trong khi `app`
       * vẫn sống. Browser ném `InvalidStateError` khi `send()` lúc CONNECTING;
       * exception đó nuốt luôn `reject()` phía dưới ⇒ nút kẹt "Đang tìm đối
       * thủ…" vĩnh viễn, không có lối thoát nào ngoài F5 (đã thấy thật trong
       * trình duyệt 2026-12-13).
       */
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: 'match_cancel' }))
      }
      socket.close()
      failed?.reject(new Error(
        mode === 'match'
          ? 'Không tìm thấy đối thủ. Thử "Đánh với AI" nhé.'
          : 'AI chưa sẵn sàng. Thử lại nhé.',
      ))
    }, MATCH_WAIT_MS)

    socket.addEventListener('message', entry.onMessage)
    socket.addEventListener('close', entry.onClose)
    socket.addEventListener('error', entry.onError)
    // Dùng addEventListener(once) thay vì property: LiveRoom sẽ gán onmessage
    // sau khi nhận socket; listener này tự gỡ sau lần mở đầu tiên.
    socket.addEventListener('open', () => {
      if (pending?.socket !== socket) return
      socket.send(JSON.stringify(
        mode === 'ai'
          ? { type: 'play_ai', ruleSet: 'vn', boardSize: 15 }
          : { type: 'match', ruleSet: 'vn', boardSize: 15 },
      ))
    }, { once: true })
  })
}

/**
 * LiveRoom gọi ngay lúc mount. Trả socket CÙNG kết nối đã `matched` để join
 * lại phòng — tránh markDisconnected giữa lúc chuyển trang. Chỉ trả đúng 1 lần.
 *
 * ── Socket không dùng được thì PHẢI đóng (sửa 2026-12-08) ──────────────────
 * Bản cũ `handedOff = null` rồi trả `null` khi `readyState !== OPEN`, tức là
 * vứt tham chiếu mà KHÔNG `close()`. Socket đó không còn ai giữ (launcher đã
 * gỡ hết listener sau `matched`, `handedOff` đã xoá) nên rò rỉ tới khi server
 * tự đóng vì idle 5 phút. Đóng tại đây giải phóng ngay, và gateway `close`
 * handler vẫn chạy bình thường (mark disconnected → có grace 60s cho đối thủ).
 */
export function takeQuickPlaySocket(code: string): WebSocket | null {
  if (handedOff === null || handedOff.code !== code) return null
  const socket = handedOff.socket
  handedOff = null
  if (socket.readyState === WebSocket.OPEN) return socket
  socket.close()
  return null
}
